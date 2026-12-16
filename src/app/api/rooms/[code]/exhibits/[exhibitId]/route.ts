import { NextResponse } from "next/server";
import { deleteExhibitByTeacher } from "@/lib/gallery-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  req: Request,
  context: { params: Promise<{ code: string; exhibitId: string }> }
) {
  try {
    const { code, exhibitId } = await context.params;
    let pin = req.headers.get("x-teacher-pin")?.trim() ?? "";

    if (!pin) {
      try {
        const body = (await req.json()) as { pin?: string };
        pin = body.pin?.trim() ?? "";
      } catch {
        // empty body
      }
    }

    if (!pin) {
      return NextResponse.json(
        { error: "Cần mã PIN giáo viên để xóa tác phẩm." },
        { status: 400 }
      );
    }

    const result = await deleteExhibitByTeacher(code, exhibitId, pin);
    if (result === "not_found") {
      return NextResponse.json(
        { error: "Không tìm thấy phòng trưng bày." },
        { status: 404 }
      );
    }
    if (result === "forbidden") {
      return NextResponse.json(
        { error: "Mã PIN giáo viên không chính xác." },
        { status: 403 }
      );
    }
    if (result === "demo_protected") {
      return NextResponse.json(
        { error: "Không thể xóa tác phẩm mẫu mặc định của hệ thống." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE exhibit error:", error);
    return NextResponse.json(
      { error: "Không thể xóa tác phẩm." },
      { status: 500 }
    );
  }
}
