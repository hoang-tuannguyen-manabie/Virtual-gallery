import JSZip from "jszip";

const MAX_FILES = 80;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 12 * 1024 * 1024; // 12 MB

const ALLOWED_EXTENSIONS = new Set([
  ".html",
  ".htm",
  ".css",
  ".js",
  ".mjs",
  ".json",
  ".svg",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".mp3",
  ".wav",
  ".ogg",
  ".mp4",
  ".webm",
  ".txt",
  ".xml",
  ".glsl",
  ".gltf",
  ".glb",
  ".obj",
  ".mtl",
]);

const MIME_MAP: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".glsl": "text/plain; charset=utf-8",
  ".gltf": "model/gltf+json",
  ".glb": "model/gltf-binary",
  ".obj": "text/plain; charset=utf-8",
  ".mtl": "text/plain; charset=utf-8",
};

export function getExtension(filePath: string): string {
  const idx = filePath.lastIndexOf(".");
  return idx >= 0 ? filePath.slice(idx).toLowerCase() : "";
}

export function getMimeType(filePath: string): string {
  const ext = getExtension(filePath);
  return MIME_MAP[ext] ?? "application/octet-stream";
}

export interface ExtractedZipFile {
  relativePath: string;
  buffer: Buffer;
  contentType: string;
}

export interface UnpackZipResult {
  entryFile: string;
  files: ExtractedZipFile[];
  totalBytes: number;
}

function isIgnoredEntry(normalized: string): boolean {
  if (!normalized) return true;
  const parts = normalized.split("/");
  return parts.some(
    (part) =>
      part === "__MACOSX" ||
      part === ".DS_Store" ||
      part === "Thumbs.db" ||
      part === ".git"
  );
}

function sanitizeZipPath(rawPath: string): string {
  if (rawPath.includes("\0")) {
    throw new Error("Tệp ZIP chứa đường dẫn không hợp lệ.");
  }
  const normalized = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const segments = normalized.split("/").filter(Boolean);
  for (const seg of segments) {
    if (seg === ".." || seg === ".") {
      throw new Error(`Đường dẫn không an toàn trong tệp ZIP: ${rawPath}`);
    }
  }
  return segments.join("/");
}

export async function unpackWebZip(zipBuffer: Buffer): Promise<UnpackZipResult> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(zipBuffer);
  } catch {
    throw new Error("Không thể đọc tệp ZIP. Vui lòng kiểm tra lại định dạng tệp.");
  }

  const rawFiles: { path: string; entry: JSZip.JSZipObject }[] = [];

  for (const [name, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue;
    const clean = sanitizeZipPath(name);
    if (isIgnoredEntry(clean)) continue;
    rawFiles.push({ path: clean, entry });
  }

  if (rawFiles.length === 0) {
    throw new Error("Tệp ZIP trống hoặc không chứa tệp hợp lệ.");
  }

  if (rawFiles.length > MAX_FILES) {
    throw new Error(
      `Tệp ZIP chứa quá nhiều tệp (${rawFiles.length}/${MAX_FILES}). Vui lòng bỏ thư mục node_modules hoặc nén gọn hơn.`
    );
  }

  // Strip a single common wrapper folder if every file sits under it (e.g. my-app/index.html -> index.html)
  const firstSegments = new Set(
    rawFiles.map((f) => (f.path.includes("/") ? f.path.split("/")[0] : ""))
  );
  const commonRoot =
    firstSegments.size === 1 && !firstSegments.has("")
      ? Array.from(firstSegments)[0]
      : null;

  const files: ExtractedZipFile[] = [];
  let totalBytes = 0;

  for (const item of rawFiles) {
    const relativePath = commonRoot
      ? item.path.slice(commonRoot.length + 1)
      : item.path;

    if (!relativePath) continue;

    const ext = getExtension(relativePath);
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      continue; // Skip unsupported binary/hidden files safely
    }

    const buffer = Buffer.from(await item.entry.async("nodebuffer"));
    totalBytes += buffer.byteLength;

    if (totalBytes > MAX_TOTAL_UNCOMPRESSED_BYTES) {
      throw new Error(
        "Tổng dung lượng giải nén vượt quá giới hạn 12 MB. Vui lòng tối ưu kích thước ảnh hoặc tệp."
      );
    }

    files.push({
      relativePath,
      buffer,
      contentType: getMimeType(relativePath),
    });
  }

  if (files.length === 0) {
    throw new Error(
      "Không tìm thấy tệp web hợp lệ (.html, .css, .js, hình ảnh...) trong tệp ZIP."
    );
  }

  // Detect entry HTML file
  const htmlFiles = files.filter((f) => {
    const ext = getExtension(f.relativePath);
    return ext === ".html" || ext === ".htm";
  });

  if (htmlFiles.length === 0) {
    throw new Error(
      "Không tìm thấy tệp HTML (như index.html) trong gói ZIP. Dự án web cần có ít nhất 1 tệp .html."
    );
  }

  let entryFile =
    htmlFiles.find((f) => f.relativePath.toLowerCase() === "index.html")
      ?.relativePath ??
    htmlFiles.find((f) => f.relativePath.toLowerCase() === "index.htm")
      ?.relativePath;

  if (!entryFile) {
    // Pick shallowest HTML file
    htmlFiles.sort((a, b) => {
      const depthA = a.relativePath.split("/").length;
      const depthB = b.relativePath.split("/").length;
      if (depthA !== depthB) return depthA - depthB;
      return a.relativePath.localeCompare(b.relativePath);
    });
    entryFile = htmlFiles[0].relativePath;
  }

  return {
    entryFile,
    files,
    totalBytes,
  };
}
