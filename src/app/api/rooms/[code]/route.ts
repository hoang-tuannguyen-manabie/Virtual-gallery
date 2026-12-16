import { NextResponse } from "next/server";
import { getRoomWithExhibits, updateRoom } from "@/lib/gallery-repo";
import { isValidRoomTheme, RoomTheme } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const data = await getRoomWithExhibits(code);
    if (!data) {
      return NextResponse.json(
        { error: "Không tìm thấy phòng trưng bày với mã này." },
        { status: 404 }
      );
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/rooms/[code] error:", error);
    return NextResponse.json(
      { error: "Lỗi khi tải dữ liệu phòng trưng bày." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = (await req.json()) as {
      pin?: string;
      title?: string;
      description?: string;
      theme?: unknown;
      submissionsOpen?: boolean;
    };

    const pin = body.pin?.trim() ?? "";
    if (!pin) {
      return NextResponse.json(
        { error: "Cần nhập mã PIN giáo viên để cập nhật phòng." },
        { status: 400 }
      );
    }

    let validTheme: RoomTheme | undefined;
    if (body.theme !== undefined) {
      if (!isValidRoomTheme(body.theme)) {
        return NextResponse.json(
          { error: "Phong cách phòng không hợp lệ." },
          { status: 400 }
        );
      }
      validTheme = body.theme;
    }

    const result = await updateRoom(code, pin, {
      title: body.title,
      description: body.description,
      theme: validTheme,
      submissionsOpen: body.submissionsOpen,
    });

    if (result.status === "not_found") {
      return NextResponse.json(
        { error: "Không tìm thấy phòng trưng bày." },
        { status: 404 }
      );
    }
    if (result.status === "forbidden") {
      return NextResponse.json(
        { error: "Mã PIN giáo viên không chính xác." },
        { status: 403 }
      );
    }

    return NextResponse.json({ room: result.room });
  } catch (error) {
    console.error("PATCH /api/rooms/[code] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật thông tin phòng." },
      { status: 500 }
    );
  }
}
