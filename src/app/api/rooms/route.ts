import { NextResponse } from "next/server";
import { createRoom, listRooms } from "@/lib/gallery-repo";
import { RoomTheme } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_THEMES = new Set<RoomTheme>(["modern", "cyberpunk", "classic"]);

export async function GET() {
  try {
    const rooms = await listRooms();
    return NextResponse.json({ rooms });
  } catch (error) {
    console.error("GET /api/rooms error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách phòng trưng bày." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      title?: string;
      teacherName?: string;
      description?: string;
      theme?: RoomTheme;
      pin?: string;
    };

    const title = body.title?.trim() ?? "";
    const teacherName = body.teacherName?.trim() ?? "";
    const description = body.description?.trim() ?? "";
    const theme = body.theme && VALID_THEMES.has(body.theme) ? body.theme : "modern";
    const pin = body.pin?.trim() ?? "";

    if (title.length < 2) {
      return NextResponse.json(
        { error: "Tên phòng trưng bày phải có ít nhất 2 ký tự." },
        { status: 400 }
      );
    }
    if (teacherName.length < 2) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên giáo viên chủ trì." },
        { status: 400 }
      );
    }
    if (pin.length < 4) {
      return NextResponse.json(
        { error: "Mã PIN quản trị cần ít nhất 4 ký tự." },
        { status: 400 }
      );
    }

    const room = await createRoom({
      title,
      teacherName,
      description,
      theme,
      pin,
    });

    return NextResponse.json({ room }, { status: 201 });
  } catch (error) {
    console.error("POST /api/rooms error:", error);
    return NextResponse.json(
      { error: "Không thể tạo phòng trưng bày." },
      { status: 500 }
    );
  }
}
