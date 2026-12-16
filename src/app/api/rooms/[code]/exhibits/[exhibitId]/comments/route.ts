import { NextResponse } from "next/server";
import { addExhibitComment, listExhibitComments } from "@/lib/gallery-repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string; exhibitId: string }> }
) {
  try {
    const { code, exhibitId } = await context.params;
    const comments = await listExhibitComments(code, exhibitId);
    return NextResponse.json({ comments });
  } catch (error) {
    console.error("GET comments error:", error);
    return NextResponse.json(
      { error: "Không thể tải bình luận." },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string; exhibitId: string }> }
) {
  try {
    const { code, exhibitId } = await context.params;
    const body = (await req.json()) as {
      authorName?: string;
      message?: string;
    };

    const message = body.message?.trim() ?? "";
    if (!message) {
      return NextResponse.json(
        { error: "Vui lòng nhập nội dung nhận xét." },
        { status: 400 }
      );
    }

    const comment = await addExhibitComment(
      code,
      exhibitId,
      body.authorName ?? "",
      message
    );
    if (!comment) {
      return NextResponse.json(
        { error: "Không tìm thấy phòng trưng bày." },
        { status: 404 }
      );
    }

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error("POST comments error:", error);
    return NextResponse.json(
      { error: "Không thể gửi bình luận." },
      { status: 500 }
    );
  }
}
