"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  KeyRound,
  Lock,
  Palette,
  ShieldCheck,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import {
  EXHIBIT_TYPE_META,
  Exhibit,
  GalleryRoom,
  ROOM_THEMES,
  RoomTheme,
} from "@/lib/types";

interface TeacherPanelModalProps {
  open: boolean;
  room: GalleryRoom;
  exhibits: Exhibit[];
  onClose: () => void;
  onRoomUpdated: (room: GalleryRoom) => void;
  onExhibitDeleted: (exhibitId: string) => void;
}

export function TeacherPanelModal({
  open,
  room,
  exhibits,
  onClose,
  onRoomUpdated,
  onExhibitDeleted,
}: TeacherPanelModalProps) {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [title, setTitle] = useState(room.title);
  const [description, setDescription] = useState(room.description);
  const [theme, setTheme] = useState<RoomTheme>(room.theme);
  const [submissionsOpen, setSubmissionsOpen] = useState(room.submissionsOpen);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(room.title);
    setDescription(room.description);
    setTheme(room.theme);
    setSubmissionsOpen(room.submissionsOpen);
    setError(null);
    setSuccessMsg(null);

    try {
      const saved = sessionStorage.getItem(`vg_pin_${room.code}`);
      if (saved) {
        setPin(saved);
        setUnlocked(true);
      } else if (room.isDemo) {
        setPin("1234");
      }
    } catch {
      // ignore
    }

    const submitUrl = `${window.location.origin}/room/${room.code}?submit=1`;
    QRCode.toDataURL(submitUrl, {
      width: 220,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [open, room]);

  if (!open) return null;

  async function patchRoom(patch: {
    title?: string;
    description?: string;
    theme?: RoomTheme;
    submissionsOpen?: boolean;
  }) {
    setError(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/rooms/${room.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Không thể cập nhật phòng.");
        if (res.status === 403) setUnlocked(false);
        return false;
      }

      try {
        sessionStorage.setItem(`vg_pin_${room.code}`, pin.trim());
      } catch {
        // ignore
      }
      setUnlocked(true);
      onRoomUpdated(data.room);
      setSuccessMsg("Đã cập nhật cài đặt phòng!");
      return true;
    } catch {
      setError("Lỗi kết nối máy chủ.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    await patchRoom({});
  }

  async function handleDeleteExhibit(exhibitId: string) {
    setError(null);
    setSuccessMsg(null);
    setDeletingId(exhibitId);
    try {
      const res = await fetch(
        `/api/rooms/${room.code}/exhibits/${exhibitId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            "x-teacher-pin": pin,
          },
          body: JSON.stringify({ pin }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Không thể xóa tác phẩm.");
        return;
      }
      onExhibitDeleted(exhibitId);
      setSuccessMsg("Đã xóa tác phẩm khỏi phòng trưng bày.");
    } catch {
      setError("Lỗi kết nối khi xóa tác phẩm.");
    } finally {
      setDeletingId(null);
    }
  }

  function copySubmitLink() {
    const link = `${window.location.origin}/room/${room.code}?submit=1`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0A0F2C]/45 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#DCE4FF] bg-white text-[#0A0F2C] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#DCE4FF] p-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#395AD2]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#0A0F2C]">
                Quản trị Giáo viên
              </h2>
              <p className="text-xs text-slate-500">Mã phòng: {room.code}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-[#EEF2FF] hover:text-[#395AD2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {!unlocked ? (
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="rounded-xl border border-[#DCE4FF] bg-[#F5F7FF] p-4 text-xs leading-relaxed text-slate-600">
                Nhập mã PIN quản trị đã đặt khi tạo phòng để thay đổi không gian 3D, đóng/mở nộp bài hoặc kiểm duyệt tác phẩm.
                {room.isDemo && (
                  <p className="mt-2 font-bold text-[#395AD2]">
                    Gợi ý phòng mẫu: Mã PIN trải nghiệm là 1234
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#0A0F2C]">
                  <KeyRound className="h-3.5 w-3.5 text-[#395AD2]" />
                  Mã PIN giáo viên
                </label>
                <input
                  type="password"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Nhập mã PIN..."
                  className="w-full rounded-xl border-2 border-[#DCE4FF] bg-[#F5F7FF] px-3.5 py-2.5 text-sm text-[#0A0F2C] focus:border-[#395AD2] focus:bg-white focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-[#395AD2] py-2.5 text-sm font-bold text-white shadow-md shadow-[#395AD2]/25 hover:bg-[#2D4BC0] disabled:opacity-50"
              >
                {saving ? "Đang xác thực..." : "Mở khóa bảng điều khiển"}
              </button>
            </form>
          ) : (
            <>
              {/* Share Student Submit QR */}
              <div className="rounded-2xl border border-[#DCE4FF] bg-[#F5F7FF] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#395AD2]">
                  Link & QR nộp bài cho học sinh
                </h3>
                <div className="mt-3 flex items-center gap-3">
                  {qrUrl && (
                    <div className="shrink-0 rounded-xl border border-[#DCE4FF] bg-white p-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={qrUrl} alt="QR nộp bài" className="h-20 w-20" />
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <p className="text-xs text-slate-600">
                      Học sinh quét QR hoặc mở link để nộp sản phẩm vào phòng 3D ngay.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={copySubmitLink}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4FF] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A0F2C] hover:bg-[#EEF2FF]"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#395AD2]" />
                        )}
                        {copied ? "Đã chép link" : "Chép link nộp bài"}
                      </button>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(
                            `${window.location.origin}/join`
                          );
                          setSuccessMsg("Đã chép link trang học sinh (/join)!");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7D4FF] bg-[#EEF2FF] px-3 py-1.5 text-xs font-bold text-[#395AD2] hover:bg-[#DFE7FF]"
                      >
                        Chép link /join
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Submissions Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-[#DCE4FF] bg-[#F8FAFF] p-3.5">
                <div>
                  <div className="text-sm font-bold text-[#0A0F2C]">
                    Nhận bài từ học sinh
                  </div>
                  <div className="text-xs text-slate-500">
                    {submissionsOpen
                      ? "Đang mở: học sinh có thể gửi sản phẩm"
                      : "Đã khóa: chỉ xem, không thể gửi thêm"}
                  </div>
                </div>
                <button
                  onClick={() => {
                    const next = !submissionsOpen;
                    setSubmissionsOpen(next);
                    void patchRoom({ submissionsOpen: next });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
                    submissionsOpen
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  {submissionsOpen ? (
                    <>
                      <Unlock className="h-3.5 w-3.5" /> Đang mở
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" /> Đã khóa
                    </>
                  )}
                </button>
              </div>

              {/* Live 3D Theme Switcher */}
              <div>
                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Palette className="h-3.5 w-3.5 text-[#395AD2]" />
                  Đổi phong cách kiến trúc 3D trực tiếp
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(ROOM_THEMES) as RoomTheme[]).map((k) => {
                    const t = ROOM_THEMES[k];
                    const active = theme === k;
                    return (
                      <button
                        key={k}
                        onClick={() => {
                          setTheme(k);
                          void patchRoom({ theme: k });
                        }}
                        className={`rounded-xl border-2 p-2.5 text-left text-xs transition ${
                          active
                            ? "border-[#395AD2] bg-[#EEF2FF] text-[#0A0F2C]"
                            : "border-[#DCE4FF] bg-[#F8FAFF] text-slate-600 hover:border-[#A6B8FB]"
                        }`}
                      >
                        <div
                          className="mb-1.5 h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: t.accentHex }}
                        />
                        <div className="font-bold leading-tight">{t.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Room Title & Description */}
              <div className="space-y-3 rounded-xl border border-[#DCE4FF] bg-[#F8FAFF] p-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tên phòng trưng bày
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-lg border border-[#DCE4FF] bg-white px-3 py-1.5 text-sm text-[#0A0F2C] focus:border-[#395AD2] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Mô tả
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-[#DCE4FF] bg-white px-3 py-1.5 text-xs text-[#0A0F2C] focus:border-[#395AD2] focus:outline-none"
                  />
                </div>
                <button
                  onClick={() => void patchRoom({ title, description })}
                  disabled={saving}
                  className="w-full rounded-lg bg-[#395AD2] py-2 text-xs font-bold text-white hover:bg-[#2D4BC0]"
                >
                  Lưu tên & mô tả
                </button>
              </div>

              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}
              {successMsg && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                  {successMsg}
                </p>
              )}

              {/* Moderate Exhibits */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Danh sách tác phẩm ({exhibits.length})
                </h3>
                <div className="space-y-2">
                  {exhibits.map((ex) => {
                    const isDemoItem = ex.id.startsWith("demo-");
                    return (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE4FF] bg-[#F8FAFF] px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#0A0F2C]">
                            {ex.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                            <span>{ex.studentName}</span>
                            <span>•</span>
                            <span>{EXHIBIT_TYPE_META[ex.type].shortLabel}</span>
                          </div>
                        </div>
                        {!isDemoItem ? (
                          <button
                            onClick={() => handleDeleteExhibit(ex.id)}
                            disabled={deletingId === ex.id}
                            className="shrink-0 rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                            title="Xóa tác phẩm"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <span className="shrink-0 rounded bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-semibold text-[#395AD2]">
                            Mẫu
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
