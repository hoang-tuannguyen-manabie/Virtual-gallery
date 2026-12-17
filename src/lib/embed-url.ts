export interface ResolvedEmbedUrl {
  openUrl: string;
  embedUrl: string;
  isCanvaSite: boolean;
  isCanvaDesign: boolean;
  autoConvertedCanva: boolean;
}

/**
 * Extracts a clean URL if the user pastes an <iframe ... src="..."> snippet
 * (common when copying Canva's "Embed" code).
 */
export function extractUrlFromInput(raw: string): string {
  const trimmed = raw.trim();
  const iframeSrcMatch = trimmed.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (iframeSrcMatch?.[1]) {
    return iframeSrcMatch[1].trim();
  }
  return trimmed;
}

/**
 * Normalizes external web URLs for viewing/embedding, automatically converting
 * standard Canva design links (/design/{id}/view|edit) into ?embed format.
 */
export function resolveEmbedUrl(rawUrl: string): ResolvedEmbedUrl {
  const openUrl = extractUrlFromInput(rawUrl);
  let embedUrl = openUrl;
  let isCanvaSite = false;
  let isCanvaDesign = false;
  let autoConvertedCanva = false;

  try {
    const parsed = new URL(openUrl);
    const host = parsed.hostname.toLowerCase();

    if (host === "canva.site" || host.endsWith(".canva.site")) {
      isCanvaSite = true;
    }

    if (host === "canva.com" || host === "www.canva.com") {
      // Match /design/{id}/... or /design/{id}/{token}/...
      const designMatch = parsed.pathname.match(
        /^(\/design\/[^/]+(?:\/[^/]+)?)(?:\/(?:view|edit|watch))?\/?$/i
      );
      if (designMatch?.[1]) {
        isCanvaDesign = true;
        const targetPath = `${designMatch[1]}/view`;
        const alreadyEmbedded =
          parsed.pathname === targetPath && parsed.searchParams.has("embed");
        if (!alreadyEmbedded) {
          const next = new URL(parsed.toString());
          next.pathname = targetPath;
          next.searchParams.set("embed", "");
          // Clean "?embed=" -> "?embed"
          embedUrl = next.toString().replace(/\?embed=(&|$)/, "?embed$1");
          autoConvertedCanva = true;
        }
      }
    }
  } catch {
    // Keep raw value on parse failure
  }

  return {
    openUrl,
    embedUrl,
    isCanvaSite,
    isCanvaDesign,
    autoConvertedCanva,
  };
}
