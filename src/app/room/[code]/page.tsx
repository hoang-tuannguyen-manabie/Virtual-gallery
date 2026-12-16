import Link from "next/link";
import { Suspense } from "react";
import { getRoomWithExhibits } from "@/lib/gallery-repo";
import { RoomClient } from "@/components/RoomClient";

export const dynamic = "force-dynamic";

export default async function RoomPage(context: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await context.params;
  const data = await getRoomWithExhibits(code);

  if (!data) {
    return (
      <main className="bg-manabie-dots flex min-h-screen flex-col items-center justify-center bg-[#F6F8FF] px-4 text-center text-[#0A0F2C]">
        <div className="max-w-md rounded-3xl border-2 border-[#DCE4FF] bg-white p-8 shadow-[0_20px_50px_rgba(57,90,210,0.12)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/mana-explore.png"
            alt="Mana tìm phòng"
            className="mx-auto mb-3 h-24 w-24 object-contain"
          />
          <h1 className="font-display text-2xl font-bold text-[#0A0F2C]">
            Không tìm thấy phòng trưng bày
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Mã phòng{" "}
            <span className="font-extrabold text-[#395AD2]">{code.toUpperCase()}</span>{" "}
            không tồn tại hoặc đã bị xóa. Vui lòng kiểm tra lại với giáo viên.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/join"
              className="inline-flex items-center justify-center rounded-xl bg-[#395AD2] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#395AD2]/25 hover:bg-[#2D4BC0]"
            >
              Nhập lại mã phòng
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl border border-[#DCE4FF] bg-[#F5F7FF] px-5 py-2.5 text-sm font-semibold text-[#0A0F2C] hover:bg-[#EEF2FF]"
            >
              Trang chủ
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-[#07090f] text-sm text-slate-300">
          Đang khởi tạo không gian triển lãm 3D...
        </div>
      }
    >
      <RoomClient
        initialRoom={data.room}
        initialExhibits={data.exhibits}
      />
    </Suspense>
  );
}
