import { NextResponse } from "next/server";
import { resolveEmbedUrl } from "@/lib/embed-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }

  // IPv6 loopback / ULA / link-local / IPv4-mapped
  if (
    host === "::1" ||
    host === "::" ||
    host.startsWith("fe80:") ||
    host.startsWith("fc") ||
    host.startsWith("fd") ||
    host.startsWith("::ffff:")
  ) {
    return true;
  }

  // IPv4 literals
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, aStr, bStr, cStr, dStr] = ipv4Match;
    const a = Number(aStr);
    const b = Number(bStr);
    const c = Number(cStr);
    const d = Number(dStr);
    if (a > 255 || b > 255 || c > 255 || d > 255) return true;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    ) {
      return true;
    }
  }

  // Decimal/hex single-number IPv4 tricks
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) {
    return true;
  }

  return false;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .trim();
}

function extractMetaTag(html: string, keys: string[]): string | undefined {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const r1 = new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "i"
    );
    const m1 = html.match(r1);
    if (m1?.[1]) return decodeHtmlEntities(m1[1]);

    const r2 = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
      "i"
    );
    const m2 = html.match(r2);
    if (m2?.[1]) return decodeHtmlEntities(m2[1]);
  }
  return undefined;
}

function checkFramePolicy(headers: Headers): {
  embeddable: boolean;
  reason?: "x-frame-options" | "csp-frame-ancestors";
} {
  const xfo = (headers.get("x-frame-options") ?? "").toUpperCase();
  if (xfo.includes("DENY") || xfo.includes("SAMEORIGIN")) {
    return { embeddable: false, reason: "x-frame-options" };
  }

  const csp = headers.get("content-security-policy") ?? "";
  if (csp) {
    const match = csp.match(/frame-ancestors\s+([^;]+)/i);
    if (match?.[1]) {
      const tokens = match[1]
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);
      const allowsAllHttps = tokens.includes("*") || tokens.includes("https:");
      if (!allowsAllHttps) {
        return { embeddable: false, reason: "csp-frame-ancestors" };
      }
    }
  }

  return { embeddable: true };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawUrl = searchParams.get("url") ?? "";
  const resolved = resolveEmbedUrl(rawUrl);

  let parsed: URL;
  try {
    parsed = new URL(resolved.embedUrl);
  } catch {
    return NextResponse.json(
      { error: "URL không hợp lệ." },
      { status: 400 }
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return NextResponse.json(
      { error: "Chỉ hỗ trợ liên kết HTTP/HTTPS." },
      { status: 400 }
    );
  }

  if (isBlockedHostname(parsed.hostname)) {
    return NextResponse.json(
      { error: "Không cho phép truy cập địa chỉ nội bộ." },
      { status: 400 }
    );
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      redirect: "follow",
      signal: AbortSignal.timeout(4500),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; ManabieVirtualGallery/1.0)",
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      },
    });

    const finalUrl = upstream.url || parsed.toString();
    try {
      const finalParsed = new URL(finalUrl);
      if (isBlockedHostname(finalParsed.hostname)) {
        return NextResponse.json(
          { error: "Không cho phép chuyển hướng tới địa chỉ nội bộ." },
          { status: 400 }
        );
      }
    } catch {
      // ignore
    }

    const policy = checkFramePolicy(upstream.headers);

    let title: string | undefined;
    let description: string | undefined;
    let image: string | undefined;

    const ct = upstream.headers.get("content-type") ?? "";
    if (ct.includes("text/html") && upstream.body) {
      const reader = upstream.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      const limit = 65536;
      while (received < limit) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        chunks.push(value);
        received += value.byteLength;
      }
      void reader.cancel();

      const html = Buffer.concat(chunks).toString("utf-8").slice(0, limit);
      title = extractMetaTag(html, ["og:title", "twitter:title"]);
      if (!title) {
        const tMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
        if (tMatch?.[1]) title = decodeHtmlEntities(tMatch[1]);
      }
      description = extractMetaTag(html, [
        "og:description",
        "twitter:description",
        "description",
      ]);
      const rawImg = extractMetaTag(html, ["og:image", "twitter:image"]);
      if (rawImg) {
        try {
          image = new URL(rawImg, finalUrl).toString();
        } catch {
          // ignore invalid image URL
        }
      }
    }

    return NextResponse.json({
      embeddable: policy.embeddable,
      reason: policy.reason,
      finalUrl,
      title,
      description,
      image,
      isCanvaSite: resolved.isCanvaSite,
    });
  } catch {
    return NextResponse.json({
      embeddable: !resolved.isCanvaSite,
      reason: "fetch-error",
      finalUrl: parsed.toString(),
      isCanvaSite: resolved.isCanvaSite,
    });
  }
}
