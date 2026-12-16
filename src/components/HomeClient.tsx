"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  FileCode2,
  FolderArchive,
  Globe,
  Image as ImageIcon,
  Lock,
  Plus,
  Search,
  Sparkles,
  Unlock,
  User,
} from "lucide-react";
import { GalleryRoom, ROOM_THEMES } from "@/lib/types";
import { CreateRoomModal } from "./CreateRoomModal";

interface HomeClientProps {
  initialRooms: GalleryRoom[];
}

export function HomeClient({ initialRooms }: HomeClientProps) {
  const router = useRouter();
  const [rooms, setRooms] = useState<GalleryRoom[]>(initialRooms);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  async function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    setJoinError(null);
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length < 3) {
      setJoinError("Vui lòng nhập mã phòng hợp lệ.");
      return;
    }
    const res = await fetch(`/api/rooms/${cleaned}`);
    if (!res.ok) {
      setJoinError(`Không tìm thấy phòng có mã "${cleaned}".`);
      return;
    }
    router.push(`/room/${cleaned}`);
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-[#F8FAFF] via-[#EEF2FF] to-[#E6ECFF] text-[#0A0F2C]">
      {/* Subtle Manabie slide dot-grid & pastel ambient glows */}
      <div className="bg-manabie-dots pointer-events-none fixed inset-0 opacity-75" />
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#A6B8FB]/30 blur-[110px]" />
        <div className="absolute -right-24 top-1/4 h-[460px] w-[460px] rounded-full bg-[#395AD2]/12 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-[340px] w-[340px] rounded-full bg-[#28C782]/15 blur-[110px]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#DCE4FF] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/manabie-logo.png"
              alt="Manabie"
              className="h-7 w-auto object-contain sm:h-8"
            />
            <span className="hidden h-5 w-px bg-[#DCE4FF] sm:inline-block" />
            <div className="hidden sm:block">
              <span className="font-display text-sm font-bold tracking-tight text-[#395AD2]">
                Virtual Gallery 3D
              </span>
              <span className="block text-[11px] text-slate-500">
                Triển lãm Web & Nghệ thuật số lớp học
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/join"
              className="rounded-xl border border-[#C7D4FF] bg-[#EEF2FF] px-3.5 py-2 text-xs font-bold text-[#395AD2] transition hover:bg-[#DFE7FF]"
            >
              Trang Học viên
            </Link>
            <Link
              href="/room/DEMO01"
              className="hidden rounded-xl border border-[#DCE4FF] bg-white px-4 py-2 text-xs font-semibold text-[#0A0F2C] transition hover:border-[#A6B8FB] hover:bg-[#F5F7FF] sm:inline-flex"
            >
              Phòng mẫu 3D
            </Link>
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#395AD2] px-4 py-2 text-xs font-bold text-white shadow-md shadow-[#395AD2]/25 transition hover:bg-[#2D4BC0]"
            >
              <Plus className="h-4 w-4" />
              Tạo phòng trưng bày
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE4FF] bg-white px-3.5 py-1.5 text-xs font-bold text-[#395AD2] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[#28C782]" />
              Học liệu tương tác 3D • Manabie Creative Studio
            </div>

            <h1 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-[#0A0F2C] sm:text-5xl">
              Phòng trưng bày ảo 3D cho{" "}
              <span className="bg-gradient-to-r from-[#395AD2] via-[#5674E8] to-[#28C782] bg-clip-text text-transparent">
                sản phẩm Web & Tranh vẽ số
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
              Giáo viên khởi tạo phòng triển lãm theo từng lớp học chỉ trong vài giây.
              Học viên nộp trực tiếp{" "}
              <strong className="font-semibold text-[#0A0F2C]">Link Web</strong>,{" "}
              <strong className="font-semibold text-[#0A0F2C]">tệp .HTML</strong>,{" "}
              <strong className="font-semibold text-[#0A0F2C]">gói .ZIP dự án web</strong> hoặc{" "}
              <strong className="font-semibold text-[#0A0F2C]">tranh kỹ thuật số</strong> để mọi người bước vào tham quan và trải nghiệm ngay trong không gian 3D.
            </p>

            {/* Primary CTA + Quick Join */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-[#233B99] bg-[#395AD2] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#395AD2]/25 transition hover:bg-[#2D4BC0] active:translate-y-0.5"
              >
                <Plus className="h-4 w-4" />
                Giáo viên: Host phòng mới
              </button>

              <Link
                href="/join"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#C7D4FF] border-b-4 bg-white px-6 py-3 text-sm font-bold text-[#395AD2] shadow-sm transition hover:border-[#395AD2] hover:bg-[#F5F7FF]"
              >
                Học viên: Nhập mã vào phòng
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/room/DEMO01"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#DCE4FF] bg-white/80 px-5 py-3.5 text-sm font-semibold text-[#0A0F2C] transition hover:bg-white"
              >
                <Sparkles className="h-4 w-4 text-[#28C782]" />
                Phòng mẫu 3D
              </Link>
            </div>

            <form
              onSubmit={handleJoinRoom}
              className="mt-6 flex max-w-md flex-col gap-2"
            >
              <div className="flex gap-2 rounded-2xl border-2 border-[#DCE4FF] bg-white p-1.5 shadow-md shadow-[#395AD2]/5">
                <div className="flex flex-1 items-center gap-2 px-3">
                  <Search className="h-4 w-4 text-[#395AD2]" />
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => {
                      setJoinCode(e.target.value.toUpperCase());
                      setJoinError(null);
                    }}
                    placeholder="Nhập nhanh mã phòng (VD: DEMO01)..."
                    className="w-full bg-transparent text-sm font-semibold uppercase tracking-wider text-[#0A0F2C] placeholder-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#395AD2] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#2D4BC0]"
                >
                  Vào phòng
                </button>
              </div>
              {joinError && (
                <p className="px-2 text-xs font-semibold text-rose-600">
                  {joinError}
                </p>
              )}
            </form>
          </div>

          {/* Right: Manabie Slide Showcase Card with Mana Mascot */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl border-2 border-[#DCE4FF] bg-white p-6 shadow-[0_20px_50px_rgba(57,90,210,0.12)]">
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#EEF2FF] pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-bold text-[#395AD2]">
                    Học liệu trưng bày
                  </span>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-[#0A0F2C]">
                    4 định dạng sản phẩm hỗ trợ
                  </h2>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/mana-explore.png"
                  alt="Mana khám phá"
                  className="h-16 w-16 shrink-0 object-contain drop-shadow-md"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div className="flex items-start gap-3.5 rounded-2xl border border-[#E5EBFF] bg-[#F8FAFF] p-3.5 transition hover:border-[#A6B8FB]">
                  <div className="rounded-xl bg-sky-100 p-2.5 text-sky-600">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#0A0F2C]">
                      Link trang web trực tuyến
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Gắn URL web đã deploy để nhúng trình duyệt tương tác ngay trong khung tranh.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-2xl border border-[#E5EBFF] bg-[#F8FAFF] p-3.5 transition hover:border-[#A6B8FB]">
                  <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-600">
                    <FileCode2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#0A0F2C]">
                      Tệp HTML đơn lẻ (.html)
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Tự động lưu trữ & chạy trực tiếp ứng dụng HTML5/CSS/JS của học viên.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-2xl border border-[#E5EBFF] bg-[#F8FAFF] p-3.5 transition hover:border-[#A6B8FB]">
                  <div className="rounded-xl bg-[#EEF2FF] p-2.5 text-[#395AD2]">
                    <FolderArchive className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#0A0F2C]">
                      Gói dự án Web (.zip)
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Giải nén tự động index.html, CSS, JS, ảnh và phục vụ như một website hoàn chỉnh.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-2xl border border-[#E5EBFF] bg-[#F8FAFF] p-3.5 transition hover:border-[#A6B8FB]">
                  <div className="rounded-xl bg-rose-100 p-2.5 text-rose-600">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#0A0F2C]">
                      Tranh vẽ kỹ thuật số
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Treo khung tranh PNG, JPG, WEBP, SVG chuẩn tỷ lệ với đèn rọi bảo tàng 3D.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Active Rooms Grid */}
        <section className="mt-14">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0A0F2C]">
                Các phòng trưng bày đang hoạt động
              </h2>
              <p className="text-sm text-slate-600">
                Chọn một phòng để tham quan 3D hoặc nộp sản phẩm của bạn
              </p>
            </div>
            <span className="rounded-full border border-[#C7D4FF] bg-white px-3.5 py-1 text-xs font-bold text-[#395AD2] shadow-sm">
              {rooms.length} phòng
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => {
              const themeMeta = ROOM_THEMES[room.theme];
              return (
                <Link
                  key={room.code}
                  href={`/room/${room.code}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[#DCE4FF] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#395AD2] hover:shadow-[0_14px_34px_rgba(57,90,210,0.14)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${themeMeta.lightBadgeClass}`}
                      >
                        {themeMeta.label}
                      </span>
                      <span className="rounded-lg bg-[#EEF2FF] px-2.5 py-1 font-display text-xs font-extrabold tracking-widest text-[#395AD2]">
                        {room.code}
                      </span>
                    </div>

                    <h3 className="mt-3.5 font-display text-lg font-bold text-[#0A0F2C] transition group-hover:text-[#395AD2]">
                      {room.title}
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {room.description || "Phòng trưng bày sản phẩm sáng tạo của lớp học."}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#EEF2FF] pt-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-medium text-slate-700">
                      <User className="h-3.5 w-3.5 text-[#395AD2]" />
                      <span>{room.teacherName}</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="font-medium text-slate-500">
                        {room.exhibitCount} tác phẩm
                      </span>
                      {room.submissionsOpen ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                          <Unlock className="h-3 w-3" /> Mở
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Lock className="h-3 w-3" /> Khóa
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <CreateRoomModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(room) => {
          setRooms((prev) => [room, ...prev]);
        }}
      />
    </div>
  );
}
