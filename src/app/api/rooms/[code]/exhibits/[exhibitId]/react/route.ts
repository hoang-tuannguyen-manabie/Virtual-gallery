import { NextResponse } from "next/server";
import { addExhibitLike } from "@/lib/gallery-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _req: Request,
  context: { params: Promise<{ code: string; exhibitId: string }> }
) {
  try {
    const { code, exhibitId } = await context.params;
    const res = await addExhibitLike(code, exhibitId);
    if (!res) {
      return NextResponse.json(
        { error: "Không tìm thấy tác phẩm." },
        { status: 404 }
      );
    }
    return NextResponse.json(res);
  } catch (error) {
    console.error("POST react error:", error);
    return NextResponse.json(
      { error: "Không thể gửi lượt thích." },
      { status: 500 }
    );
  }
}
