import { NextResponse } from "next/server";
import { generateId } from "@/lib/crypto";
import {
  checkRoomAcceptsSubmissions,
  saveExhibit,
} from "@/lib/gallery-repo";
import { putBytes } from "@/lib/storage";
import { Exhibit, ExhibitType } from "@/lib/types";
import { getExtension, unpackWebZip } from "@/lib/zip-handler";
import { extractUrlFromInput } from "@/lib/embed-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel body limit safe)

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};

const ALLOWED_IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"]);

function validateHttpUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const upperCode = code.toUpperCase();

    const access = await checkRoomAcceptsSubmissions(upperCode);
    if (access === "not_found") {
      return NextResponse.json(
        { error: "Không tìm thấy phòng trưng bày." },
        { status: 404 }
      );
    }
    if (access === "closed") {
      return NextResponse.json(
        { error: "Giáo viên đã khóa chức năng nộp tác phẩm cho phòng này." },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const type = String(formData.get("type") ?? "").trim() as ExhibitType;
    const title = String(formData.get("title") ?? "").trim();
    const studentName = String(formData.get("studentName") ?? "").trim();
    const studentClass = String(formData.get("studentClass") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const externalUrlRaw = String(formData.get("externalUrl") ?? "").trim();
    const file = formData.get("file");
    const thumbnail = formData.get("thumbnail");

    if (!["web-link", "html-file", "zip-web", "digital-art"].includes(type)) {
      return NextResponse.json(
        { error: "Loại tác phẩm không hợp lệ." },
        { status: 400 }
      );
    }
    if (title.length < 2) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên tác phẩm (tối thiểu 2 ký tự)." },
        { status: 400 }
      );
    }
    if (studentName.length < 2) {
      return NextResponse.json(
        { error: "Vui lòng nhập họ tên học sinh." },
        { status: 400 }
      );
    }

    const exhibitId = `ex_${generateId(6)}`;
    const exhibit: Exhibit = {
      id: exhibitId,
      roomCode: upperCode,
      title,
      studentName,
      studentClass: studentClass || "Tự do",
      description,
      type,
      createdAt: new Date().toISOString(),
      likes: 0,
      commentsCount: 0,
    };

    if (type === "web-link") {
      const validUrl = validateHttpUrl(extractUrlFromInput(externalUrlRaw));
      if (!validUrl) {
        return NextResponse.json(
          { error: "Liên kết trang web phải bắt đầu bằng http:// hoặc https://." },
          { status: 400 }
        );
      }
      exhibit.externalUrl = validUrl;
    } else {
      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json(
          { error: "Vui lòng chọn tệp tải lên." },
          { status: 400 }
        );
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Tệp tải lên vượt quá giới hạn 4 MB." },
          { status: 413 }
        );
      }

      const buf = Buffer.from(await file.arrayBuffer());

      if (type === "html-file") {
        const ext = getExtension(file.name);
        if (ext !== ".html" && ext !== ".htm") {
          return NextResponse.json(
            { error: "Vui lòng tải lên tệp có đuôi .html hoặc .htm." },
            { status: 400 }
          );
        }
        await putBytes(
          `gallery/sites/${exhibitId}/index.html`,
          buf,
          "text/html; charset=utf-8"
        );
        exhibit.entryFile = "index.html";
        exhibit.siteFileCount = 1;
        exhibit.siteFiles = ["index.html"];
      } else if (type === "zip-web") {
        const ext = getExtension(file.name);
        if (ext !== ".zip") {
          return NextResponse.json(
            { error: "Vui lòng chọn tệp nén định dạng .zip." },
            { status: 400 }
          );
        }
        const unpacked = await unpackWebZip(buf);

        // Upload extracted files in parallel batches of 8
        for (let i = 0; i < unpacked.files.length; i += 8) {
          const batch = unpacked.files.slice(i, i + 8);
          await Promise.all(
            batch.map((f) =>
              putBytes(
                `gallery/sites/${exhibitId}/${f.relativePath}`,
                f.buffer,
                f.contentType
              )
            )
          );
        }

        exhibit.entryFile = unpacked.entryFile;
        exhibit.siteFileCount = unpacked.files.length;
        exhibit.siteFiles = unpacked.files.map((f) => f.relativePath);
      } else if (type === "digital-art") {
        const extFromName = getExtension(file.name);
        const extFromMime = ALLOWED_IMAGE_MIMES[file.type];
        const finalExt = extFromMime ?? (ALLOWED_IMAGE_EXTS.has(extFromName) ? extFromName : null);

        if (!finalExt) {
          return NextResponse.json(
            { error: "Định dạng ảnh chưa hỗ trợ. Hãy dùng PNG, JPG, WEBP, GIF hoặc SVG." },
            { status: 400 }
          );
        }

        const filename = `art${finalExt}`;
        const mime =
          file.type && file.type.startsWith("image/")
            ? file.type
            : finalExt === ".svg"
              ? "image/svg+xml"
              : "image/png";

        await putBytes(`gallery/media/${exhibitId}/${filename}`, buf, mime);
        exhibit.imageUrl = `/api/media/${exhibitId}/${filename}`;
      }
    }

    // Optional thumbnail for web exhibits
    if (thumbnail instanceof File && thumbnail.size > 0 && type !== "digital-art") {
      if (thumbnail.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Ảnh bìa minh họa vượt quá giới hạn 4 MB." },
          { status: 413 }
        );
      }
      const tExt = ALLOWED_IMAGE_MIMES[thumbnail.type] ?? getExtension(thumbnail.name);
      if (tExt && ALLOWED_IMAGE_EXTS.has(tExt)) {
        const tBuf = Buffer.from(await thumbnail.arrayBuffer());
        const tName = `thumb${tExt}`;
        await putBytes(
          `gallery/media/${exhibitId}/${tName}`,
          tBuf,
          thumbnail.type || "image/png"
        );
        exhibit.thumbnailUrl = `/api/media/${exhibitId}/${tName}`;
      }
    }

    await saveExhibit(exhibit);
    return NextResponse.json({ exhibit }, { status: 201 });
  } catch (error) {
    console.error("POST /api/rooms/[code]/exhibits error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Không thể lưu tác phẩm. Vui lòng thử lại.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
