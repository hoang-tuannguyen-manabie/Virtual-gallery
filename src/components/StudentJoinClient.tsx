"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";

const FLOATING_SHAPES = [
  {
    className: "left-[5%] top-[16%] h-24 w-24 rounded-3xl bg-[#A6B8FB]/30",
    rotate: "-12deg",
    delay: "0s",
  },
  {
    className: "right-[8%] top-[18%] h-28 w-28 rounded-full bg-[#28C782]/15",
    rotate: "8deg",
    delay: "1.1s",
  },
  {
    className: "left-[14%] bottom-[16%] h-20 w-20 rounded-2xl bg-[#395AD2]/12",
    rotate: "14deg",
    delay: "1.8s",
  },
  {
    className: "right-[14%] bottom-[14%] h-24 w-24 rounded-3xl bg-[#A6B8FB]/25",
    rotate: "-10deg",
    delay: "0.7s",
  },
];

export function StudentJoinClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    const prefill = searchParams.get("code");
    if (prefill) {
      setCode(prefill.toUpperCase());
    }
  }, [searchParams]);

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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-[#F8FAFF] via-[#EEF2FF] to-[#E3ECFF] text-[#0A0F2C] select-none">
      {/* Manabie slide dot-grid & pastel ambient glows */}
      <div className="bg-manabie-dots pointer-events-none fixed inset-0 opacity-80" />
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#A6B8FB]/35 blur-[100px]" />
        <div className="absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-[#395AD2]/15 blur-[110px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#28C782]/15 blur-[100px]" />

        {FLOATING_SHAPES.map((s, idx) => (
          <div
            key={idx}
            className={`animate-vg-float absolute ${s.className}`}
            style={
              {
                "--r": s.rotate,
                animationDelay: s.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Header matching Teacher Home */}
      <header className="relative z-20 border-b border-[#DCE4FF] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/join" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/manabie-logo.png"
              alt="Manabie"
              className="h-7 w-auto object-contain sm:h-8"
            />
            <span className="hidden h-5 w-px bg-[#DCE4FF] sm:inline-block" />
            <span className="hidden font-display text-sm font-bold text-[#395AD2] sm:inline">
              Virtual Gallery
            </span>
          </Link>

          <span className="rounded-full border border-[#C7D4FF] bg-[#EEF2FF] px-3.5 py-1 text-xs font-bold text-[#395AD2]">
            Cổng Học Viên
          </span>

          <Link
            href="/"
            className="rounded-xl border border-[#DCE4FF] bg-white px-3.5 py-2 text-xs font-bold text-[#395AD2] transition hover:border-[#395AD2] hover:bg-[#F5F7FF]"
          >
            Trang Giáo viên
          </Link>
        </div>
      </header>

      {/* Main Centered Join Slide */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="relative flex w-full max-w-4xl items-center justify-center">
          {/* Left Mana Mascot (desktop slide accent) */}
          <div className="pointer-events-none hidden lg:block lg:mr-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/mana-walk.png"
              alt="Mana bước vào triển lãm"
              className="animate-vg-float h-44 w-44 object-contain drop-shadow-xl"
              style={{ "--r": "-4deg" } as React.CSSProperties}
            />
          </div>

          {/* Center White Card */}
          <div className="relative w-full max-w-md pt-10">
            {/* Perched Mana waving mascot above card */}
            <div className="pointer-events-none absolute -top-6 left-1/2 z-20 -translate-x-1/2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/mana-wave.png"
                alt="Mana chào mừng học viên"
                className="animate-vg-float h-28 w-28 object-contain drop-shadow-[0_12px_20px_rgba(57,90,210,0.2)]"
                style={{ "--r": "0deg" } as React.CSSProperties}
              />
            </div>

            <div className="relative rounded-[32px] border-2 border-[#DCE4FF] bg-white px-6 pb-8 pt-16 text-center shadow-[0_24px_60px_rgba(57,90,210,0.14)] sm:px-9">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE4FF] bg-[#F5F7FF] px-3.5 py-1 text-xs font-bold text-[#395AD2]">
                <span className="h-2 w-2 rounded-full bg-[#28C782]" />
                Không cần đăng nhập • Dành cho Học viên
              </div>

              <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#0A0F2C] sm:text-3xl">
                Vào Phòng Trưng Bày 3D
              </h1>

              <p className="mt-2 text-sm text-slate-600">
                Nhập mã phòng do giáo viên cung cấp để tham quan và nộp sản phẩm ngay
              </p>

              {/* Blooket-style tactile input + arrow button in Manabie palette */}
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
                  className="h-14 flex-1 rounded-2xl border-2 border-[#C7D4FF] border-b-4 bg-[#F5F7FF] px-4 text-center font-display text-xl font-extrabold tracking-widest text-[#0A0F2C] placeholder-[#8C9CC8] transition focus:border-[#395AD2] focus:bg-white focus:outline-none sm:text-2xl"
                />

                <button
                  type="submit"
                  disabled={loading}
                  aria-label="Vào phòng"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-b-4 border-[#233B99] bg-[#395AD2] text-white shadow-lg shadow-[#395AD2]/25 transition hover:bg-[#2D4BC0] active:translate-y-0.5 active:border-b-2 disabled:opacity-70"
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

              <div className="mt-6 border-t border-[#EEF2FF] pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setCode("DEMO01");
                    void joinRoom("DEMO01");
                  }}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-full border border-[#C7D4FF] bg-[#EEF2FF] px-4 py-2 text-xs font-bold text-[#395AD2] transition hover:bg-[#DFE7FF]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#28C782]" />
                  Thử phòng mẫu ngay: DEMO01 →
                </button>
              </div>
            </div>
          </div>

          {/* Right Mana Mascot (desktop slide accent) */}
          <div className="pointer-events-none hidden lg:block lg:ml-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/mana-cheer.png"
              alt="Mana cổ vũ"
              className="animate-vg-float h-44 w-44 object-contain drop-shadow-xl"
              style={{ "--r": "5deg", animationDelay: "1.2s" } as React.CSSProperties}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
