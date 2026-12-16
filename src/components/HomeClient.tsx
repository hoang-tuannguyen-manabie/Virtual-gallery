"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Box,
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
    <div className="relative min-h-screen overflow-hidden bg-[#07090f] text-slate-100">
      {/* Ambient radial lighting */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-32 -top-32 h-[480px] w-[480px] rounded-full bg-amber-500/12 blur-[120px]" />
        <div className="absolute -right-24 top-1/4 h-[520px] w-[520px] rounded-full bg-indigo-500/12 blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 h-[360px] w-[360px] rounded-full bg-cyan-500/8 blur-[120px]" />
      </div>

      {/* Header */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/20">
            <Box className="h-5 w-5 stroke-[2.4]" />
          </div>
          <div>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Virtual Gallery 3D
            </span>
            <span className="block text-[11px] text-slate-400">
              Triển lãm Web & Nghệ thuật số lớp học
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/join"
            className="rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
          >
            Trang Học Sinh (/join)
          </Link>
          <Link
            href="/room/DEMO01"
            className="hidden rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 sm:inline-flex"
          >
            Xem phòng mẫu 3D
          </Link>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300"
          >
            <Plus className="h-4 w-4" />
            Tạo phòng trưng bày
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Không gian Three.js tương tác trực tiếp trên trình duyệt
            </div>

            <h1 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              Phòng trưng bày ảo 3D cho{" "}
              <span className="bg-gradient-to-r from-amber-300 via-orange-300 to-rose-300 bg-clip-text text-transparent">
                sản phẩm Web & Tranh vẽ số
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
              Giáo viên khởi tạo phòng triển lãm theo từng lớp học chỉ trong vài giây.
              Học sinh nộp trực tiếp{" "}
              <strong className="text-white">Link Web</strong>,{" "}
              <strong className="text-white">tệp .HTML</strong>,{" "}
              <strong className="text-white">gói .ZIP dự án web</strong> hoặc{" "}
              <strong className="text-white">tranh kỹ thuật số</strong> để mọi người bước vào tham quan và chạy thử sản phẩm ngay trong bảo tàng 3D.
            </p>

            {/* Primary CTA + Quick Join */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-xl shadow-amber-500/20 transition hover:bg-amber-300"
              >
                <Plus className="h-4 w-4" />
                Giáo viên: Host phòng mới
              </button>

              <Link
                href="/join"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-sky-400/40 bg-sky-500/15 px-6 py-3.5 text-sm font-bold text-sky-200 transition hover:bg-sky-500/25"
              >
                Học sinh: Nhập mã vào phòng
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/room/DEMO01"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Phòng mẫu 3D
              </Link>
            </div>

            <form
              onSubmit={handleJoinRoom}
              className="mt-6 flex max-w-md flex-col gap-2"
            >
              <div className="flex gap-2 rounded-2xl border border-white/15 bg-slate-900/80 p-1.5 backdrop-blur-md">
                <div className="flex flex-1 items-center gap-2 px-3">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => {
                      setJoinCode(e.target.value.toUpperCase());
                      setJoinError(null);
                    }}
                    placeholder="Nhập mã phòng (VD: DEMO01)..."
                    className="w-full bg-transparent text-sm font-medium uppercase tracking-wider text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-white/15 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
                >
                  Vào phòng
                </button>
              </div>
              {joinError && (
                <p className="px-2 text-xs text-rose-300">{joinError}</p>
              )}
            </form>
          </div>

          {/* Right: 4 Supported Formats Showcase Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-slate-900/70 p-6 shadow-2xl backdrop-blur-xl">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-300">
                4 định dạng trưng bày hỗ trợ
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
                  <div className="rounded-xl bg-sky-500/15 p-2.5 text-sky-300">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Link trang web trực tuyến
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Gắn URL web đã deploy để nhúng trình duyệt tương tác ngay trong khung tranh.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
                  <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-300">
                    <FileCode2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Tệp HTML đơn lẻ (.html)
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Tự động lưu trữ & chạy trực tiếp ứng dụng HTML5/CSS/JS của học sinh.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
                  <div className="rounded-xl bg-violet-500/15 p-2.5 text-violet-300">
                    <FolderArchive className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Gói dự án Web (.zip)
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Giải nén tự động index.html, CSS, JS, ảnh và phục vụ như một website hoàn chỉnh.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-slate-950/60 p-3.5">
                  <div className="rounded-xl bg-rose-500/15 p-2.5 text-rose-300">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      Tranh vẽ kỹ thuật số
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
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
              <h2 className="font-display text-2xl font-bold text-white">
                Các phòng trưng bày đang hoạt động
              </h2>
              <p className="text-sm text-slate-400">
                Chọn một phòng để tham quan 3D hoặc nộp bài của bạn
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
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
                  className="group flex flex-col justify-between rounded-2xl border border-white/12 bg-slate-900/75 p-5 shadow-xl transition hover:-translate-y-0.5 hover:border-amber-400/50 hover:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${themeMeta.badgeClass}`}
                      >
                        {themeMeta.label}
                      </span>
                      <span className="rounded-lg bg-white/10 px-2.5 py-1 font-display text-xs font-bold tracking-widest text-amber-300">
                        {room.code}
                      </span>
                    </div>

                    <h3 className="mt-3.5 font-display text-lg font-bold text-white group-hover:text-amber-300">
                      {room.title}
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {room.description || "Phòng trưng bày sản phẩm sáng tạo của lớp học."}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      <span>{room.teacherName}</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="text-slate-400">
                        {room.exhibitCount} tác phẩm
                      </span>
                      {room.submissionsOpen ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <Unlock className="h-3 w-3" /> Mở
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-500">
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
