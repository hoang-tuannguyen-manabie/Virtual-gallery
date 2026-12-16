import { del, list, put } from "@vercel/blob";
import { mkdir, readdir, readFile, rm, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { getMimeType } from "./zip-handler";

const LOCAL_DATA_ROOT = path.join(process.cwd(), ".gallery-data");

let cachedBlobOrigin: string | null = null;

function isBlobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export interface StoredObjectSummary {
  pathname: string;
  url: string;
  uploadedAt: string;
}

function resolveLocalPath(pathname: string): string {
  const clean = pathname.replace(/\\/g, "/").replace(/^\/+/, "");
  const resolved = path.resolve(LOCAL_DATA_ROOT, clean);
  if (!resolved.startsWith(LOCAL_DATA_ROOT)) {
    throw new Error("Invalid storage path");
  }
  return resolved;
}

async function listLocalRecursive(
  dir: string,
  basePrefix: string,
  results: StoredObjectSummary[]
): Promise<void> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await listLocalRecursive(full, basePrefix, results);
    } else if (entry.isFile()) {
      const rel = path.relative(LOCAL_DATA_ROOT, full).replace(/\\/g, "/");
      if (rel.startsWith(basePrefix)) {
        const st = await stat(full);
        results.push({
          pathname: rel,
          url: `local://${rel}`,
          uploadedAt: st.mtime.toISOString(),
        });
      }
    }
  }
}

export async function putBytes(
  pathname: string,
  body: Buffer,
  contentType: string
): Promise<{ pathname: string; url: string }> {
  const clean = pathname.replace(/\\/g, "/").replace(/^\/+/, "");
  if (isBlobEnabled()) {
    const res = await put(clean, body, {
      access: "public",
      addRandomSuffix: false,
      contentType,
    });
    try {
      cachedBlobOrigin = new URL(res.url).origin;
    } catch {
      // ignore
    }
    return { pathname: res.pathname, url: res.url };
  }

  const filePath = resolveLocalPath(clean);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, body);
  return { pathname: clean, url: `local://${clean}` };
}

export async function putJson(
  pathname: string,
  data: unknown
): Promise<{ pathname: string; url: string }> {
  const jsonBuf = Buffer.from(JSON.stringify(data), "utf-8");
  return putBytes(pathname, jsonBuf, "application/json; charset=utf-8");
}

export async function listByPrefix(
  prefix: string
): Promise<StoredObjectSummary[]> {
  const clean = prefix.replace(/\\/g, "/").replace(/^\/+/, "");

  if (isBlobEnabled()) {
    const items: StoredObjectSummary[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({
        prefix: clean,
        cursor,
        limit: 1000,
      });
      for (const blob of page.blobs) {
        try {
          if (!cachedBlobOrigin) {
            cachedBlobOrigin = new URL(blob.url).origin;
          }
        } catch {
          // ignore
        }
        items.push({
          pathname: blob.pathname,
          url: blob.url,
          uploadedAt:
            blob.uploadedAt instanceof Date
              ? blob.uploadedAt.toISOString()
              : String(blob.uploadedAt),
        });
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return items;
  }

  const results: StoredObjectSummary[] = [];
  const prefixDir = resolveLocalPath(
    clean.endsWith("/") ? clean.slice(0, -1) : path.dirname(clean)
  );
  await listLocalRecursive(prefixDir, clean, results);
  return results;
}

export async function getBytesByUrl(
  url: string,
  fallbackPathname?: string
): Promise<{ body: Buffer; contentType?: string } | null> {
  if (url.startsWith("local://")) {
    const rel = url.slice("local://".length);
    return getBytesByPath(rel);
  }

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const arr = await res.arrayBuffer();
      return {
        body: Buffer.from(arr),
        contentType: res.headers.get("content-type") ?? undefined,
      };
    }
  } catch {
    // Fallback below
  }

  if (fallbackPathname) {
    return getBytesByPath(fallbackPathname);
  }
  return null;
}

export async function getBytesByPath(
  pathname: string
): Promise<{ body: Buffer; contentType?: string } | null> {
  const clean = pathname.replace(/\\/g, "/").replace(/^\/+/, "");

  if (isBlobEnabled()) {
    // Try cached origin direct fetch first for low-latency asset serving
    if (cachedBlobOrigin) {
      try {
        const directUrl = `${cachedBlobOrigin}/${clean
          .split("/")
          .map(encodeURIComponent)
          .join("/")}`;
        const res = await fetch(directUrl, { cache: "no-store" });
        if (res.ok) {
          const arr = await res.arrayBuffer();
          return {
            body: Buffer.from(arr),
            contentType:
              res.headers.get("content-type") ?? getMimeType(clean),
          };
        }
      } catch {
        // Fallback to list()
      }
    }

    const page = await list({ prefix: clean, limit: 10 });
    const exact = page.blobs.find((b) => b.pathname === clean);
    if (!exact) return null;

    try {
      cachedBlobOrigin = new URL(exact.url).origin;
    } catch {
      // ignore
    }

    const res = await fetch(exact.url, { cache: "no-store" });
    if (!res.ok) return null;
    const arr = await res.arrayBuffer();
    return {
      body: Buffer.from(arr),
      contentType: res.headers.get("content-type") ?? getMimeType(clean),
    };
  }

  const filePath = resolveLocalPath(clean);
  try {
    const body = await readFile(filePath);
    return { body, contentType: getMimeType(clean) };
  } catch {
    return null;
  }
}

export async function getJsonByUrl<T>(
  url: string,
  fallbackPathname?: string
): Promise<T | null> {
  const data = await getBytesByUrl(url, fallbackPathname);
  if (!data) return null;
  try {
    return JSON.parse(data.body.toString("utf-8")) as T;
  } catch {
    return null;
  }
}

export async function getJsonByPath<T>(pathname: string): Promise<T | null> {
  const data = await getBytesByPath(pathname);
  if (!data) return null;
  try {
    return JSON.parse(data.body.toString("utf-8")) as T;
  } catch {
    return null;
  }
}

export async function deletePathname(pathname: string): Promise<void> {
  const clean = pathname.replace(/\\/g, "/").replace(/^\/+/, "");
  if (isBlobEnabled()) {
    const page = await list({ prefix: clean, limit: 10 });
    const urls = page.blobs
      .filter((b) => b.pathname === clean)
      .map((b) => b.url);
    if (urls.length > 0) {
      await del(urls);
    }
    return;
  }

  const filePath = resolveLocalPath(clean);
  try {
    await unlink(filePath);
  } catch {
    // ignore missing
  }
}

export async function deleteByPrefix(prefix: string): Promise<void> {
  const clean = prefix.replace(/\\/g, "/").replace(/^\/+/, "");
  if (isBlobEnabled()) {
    const items = await listByPrefix(clean);
    const urls = items.map((i) => i.url);
    for (let i = 0; i < urls.length; i += 100) {
      await del(urls.slice(i, i + 100));
    }
    return;
  }

  const target = resolveLocalPath(
    clean.endsWith("/") ? clean.slice(0, -1) : clean
  );
  try {
    await rm(target, { recursive: true, force: true });
  } catch {
    // ignore
  }
}
