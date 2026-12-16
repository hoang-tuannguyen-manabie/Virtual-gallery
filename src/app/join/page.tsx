import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentJoinClient } from "@/components/StudentJoinClient";

export const metadata: Metadata = {
  title: "Vào Phòng Trưng Bày | Học sinh - Virtual Gallery 3D",
  description:
    "Nhập mã phòng từ giáo viên để bước vào không gian triển lãm 3D và nộp sản phẩm không cần đăng nhập.",
};

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#32b9ff] font-display text-lg font-bold text-white">
          Đang tải...
        </div>
      }
    >
      <StudentJoinClient />
    </Suspense>
  );
}
