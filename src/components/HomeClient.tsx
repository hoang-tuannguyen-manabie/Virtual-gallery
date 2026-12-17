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
import {
  GalleryRoom,
  ROOM_THEMES,
  RoomTheme,
  VALID_ROOM_THEMES,
  getRoomThemeMeta,
} from "@/lib/types";
import { CreateRoomModal } from "./CreateRoomModal";
import { SignalRings } from "./SignalRings";

interface HomeClientProps {
  initialRooms: GalleryRoom[];
}

export function HomeClient({ initialRooms }: HomeClientProps) {
  const router = useRouter();
  const [rooms, setRooms] = useState<GalleryRoom[]>(initialRooms);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createDefaultTheme, setCreateDefaultTheme] =
    useState<RoomTheme>("manabie-signal");

  const brandThemes = VALID_ROOM_THEMES.filter(
    (k) => ROOM_THEMES[k].category === "brand"
  );
  const seasonThemes = VALID_ROOM_THEMES.filter(
    (k) => ROOM_THEMES[k].category === "season"
  );

  function openCreateWithTheme(theme: RoomTheme) {
    setCreateDefaultTheme(theme);
    setCreateOpen(true);
  }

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
    <div className="relative min-h-screen overflow-hidden bg-[#F9F9F9] text-[#08143A]">
      {/* Header with Official Manabie Logo & Clearspace */}
      <header className="sticky top-0 z-20 border-b border-[#E5E5E5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            {/* Respecting logo clearspace (1x 'm' width padding around logo) */}
            <Link href="/" className="inline-flex items-center px-1 py-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/manabie-logo.png"
                alt="Manabie"
                className="h-7 w-auto object-contain sm:h-8"
              />
            </Link>
            <span className="hidden h-6 w-px bg-[#E5E5E5] sm:inline-block" />
            <div className="hidden sm:block">
              <span className="font-display text-sm font-bold tracking-tight text-[#0A2777]">
                Virtual Gallery 3D
              </span>
              <span className="block text-[11px] text-[#78787A]">
                Learning Signal Showcase • Triển lãm lớp học
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/join"
              className="rounded-xl border border-[#C2F5FF] bg-[#DEFEFF] px-3.5 py-2 text-xs font-bold text-[#0A2777] transition hover:bg-[#C2F5FF]"
            >
              Trang Học viên
            </Link>
            <Link
              href="/room/DEMO01"
              className="hidden rounded-xl border border-[#E5E5E5] bg-white px-4 py-2 text-xs font-semibold text-[#08143A] transition hover:border-[#227CFF] hover:text-[#227CFF] sm:inline-flex"
            >
              Phòng mẫu 3D
            </Link>
            <button
              onClick={() => openCreateWithTheme("manabie-signal")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#227CFF] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0A2777]"
            >
              <Plus className="h-4 w-4" />
              Tạo phòng trưng bày
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        {/* Hero: Manabie System Layout (Content Space in First Light + Expression Space in Soft Horizon with Signal Rings) */}
        <section className="overflow-hidden rounded-[32px] border border-[#E5E5E5] bg-white shadow-[0_20px_50px_rgba(8,20,58,0.06)] lg:grid lg:grid-cols-12">
          {/* Left Content Space */}
          <div className="relative flex flex-col justify-center bg-[#DEFEFF]/55 px-6 py-9 sm:px-10 lg:col-span-7 lg:py-12">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#227CFF]/20 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0A2777]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#08DEAA]" />
              Manabie as the Learning Signal • Không gian 3D
            </div>

            <h1 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-[#08143A] sm:text-5xl">
              Phòng trưng bày ảo 3D cho{" "}
              <span className="text-[#227CFF]">
                sản phẩm Web & Tranh vẽ số
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#0A2777]/85">
              Giáo viên khởi tạo không gian triển lãm 3D mang dấu ấn Manabie cùng
              dàn <strong className="font-bold text-[#08143A]">Mascot Mana</strong>.
              Học viên nộp trực tiếp{" "}
              <strong className="font-semibold text-[#08143A]">Link Web</strong>,{" "}
              <strong className="font-semibold text-[#08143A]">tệp .HTML</strong>,{" "}
              <strong className="font-semibold text-[#08143A]">gói .ZIP</strong> hoặc{" "}
              <strong className="font-semibold text-[#08143A]">tranh kỹ thuật số</strong>.
            </p>

            {/* Primary CTA + Curiosity Spark Secondary CTA */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                onClick={() => openCreateWithTheme("manabie-signal")}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#227CFF] px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-[#227CFF]/25 transition hover:bg-[#0A2777]"
              >
                <Plus className="h-4 w-4" />
                Giáo viên: Host phòng mới
              </button>

              <Link
                href="/join"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FFE565] px-6 py-3.5 text-sm font-bold text-[#08143A] shadow-sm transition hover:bg-[#fff3a1]"
              >
                Học viên: Nhập mã vào phòng
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/room/DEMO01"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#C2F5FF] bg-white px-5 py-3.5 text-sm font-semibold text-[#0A2777] transition hover:border-[#227CFF]"
              >
                <Sparkles className="h-4 w-4 text-[#08DEAA]" />
                Phòng mẫu 3D
              </Link>
            </div>

            <form
              onSubmit={handleJoinRoom}
              className="mt-6 flex max-w-md flex-col gap-2"
            >
              <div className="flex gap-2 rounded-2xl border border-[#C2F5FF] bg-white p-1.5 shadow-sm">
                <div className="flex flex-1 items-center gap-2 px-3">
                  <Search className="h-4 w-4 text-[#227CFF]" />
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => {
                      setJoinCode(e.target.value.toUpperCase());
                      setJoinError(null);
                    }}
                    placeholder="Nhập nhanh mã phòng (VD: DEMO01)..."
                    className="w-full bg-transparent text-sm font-semibold uppercase tracking-wider text-[#08143A] placeholder-[#78787A] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0A2777] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#227CFF]"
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

          {/* Right Expression Space: Soft Horizon + Official Signal Rings + Mana Mascots */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-[#FFFEE6] p-6 sm:p-8 lg:col-span-5">
            <SignalRings
              variant="corner-tr"
              className="absolute inset-0 h-full w-full"
              strokeOpacity={0.28}
            />

            <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[#FFE565]/60 pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE565] px-3 py-0.5 text-[11px] font-bold text-[#3E3000]">
                  <span className="h-2 w-2 rounded-full bg-[#08DEAA]" />
                  4 định dạng hỗ trợ
                </span>
                <h2 className="mt-2 font-display text-xl font-bold text-[#08143A]">
                  Học liệu trưng bày 3D
                </h2>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/mana-explore.png"
                alt="Mana khám phá"
                className="animate-vg-float h-16 w-16 shrink-0 object-contain drop-shadow-md"
              />
            </div>

            <div className="relative z-10 mt-4 space-y-2.5">
              <div className="flex items-start gap-3 rounded-2xl border border-[#E5E5E5]/80 bg-white/95 p-3.5 shadow-sm">
                <div className="rounded-xl bg-[#DEFEFF] p-2.5 text-[#227CFF]">
                  <Globe className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-sm font-bold text-[#08143A]">
                    Link trang web trực tuyến
                  </div>
                  <p className="mt-0.5 text-xs text-[#78787A]">
                    Gắn URL web đã deploy để nhúng trình duyệt tương tác ngay trong khung tranh.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-[#E5E5E5]/80 bg-white/95 p-3.5 shadow-sm">
                <div className="rounded-xl bg-[#E6FFF8] p-2.5 text-[#04422F]">
                  <FileCode2 className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-sm font-bold text-[#08143A]">
                    Tệp HTML đơn lẻ (.html)
                  </div>
                  <p className="mt-0.5 text-xs text-[#78787A]">
                    Tự động lưu trữ & chạy trực tiếp ứng dụng HTML5/CSS/JS của học viên.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-[#E5E5E5]/80 bg-white/95 p-3.5 shadow-sm">
                <div className="rounded-xl bg-[#C2F5FF]/60 p-2.5 text-[#0A2777]">
                  <FolderArchive className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-sm font-bold text-[#08143A]">
                    Gói dự án Web (.zip)
                  </div>
                  <p className="mt-0.5 text-xs text-[#78787A]">
                    Giải nén tự động index.html, CSS, JS, ảnh thành website hoàn chỉnh.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-[#E5E5E5]/80 bg-white/95 p-3.5 shadow-sm">
                <div className="rounded-xl bg-[#FFFAC2] p-2.5 text-[#735C00]">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-sm font-bold text-[#08143A]">
                    Tranh vẽ kỹ thuật số
                  </div>
                  <p className="mt-0.5 text-xs text-[#78787A]">
                    Treo khung tranh PNG, JPG, WEBP, SVG chuẩn tỷ lệ với đèn rọi bảo tàng 3D.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Brand 3D Room Styles with Mana Mascots Showcase */}
        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#E6FFF8] px-3 py-1 text-[11px] font-bold text-[#04422F]">
                <span className="h-2 w-2 rounded-full bg-[#08DEAA]" />
                Bộ sưu tập Kiến trúc Thương hiệu Manabie 2026
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#08143A]">
                Kiểu phòng 3D chuẩn Brand có Mascot Mana
              </h2>
              <p className="text-sm text-[#78787A]">
                Mỗi sảnh trưng bày theo bộ màu chính thức của Manabie và tích hợp dàn Mascot Mana 3D chuyển động chào đón học viên
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {brandThemes.map((key) => {
              const meta = ROOM_THEMES[key];
              const cardBg =
                key === "manabie-spark"
                  ? "bg-[#FFFEE6] border-[#FFE565]"
                  : key === "manabie-groves"
                    ? "bg-[#E6FFF8] border-[#C6F7E8]"
                    : "bg-[#DEFEFF] border-[#C2F5FF]";

              return (
                <div
                  key={key}
                  className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${cardBg}`}
                >
                  <SignalRings
                    variant={
                      key === "manabie-spark" ? "corner-bl" : "corner-tr"
                    }
                    className="absolute inset-0 h-full w-full"
                    strokeColor={
                      key === "manabie-groves" ? "#04422F" : "#227CFF"
                    }
                    strokeOpacity={0.18}
                  />

                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#08143A] shadow-xs">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: meta.accentHex }}
                        />
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: meta.secondaryHex }}
                        />
                        Có Mascot 3D
                      </span>
                      <h3 className="mt-2.5 font-display text-lg font-bold text-[#08143A]">
                        {meta.label}
                      </h3>
                    </div>

                    {meta.mascotPreview && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={meta.mascotPreview}
                        alt={meta.label}
                        className="h-16 w-16 shrink-0 object-contain drop-shadow-md"
                      />
                    )}
                  </div>

                  <p className="relative z-10 mt-2 text-xs leading-relaxed text-[#0A2777]/85">
                    {meta.subtitle}
                  </p>

                  <div className="relative z-10 mt-4 pt-2">
                    <button
                      type="button"
                      onClick={() => openCreateWithTheme(key)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#0A2777] shadow-sm transition hover:bg-[#227CFF] hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Host phòng kiểu này
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Seasonal 3D Room Styles: Xuân, Hạ, Thu, Đông */}
        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#FFFAC2] px-3 py-1 text-[11px] font-bold text-[#3E3000]">
                <span className="h-2 w-2 rounded-full bg-[#227CFF]" />
                Chủ đề 4 Mùa • Trang trí 3D & Hiệu ứng động
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#08143A]">
                Phong cách phòng theo mùa: Xuân • Hạ • Thu • Đông
              </h2>
              <p className="text-sm text-[#78787A]">
                Trải nghiệm không khí Tết Việt, biển xanh mùa hè, rừng phong thu vàng và Giáng Sinh tuyết rơi cùng Mascot Mana
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {seasonThemes.map((key) => {
              const meta = ROOM_THEMES[key];
              const cardBg =
                key === "season-spring"
                  ? "bg-gradient-to-br from-[#FFF8EC] to-[#FEF08A]/55 border-[#FCA5A5]"
                  : key === "season-summer"
                    ? "bg-gradient-to-br from-[#F0F9FF] to-[#CCFBF1]/70 border-[#7DD3FC]"
                    : key === "season-autumn"
                      ? "bg-gradient-to-br from-[#FFF7ED] to-[#FED7AA]/65 border-[#FDBA74]"
                      : "bg-gradient-to-br from-[#F0F9FF] to-[#DBEAFE] border-[#93C5FD]";

              return (
                <div
                  key={key}
                  className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${cardBg}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#08143A] shadow-xs">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: meta.accentHex }}
                          />
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: meta.secondaryHex }}
                          />
                          {meta.seasonBadge}
                        </span>
                      </div>

                      {meta.mascotPreview && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={meta.mascotPreview}
                          alt={meta.label}
                          className="h-14 w-14 shrink-0 object-contain drop-shadow-md"
                        />
                      )}
                    </div>

                    <h3 className="mt-2 font-display text-base font-bold text-[#08143A]">
                      {meta.label}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#0A2777]/85">
                      {meta.subtitle}
                    </p>
                  </div>

                  <div className="mt-4 pt-2">
                    <button
                      type="button"
                      onClick={() => openCreateWithTheme(key)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#0A2777] shadow-sm transition hover:bg-[#227CFF] hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Host phòng mùa này
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Rooms Grid */}
        <section className="mt-14">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#08143A]">
                Các phòng trưng bày đang hoạt động
              </h2>
              <p className="text-sm text-[#78787A]">
                Chọn một phòng để tham quan 3D hoặc nộp sản phẩm của bạn
              </p>
            </div>
            <span className="rounded-full border border-[#C2F5FF] bg-[#DEFEFF] px-3.5 py-1 text-xs font-bold text-[#0A2777]">
              {rooms.length} phòng
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => {
              const themeMeta = getRoomThemeMeta(room.theme);
              return (
                <Link
                  key={room.code}
                  href={`/room/${room.code}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[#E5E5E5] bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#227CFF] hover:shadow-[0_14px_34px_rgba(34,124,255,0.12)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${themeMeta.lightBadgeClass}`}
                        >
                          {themeMeta.label}
                        </span>
                        {themeMeta.hasMascots && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FFF8] px-2 py-0.5 text-[10px] font-bold text-[#04422F]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#08DEAA]" />
                            Mascot
                          </span>
                        )}
                      </div>
                      <span className="rounded-lg bg-[#DEFEFF] px-2.5 py-1 font-display text-xs font-extrabold tracking-widest text-[#0A2777]">
                        {room.code}
                      </span>
                    </div>

                    <h3 className="mt-3.5 font-display text-lg font-bold text-[#08143A] transition group-hover:text-[#227CFF]">
                      {room.title}
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#78787A]">
                      {room.description ||
                        "Phòng trưng bày sản phẩm sáng tạo của lớp học."}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#F2F4F8] pt-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-medium text-[#08143A]">
                      <User className="h-3.5 w-3.5 text-[#227CFF]" />
                      <span>{room.teacherName}</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="font-medium text-[#78787A]">
                        {room.exhibitCount} tác phẩm
                      </span>
                      {room.submissionsOpen ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#04422F]">
                          <Unlock className="h-3 w-3 text-[#08DEAA]" /> Mở
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#78787A]">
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
        key={createDefaultTheme}
        open={createOpen}
        defaultTheme={createDefaultTheme}
        onClose={() => setCreateOpen(false)}
        onCreated={(room) => {
          setRooms((prev) => [room, ...prev]);
        }}
      />
    </div>
  );
}
