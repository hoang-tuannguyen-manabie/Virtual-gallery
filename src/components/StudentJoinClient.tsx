"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { SignalRings } from "./SignalRings";

export function StudentJoinClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [code, setCode] = useState(
    () => searchParams.get("code")?.toUpperCase() ?? ""
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  function triggerError(msg: string) {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 400);
  }

  async function joinRoom(rawCode: string) {
    const cleaned = rawCode.trim().toUpperCase();
    if (cleaned.length < 3) {
      triggerError("Vui lòng nhập mã phòng do giáo viên cung cấp.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(cleaned)}`);
      if (!res.ok) {
        triggerError(
          `Không tìm thấy phòng có mã "${cleaned}". Hãy kiểm tra lại với giáo viên!`
        );
        setLoading(false);
        return;
      }
      router.push(`/room/${cleaned}`);
    } catch {
      triggerError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void joinRoom(code);
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-[#DEFEFF] via-[#F9F9F9] to-[#FFFEE6] text-[#08143A] select-none">
      {/* Official Manabie Graphic Layout Backdrop: Expanding Signal Rings + Growth Pulse Nodes */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <SignalRings
          variant="corner-tr"
          className="absolute right-0 top-0 h-[62vh] w-[72vw] max-w-4xl"
          strokeOpacity={0.28}
        />
        <SignalRings
          variant="corner-bl"
          className="absolute bottom-0 left-0 h-[55vh] w-[65vw] max-w-3xl"
          strokeOpacity={0.22}
        />
      </div>

      {/* Header matching Teacher Home with Official June 2026 Logo */}
      <header className="relative z-20 border-b border-[#E5E5E5] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/join" className="flex items-center gap-3 px-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/manabie-logo.png"
              alt="Manabie"
              className="h-7 w-auto object-contain sm:h-8"
            />
            <span className="hidden h-5 w-px bg-[#E5E5E5] sm:inline-block" />
            <span className="hidden font-display text-sm font-bold text-[#0A2777] sm:inline">
              Virtual Gallery
            </span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C2F5FF] bg-[#DEFEFF] px-3.5 py-1 text-xs font-bold text-[#0A2777]">
            <span className="h-2 w-2 rounded-full bg-[#08DEAA]" />
            Cổng Học Viên
          </span>

          <Link
            href="/"
            className="rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-2 text-xs font-bold text-[#0A2777] transition hover:border-[#227CFF] hover:text-[#227CFF]"
          >
            Trang Giáo viên
          </Link>
        </div>
      </header>

      {/* Main Centered Join Slide */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="relative flex w-full max-w-4xl items-center justify-center">
          {/* Left Mana Mascot */}
          <div className="pointer-events-none hidden lg:mr-6 lg:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/mana-walk.png"
              alt="Mana bước vào triển lãm"
              className="animate-vg-float h-44 w-44 object-contain drop-shadow-xl"
              style={{ "--r": "-3deg" } as React.CSSProperties}
            />
          </div>

          {/* Center Card */}
          <div className="relative w-full max-w-md pt-10">
            {/* Perched Mana waving mascot above card */}
            <div className="pointer-events-none absolute -top-6 left-1/2 z-20 -translate-x-1/2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/mana-wave.png"
                alt="Mana chào mừng học viên"
                className="animate-vg-float h-28 w-28 object-contain drop-shadow-[0_12px_20px_rgba(34,124,255,0.22)]"
                style={{ "--r": "0deg" } as React.CSSProperties}
              />
            </div>

            <div className="relative rounded-[32px] border-2 border-[#C2F5FF] bg-white px-6 pb-8 pt-16 text-center shadow-[0_24px_60px_rgba(8,20,58,0.12)] sm:px-9">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C6F7E8] bg-[#E6FFF8] px-3.5 py-1 text-xs font-bold text-[#04422F]">
                <span className="h-2 w-2 rounded-full bg-[#08DEAA]" />
                Không cần đăng nhập • Dành cho Học viên
              </div>

              <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#08143A] sm:text-3xl">
                Vào Phòng Trưng Bày 3D
              </h1>

              <p className="mt-2 text-sm text-[#78787A]">
                Nhập mã phòng do giáo viên cung cấp để tham quan cùng Mana và nộp sản phẩm ngay
              </p>

              {/* Blooket-style tactile input + Beacon Blue arrow CTA */}
              <form
                onSubmit={handleSubmit}
                className={`mt-6 flex items-stretch justify-center gap-2.5 ${
                  shake ? "animate-vg-shake" : ""
                }`}
              >
                <input
                  type="text"
                  autoFocus
                  maxLength={12}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase());
                    if (error) setError(null);
                  }}
                  placeholder="MÃ PHÒNG"
                  aria-label="Nhập mã phòng trưng bày"
                  className="h-14 flex-1 rounded-2xl border-2 border-[#C2F5FF] border-b-4 bg-[#DEFEFF]/65 px-4 text-center font-display text-xl font-bold tracking-widest text-[#08143A] placeholder-[#78787A] transition focus:border-[#227CFF] focus:bg-white focus:outline-none sm:text-2xl"
                />

                <button
                  type="submit"
                  disabled={loading}
                  aria-label="Vào phòng"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-b-4 border-[#0A2777] bg-[#227CFF] text-white shadow-lg shadow-[#227CFF]/25 transition hover:bg-[#0A2777] active:translate-y-0.5 active:border-b-2 disabled:opacity-70"
                >
                  {loading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <ArrowRight className="h-6 w-6 stroke-[2.8]" />
                  )}
                </button>
              </form>

              {error && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}

              <div className="mt-6 border-t border-[#F2F4F8] pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setCode("DEMO01");
                    void joinRoom("DEMO01");
                  }}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-full border border-[#FFE565] bg-[#FFFAC2] px-4 py-2 text-xs font-bold text-[#3E3000] transition hover:bg-[#FFE565]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#0A2777]" />
                  Thử phòng mẫu ngay: DEMO01 →
                </button>
              </div>
            </div>
          </div>

          {/* Right Mana Mascot */}
          <div className="pointer-events-none hidden lg:ml-6 lg:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/mana-cheer.png"
              alt="Mana cổ vũ"
              className="animate-vg-float h-44 w-44 object-contain drop-shadow-xl"
              style={{ "--r": "4deg", animationDelay: "1.2s" } as React.CSSProperties}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
