import { getDemoSiteFile } from "@/lib/demo-data";
import { getBytesByPath } from "@/lib/storage";
import { getMimeType } from "@/lib/zip-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ exhibitId: string; path?: string[] }> }
) {
  const { exhibitId, path: pathParts } = await context.params;

  if (!exhibitId || exhibitId.includes("..")) {
    return new Response("Invalid exhibit id", { status: 400 });
  }

  const relPath =
    pathParts && pathParts.length > 0
      ? pathParts.map((p) => decodeURIComponent(p)).join("/")
      : "index.html";

  if (relPath.includes("..")) {
    return new Response("Invalid file path", { status: 400 });
  }

  const demoFile = getDemoSiteFile(exhibitId, relPath);
  if (demoFile) {
    return new Response(new Uint8Array(demoFile.body), {
      status: 200,
      headers: {
        "Content-Type": demoFile.contentType,
        "Content-Disposition": "inline",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  const stored = await getBytesByPath(`gallery/sites/${exhibitId}/${relPath}`);
  if (!stored) {
    return new Response("Không tìm thấy tệp trong dự án web.", { status: 404 });
  }

  const contentType = getMimeType(relPath);
  return new Response(new Uint8Array(stored.body), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": "inline",
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
