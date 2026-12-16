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
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#07090f] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-white/15 bg-slate-900/80 p-8 shadow-2xl">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/20 text-lg font-bold text-rose-300">
            404
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            Không tìm thấy phòng trưng bày
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Mã phòng <span className="font-bold text-amber-300">{code.toUpperCase()}</span>{" "}
            không tồn tại hoặc đã bị xóa. Vui lòng kiểm tra lại với giáo viên.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300"
          >
            Quay về trang chủ
          </Link>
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
