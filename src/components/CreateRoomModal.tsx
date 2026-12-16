"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  KeyRound,
  Palette,
  Sparkles,
  User,
  X,
  ArrowRight,
} from "lucide-react";
import { GalleryRoom, ROOM_THEMES, RoomTheme } from "@/lib/types";

interface CreateRoomModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (room: GalleryRoom) => void;
}

export function CreateRoomModal({
  open,
  onClose,
  onCreated,
}: CreateRoomModalProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState<RoomTheme>("modern");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createdRoom, setCreatedRoom] = useState<GalleryRoom | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, teacherName, description, theme, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Không thể tạo phòng trưng bày.");
        setLoading(false);
        return;
      }

      const room = data.room as GalleryRoom;
      setCreatedRoom(room);
      onCreated?.(room);

      // Save PIN to sessionStorage so teacher is automatically authenticated
      try {
        sessionStorage.setItem(`vg_pin_${room.code}`, pin.trim());
      } catch {
        // ignore
      }

      const submitUrl = `${window.location.origin}/room/${room.code}?submit=1`;
      const qr = await QRCode.toDataURL(submitUrl, {
        width: 240,
        margin: 2,
        color: { dark: "#0f172a", light: "#ffffff" },
      });
      setQrDataUrl(qr);
    } catch {
      setError("Lỗi kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  function copyText(text: string, label: string) {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  }

  function handleResetAndClose() {
    setTitle("");
    setTeacherName("");
    setDescription("");
    setPin("");
    setTheme("modern");
    setError(null);
    setCreatedRoom(null);
    setQrDataUrl(null);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-white/15 bg-slate-900 p-6 shadow-2xl">
        <button
          onClick={handleResetAndClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Đóng"
        >
          <X className="h-5 w-5" />
        </button>

        {!createdRoom ? (
          <>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Tạo phòng trưng bày 3D mới
                </h2>
                <p className="text-xs text-slate-400">
                  Giáo viên host không gian riêng để học sinh nộp sản phẩm Web & Tranh vẽ
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-200">
                  Tên phòng trưng bày *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Triển lãm Tin học & Mỹ thuật số Lớp 10A1"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-200">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    Tên giáo viên *
                  </label>
                  <input
                    type="text"
                    required
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    placeholder="VD: Thầy Tuấn / Cô Lan"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-200">
                    <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                    Mã PIN quản trị (tối thiểu 4 ký tự) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="Dùng để khóa/xóa bài"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-200">
                  Mô tả ngắn (không bắt buộc)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Hướng dẫn học sinh nộp sản phẩm hoặc chủ đề buổi triển lãm..."
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-2 flex items-center gap-1.5 text-sm font-medium text-slate-200">
                  <Palette className="h-3.5 w-3.5 text-slate-400" />
                  Phong cách kiến trúc 3D
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(Object.keys(ROOM_THEMES) as RoomTheme[]).map((key) => {
                    const t = ROOM_THEMES[key];
                    const selected = theme === key;
                    return (
                      <button
                        type="button"
                        key={key}
                        onClick={() => setTheme(key)}
                        className={`rounded-xl border p-3 text-left transition ${
                          selected
                            ? "border-amber-400 bg-amber-500/10 ring-1 ring-amber-400/50"
                            : "border-white/10 bg-slate-950/50 hover:border-white/25"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: t.accentHex }}
                          />
                          <span className="text-xs font-semibold text-white">
                            {t.label}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                          {t.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
                >
                  {loading ? "Đang khởi tạo..." : "Khởi tạo phòng 3D"}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="space-y-5">
            <div className="text-center">
              <div className="mx-auto mb-2 inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Check className="h-3.5 w-3.5" />
                Phòng trưng bày đã sẵn sàng!
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                {createdRoom.title}
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Chia sẻ mã phòng hoặc mã QR dưới đây cho học sinh nộp bài
              </p>
            </div>

            <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 sm:flex-row">
              {qrDataUrl && (
                <div className="shrink-0 rounded-xl bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt="QR Code nộp bài"
                    className="h-32 w-32"
                  />
                </div>
              )}
              <div className="w-full space-y-3">
                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-400">
                    Mã phòng trưng bày
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="rounded-lg bg-amber-400/15 px-3 py-1.5 font-display text-xl font-bold tracking-widest text-amber-300">
                      {createdRoom.code}
                    </span>
                    <button
                      onClick={() => copyText(createdRoom.code, "code")}
                      className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10"
                      title="Sao chép mã phòng"
                    >
                      {copiedField === "code" ? (
                        <Check className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-400">
                    Trang nhập mã cho học sinh (không cần đăng nhập)
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      readOnly
                      value={`${typeof window !== "undefined" ? window.location.origin : ""}/join`}
                      className="w-full rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-xs text-sky-300"
                    />
                    <button
                      onClick={() =>
                        copyText(`${window.location.origin}/join`, "join")
                      }
                      className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      {copiedField === "join" ? "Đã chép" : "Chép link"}
                    </button>
                  </div>
                </div>

                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-400">
                    Link nộp bài trực tiếp cho học sinh
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      readOnly
                      value={`${typeof window !== "undefined" ? window.location.origin : ""}/room/${createdRoom.code}?submit=1`}
                      className="w-full rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300"
                    />
                    <button
                      onClick={() =>
                        copyText(
                          `${window.location.origin}/room/${createdRoom.code}?submit=1`,
                          "submit"
                        )
                      }
                      className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      {copiedField === "submit" ? "Đã chép" : "Chép link"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={handleResetAndClose}
                className="rounded-xl border border-white/15 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5"
              >
                Đóng
              </button>
              <button
                onClick={() => router.push(`/room/${createdRoom.code}`)}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300"
              >
                Bước vào phòng 3D ngay
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
