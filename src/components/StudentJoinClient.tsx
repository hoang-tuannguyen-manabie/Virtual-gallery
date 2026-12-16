"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Box,
  Brush,
  Code2,
  Frame,
  Loader2,
  Palette,
  Sparkles,
} from "lucide-react";

const FLOATING_TILES = [
  {
    Icon: Frame,
    className: "left-[6%] top-[18%] h-28 w-28 sm:h-36 sm:w-36",
    rotate: "-12deg",
    delay: "0s",
  },
  {
    Icon: Code2,
    className: "left-[16%] bottom-[14%] h-32 w-32 sm:h-44 sm:w-44",
    rotate: "10deg",
    delay: "1.2s",
  },
  {
    Icon: Palette,
    className: "right-[10%] top-[16%] h-32 w-32 sm:h-40 sm:w-40",
    rotate: "14deg",
    delay: "0.7s",
  },
  {
    Icon: Brush,
    className: "right-[14%] bottom-[12%] h-28 w-28 sm:h-36 sm:w-36",
    rotate: "-16deg",
    delay: "1.8s",
  },
  {
    Icon: Box,
    className: "left-[42%] top-[10%] hidden h-24 w-24 md:flex",
    rotate: "8deg",
    delay: "2.2s",
  },
  {
    Icon: Sparkles,
    className: "left-[46%] bottom-[8%] hidden h-28 w-28 md:flex",
    rotate: "-8deg",
    delay: "1.4s",
  },
];

const SPARK_DOTS = [
  { left: "10%", top: "30%", size: 8, delay: "0s" },
  { left: "24%", top: "22%", size: 6, delay: "1.1s" },
  { left: "34%", top: "74%", size: 9, delay: "0.6s" },
  { left: "66%", top: "24%", size: 7, delay: "1.7s" },
  { left: "78%", top: "64%", size: 10, delay: "0.9s" },
  { left: "88%", top: "36%", size: 6, delay: "2.1s" },
  { left: "54%", top: "82%", size: 7, delay: "1.4s" },
  { left: "18%", top: "62%", size: 5, delay: "2.4s" },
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
        triggerError(`Không tìm thấy phòng có mã "${cleaned}". Hãy kiểm tra lại với giáo viên!`);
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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-b from-[#0fa3f0] via-[#32b9ff] to-[#74d4ff] text-white select-none">
      {/* Top Blooket-style purple bar */}
      <header className="relative z-20 flex h-14 items-center justify-between border-b-4 border-[#7a3588] bg-[#9a49aa] px-4 shadow-md sm:px-6">
        <Link
          href="/join"
          className="font-display text-lg font-extrabold tracking-tight text-white drop-shadow-sm sm:text-xl"
        >
          Virtual Gallery
        </Link>

        <span className="text-sm font-bold tracking-wide text-white/95 sm:text-base">
          Vào Phòng Trưng Bày
        </span>

        <Link
          href="/"
          className="text-sm font-bold text-white underline decoration-white/75 underline-offset-4 transition hover:text-amber-200"
        >
          Giáo viên
        </Link>
      </header>

      {/* Playful Floating Tile Background */}
      <div className="pointer-events-none absolute inset-0 top-14 overflow-hidden">
        {/* Diagonal subtle checker pattern */}
        <div
          className="absolute -inset-24 opacity-[0.12]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 2px 2px, rgba(255,255,255,0.85) 2px, transparent 0), linear-gradient(45deg, rgba(255,255,255,0.22) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.22) 75%)",
            backgroundSize: "90px 90px",
          }}
        />

        {/* Floating translucent rounded squares */}
        {FLOATING_TILES.map(({ Icon, className, rotate, delay }, idx) => (
          <div
            key={idx}
            className={`animate-vg-float absolute flex items-center justify-center rounded-3xl bg-white/20 backdrop-blur-[1px] ${className}`}
            style={
              {
                "--r": rotate,
                animationDelay: delay,
              } as React.CSSProperties
            }
          >
            <Icon className="h-1/2 w-1/2 text-white/35" strokeWidth={1.8} />
          </div>
        ))}

        {/* Soft glowing spark dots */}
        {SPARK_DOTS.map((d, idx) => (
          <div
            key={idx}
            className="animate-vg-drift absolute rounded-full bg-white/70"
            style={{
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              animationDelay: d.delay,
            }}
          />
        ))}
      </div>

      {/* Centered Join Card */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-12">
        <div className="w-full max-w-md text-center">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-white [text-shadow:0_5px_0_rgba(14,116,144,0.35)] sm:text-6xl">
            Virtual Gallery
          </h1>

          <form
            onSubmit={handleSubmit}
            className={`mt-7 flex items-stretch justify-center gap-2.5 ${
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
              placeholder="Mã phòng"
              aria-label="Nhập mã phòng trưng bày"
              className="h-14 w-56 rounded-xl border-b-4 border-slate-300 bg-white px-4 text-center font-display text-xl font-extrabold tracking-widest text-slate-700 placeholder-slate-400 shadow-lg transition focus:border-purple-400 focus:outline-none sm:w-64 sm:text-2xl"
            />

            <button
              type="submit"
              disabled={loading}
              aria-label="Vào phòng"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-b-4 border-slate-300 bg-white text-slate-700 shadow-lg transition hover:bg-slate-50 active:translate-y-0.5 active:border-b-2 disabled:opacity-70"
            >
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin text-[#9a49aa]" />
              ) : (
                <ArrowRight className="h-6 w-6 stroke-[2.8]" />
              )}
            </button>
          </form>

          {error && (
            <div className="mx-auto mt-4 max-w-sm rounded-xl border border-rose-300/60 bg-rose-600/90 px-4 py-2 text-xs font-semibold text-white shadow-lg">
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-col items-center gap-3">
            <span className="rounded-full bg-sky-900/25 px-4 py-1.5 text-xs font-semibold text-white/95 backdrop-blur-sm">
              Không cần đăng nhập • Nhập mã từ giáo viên để vào phòng 3D
            </span>

            <button
              type="button"
              onClick={() => {
                setCode("DEMO01");
                void joinRoom("DEMO01");
              }}
              disabled={loading}
              className="rounded-full border border-white/40 bg-white/15 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
            >
              Thử phòng mẫu ngay: DEMO01 →
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
