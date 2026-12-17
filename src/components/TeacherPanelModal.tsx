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
  VALID_ROOM_THEMES,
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
  if (!open) return null;
  return (
    <TeacherPanelBody
      key={room.code}
      room={room}
      exhibits={exhibits}
      onClose={onClose}
      onRoomUpdated={onRoomUpdated}
      onExhibitDeleted={onExhibitDeleted}
    />
  );
}

function TeacherPanelBody({
  room,
  exhibits,
  onClose,
  onRoomUpdated,
  onExhibitDeleted,
}: Omit<TeacherPanelModalProps, "open">) {
  const [pin, setPin] = useState(() => {
    try {
      const saved = sessionStorage.getItem(`vg_pin_${room.code}`);
      if (saved) return saved;
      if (room.isDemo) return "1234";
    } catch {
      // ignore
    }
    return "";
  });
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return Boolean(sessionStorage.getItem(`vg_pin_${room.code}`));
    } catch {
      return false;
    }
  });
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
    const submitUrl = `${window.location.origin}/room/${room.code}?submit=1`;
    QRCode.toDataURL(submitUrl, {
      width: 220,
      margin: 2,
      color: { dark: "#08143A", light: "#ffffff" },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [room.code]);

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
    <div className="fixed inset-0 z-50 flex justify-end bg-[#08143A]/50 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E5E5E5] bg-white text-[#08143A] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E5E5] p-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#227CFF]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#08143A]">
                Quản trị Giáo viên
              </h2>
              <p className="text-xs text-[#78787A]">Mã phòng: {room.code}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#78787A] hover:bg-[#DEFEFF] hover:text-[#227CFF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {!unlocked ? (
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="rounded-xl border border-[#C2F5FF] bg-[#DEFEFF]/60 p-4 text-xs leading-relaxed text-[#0A2777]">
                Nhập mã PIN quản trị đã đặt khi tạo phòng để thay đổi không gian 3D, đóng/mở nộp bài hoặc kiểm duyệt tác phẩm.
                {room.isDemo && (
                  <p className="mt-2 font-bold text-[#227CFF]">
                    Gợi ý phòng mẫu: Mã PIN trải nghiệm là 1234
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#08143A]">
                  <KeyRound className="h-3.5 w-3.5 text-[#227CFF]" />
                  Mã PIN giáo viên
                </label>
                <input
                  type="password"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Nhập mã PIN..."
                  className="w-full rounded-xl border-2 border-[#E5E5E5] bg-[#F9F9F9] px-3.5 py-2.5 text-sm text-[#08143A] focus:border-[#227CFF] focus:bg-white focus:outline-none"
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
                className="w-full rounded-xl bg-[#227CFF] py-2.5 text-sm font-bold text-white shadow-md shadow-[#227CFF]/25 hover:bg-[#0A2777] disabled:opacity-50"
              >
                {saving ? "Đang xác thực..." : "Mở khóa bảng điều khiển"}
              </button>
            </form>
          ) : (
            <>
              {/* Share Student Submit QR */}
              <div className="rounded-2xl border border-[#C2F5FF] bg-[#DEFEFF]/55 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0A2777]">
                  Link & QR nộp bài cho học sinh
                </h3>
                <div className="mt-3 flex items-center gap-3">
                  {qrUrl && (
                    <div className="shrink-0 rounded-xl border border-[#C2F5FF] bg-white p-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={qrUrl} alt="QR nộp bài" className="h-20 w-20" />
                    </div>
                  )}
                  <div className="flex-1 space-y-2">
                    <p className="text-xs text-[#0A2777]/85">
                      Học sinh quét QR hoặc mở link để nộp sản phẩm vào phòng 3D ngay.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={copySubmitLink}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C2F5FF] bg-white px-3 py-1.5 text-xs font-semibold text-[#08143A] hover:bg-[#DEFEFF]"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-[#08DEAA]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#227CFF]" />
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
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFE565] px-3 py-1.5 text-xs font-bold text-[#08143A] hover:bg-[#fff3a1]"
                      >
                        Chép link /join
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Submissions Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-[#E5E5E5] bg-[#F9F9F9] p-3.5">
                <div>
                  <div className="text-sm font-bold text-[#08143A]">
                    Nhận bài từ học sinh
                  </div>
                  <div className="text-xs text-[#78787A]">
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
                      ? "border border-[#C6F7E8] bg-[#E6FFF8] text-[#04422F]"
                      : "border border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  {submissionsOpen ? (
                    <>
                      <Unlock className="h-3.5 w-3.5 text-[#08DEAA]" /> Đang mở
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
                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#78787A]">
                  <Palette className="h-3.5 w-3.5 text-[#227CFF]" />
                  Đổi kiểu phòng 3D trực tiếp
                </label>
                {(
                  [
                    { id: "brand", title: "Manabie Brand" },
                    { id: "season", title: "Chủ đề 4 Mùa" },
                    { id: "classic", title: "Kiến trúc Khác" },
                  ] as const
                ).map((group) => {
                  const items = VALID_ROOM_THEMES.filter(
                    (k) => ROOM_THEMES[k].category === group.id
                  );
                  return (
                    <div key={group.id} className="mb-2.5 last:mb-0">
                      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#0A2777]">
                        {group.title}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {items.map((k) => {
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
                                  ? "border-[#227CFF] bg-[#DEFEFF]/75 text-[#08143A]"
                                  : "border-[#E5E5E5] bg-[#F9F9F9] text-[#78787A] hover:border-[#227CFF]/50"
                              }`}
                            >
                              <div className="mb-1.5 flex items-center justify-between gap-1">
                                <div className="flex items-center gap-1">
                                  <span
                                    className="h-2.5 w-2.5 rounded-full border border-black/10"
                                    style={{ backgroundColor: t.accentHex }}
                                  />
                                  <span
                                    className="h-2.5 w-2.5 rounded-full border border-black/10"
                                    style={{ backgroundColor: t.secondaryHex }}
                                  />
                                </div>
                                {t.hasMascots && (
                                  <span className="rounded bg-[#E6FFF8] px-1.5 py-0.5 text-[9px] font-bold text-[#04422F]">
                                    {t.seasonBadge ?? "Mascot"}
                                  </span>
                                )}
                              </div>
                              <div className="font-display font-bold leading-tight text-[#08143A]">
                                {t.label}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Room Title & Description */}
              <div className="space-y-3 rounded-xl border border-[#E5E5E5] bg-[#F9F9F9] p-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#08143A]">
                    Tên phòng trưng bày
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-1.5 text-sm text-[#08143A] focus:border-[#227CFF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#08143A]">
                    Mô tả
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs text-[#08143A] focus:border-[#227CFF] focus:outline-none"
                  />
                </div>
                <button
                  onClick={() => void patchRoom({ title, description })}
                  disabled={saving}
                  className="w-full rounded-lg bg-[#227CFF] py-2 text-xs font-bold text-white hover:bg-[#0A2777]"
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
                <p className="rounded-lg border border-[#C6F7E8] bg-[#E6FFF8] px-3 py-2 text-xs font-medium text-[#04422F]">
                  {successMsg}
                </p>
              )}

              {/* Moderate Exhibits */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#78787A]">
                  Danh sách tác phẩm ({exhibits.length})
                </h3>
                <div className="space-y-2">
                  {exhibits.map((ex) => {
                    const isDemoItem = ex.id.startsWith("demo-");
                    return (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E5E5] bg-[#F9F9F9] px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#08143A]">
                            {ex.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#78787A]">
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
                          <span className="shrink-0 rounded bg-[#DEFEFF] px-2 py-0.5 text-[10px] font-semibold text-[#0A2777]">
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
