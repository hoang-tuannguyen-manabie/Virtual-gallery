import { getBytesByPath } from "@/lib/storage";
import { getMimeType } from "@/lib/zip-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ exhibitId: string; filename: string }> }
) {
  const { exhibitId, filename } = await context.params;

  if (
    !exhibitId ||
    !filename ||
    exhibitId.includes("..") ||
    filename.includes("..")
  ) {
    return new Response("Invalid media path", { status: 400 });
  }

  const stored = await getBytesByPath(
    `gallery/media/${exhibitId}/${decodeURIComponent(filename)}`
  );
  if (!stored) {
    return new Response("Media not found", { status: 404 });
  }

  const contentType = stored.contentType ?? getMimeType(filename);
  return new Response(new Uint8Array(stored.body), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": "inline",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
