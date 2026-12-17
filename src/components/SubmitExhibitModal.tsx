"use client";

import { useState } from "react";
import JSZip from "jszip";
import {
  FileCode2,
  FolderArchive,
  Globe,
  Image as ImageIcon,
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Exhibit, ExhibitType } from "@/lib/types";
import { extractUrlFromInput, resolveEmbedUrl } from "@/lib/embed-url";

interface SubmitExhibitModalProps {
  open: boolean;
  roomCode: string;
  submissionsOpen: boolean;
  onClose: () => void;
  onSubmitted: (exhibit: Exhibit) => void;
}

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

const TABS: {
  id: ExhibitType;
  label: string;
  hint: string;
  icon: typeof Globe;
}[] = [
  {
    id: "web-link",
    label: "Link Web",
    hint: "Dán URL trang web đã đăng (Vercel, Netlify, GitHub Pages...)",
    icon: Globe,
  },
  {
    id: "html-file",
    label: "File HTML",
    hint: "Tải lên 1 tệp .html chứa toàn bộ mã nguồn trang web",
    icon: FileCode2,
  },
  {
    id: "zip-web",
    label: "Gói ZIP Web",
    hint: "Tải lên tệp .zip chứa index.html, CSS, JS, hình ảnh",
    icon: FolderArchive,
  },
  {
    id: "digital-art",
    label: "Tranh kỹ thuật số",
    hint: "Tải lên tác phẩm vẽ (PNG, JPG, WEBP, SVG)",
    icon: ImageIcon,
  },
];

async function maybeCompressImage(file: File): Promise<File> {
  if (
    file.size <= 3.6 * 1024 * 1024 ||
    file.type === "image/svg+xml" ||
    file.type === "image/gif"
  ) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 2048;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(
            new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
              type: "image/jpeg",
            })
          );
        },
        "image/jpeg",
        0.88
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export function SubmitExhibitModal({
  open,
  roomCode,
  submissionsOpen,
  onClose,
  onSubmitted,
}: SubmitExhibitModalProps) {
  const [type, setType] = useState<ExhibitType>("web-link");
  const [title, setTitle] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [description, setDescription] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [thumbnail, setThumbnail] = useState<File | null>(null);

  const [zipPreview, setZipPreview] = useState<{
    fileCount: number;
    entryHtml: string | null;
    warning?: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleFileSelect(selected: File | null) {
    setError(null);
    setZipPreview(null);
    setFile(selected);

    if (!selected) return;

    if (type === "zip-web") {
      if (selected.size > MAX_BYTES) {
        setZipPreview({
          fileCount: 0,
          entryHtml: null,
          warning: `Tệp ZIP nặng ${(selected.size / 1024 / 1024).toFixed(2)} MB (vượt quá giới hạn 4 MB).`,
        });
        return;
      }

      try {
        const zip = await JSZip.loadAsync(selected);
        const entries = Object.values(zip.files).filter(
          (e) =>
            !e.dir &&
            !e.name.startsWith("__MACOSX/") &&
            !e.name.endsWith(".DS_Store")
        );
        const htmls = entries
          .map((e) => e.name)
          .filter((n) => n.toLowerCase().endsWith(".html") || n.toLowerCase().endsWith(".htm"));

        const entryHtml =
          htmls.find((n) => n.toLowerCase().endsWith("index.html")) ??
          htmls[0] ??
          null;

        setZipPreview({
          fileCount: entries.length,
          entryHtml,
          warning: !entryHtml
            ? "Không tìm thấy tệp .html nào trong file ZIP!"
            : entries.length > 80
              ? `Có ${entries.length} tệp (giới hạn tối đa 80 tệp, hãy bỏ node_modules nếu có).`
              : undefined,
        });
      } catch {
        setZipPreview({
          fileCount: 0,
          entryHtml: null,
          warning: "Không thể đọc nội dung tệp ZIP.",
        });
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!submissionsOpen) return;
    setError(null);
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append("type", type);
      fd.append("title", title);
      fd.append("studentName", studentName);
      fd.append("studentClass", studentClass);
      fd.append("description", description);

      if (type === "web-link") {
        const cleanedUrl = extractUrlFromInput(externalUrl);
        fd.append("externalUrl", cleanedUrl);
      } else {
        if (!file) {
          setError("Vui lòng chọn tệp tác phẩm để tải lên.");
          setSubmitting(false);
          return;
        }
        const finalFile =
          type === "digital-art" ? await maybeCompressImage(file) : file;
        if (finalFile.size > MAX_BYTES) {
          setError("Tệp tải lên vượt quá giới hạn 4 MB.");
          setSubmitting(false);
          return;
        }
        fd.append("file", finalFile);
      }

      if (thumbnail && type !== "digital-art") {
        const finalThumb = await maybeCompressImage(thumbnail);
        fd.append("thumbnail", finalThumb);
      }

      const res = await fetch(`/api/rooms/${roomCode}/exhibits`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Không thể gửi tác phẩm.");
        setSubmitting(false);
        return;
      }

      const exhibit = data.exhibit as Exhibit;
      // Reset fields
      setTitle("");
      setDescription("");
      setExternalUrl("");
      setFile(null);
      setThumbnail(null);
      setZipPreview(null);
      onSubmitted(exhibit);
      onClose();
    } catch {
      setError("Lỗi kết nối máy chủ khi tải lên tác phẩm.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08143A]/50 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-[#C2F5FF] bg-white p-6 text-[#08143A] shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-1.5 text-[#78787A] transition hover:bg-[#DEFEFF] hover:text-[#227CFF]"
          aria-label="Đóng"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/mana-happy.png"
            alt="Mana"
            className="h-12 w-12 shrink-0 object-contain"
          />
          <div>
            <h2 className="font-display text-xl font-bold text-[#08143A]">
              Nộp tác phẩm vào phòng {roomCode}
            </h2>
            <p className="mt-0.5 text-xs text-[#78787A]">
              Chọn hình thức trưng bày: Link trang web, file HTML, gói ZIP dự án web hoặc tranh kỹ thuật số
            </p>
          </div>
        </div>

        {!submissionsOpen ? (
          <div className="rounded-xl border border-[#FFE565] bg-[#FFFAC2] p-4 text-sm font-medium text-[#3E3000]">
            Giáo viên hiện đang tạm khóa chức năng nộp tác phẩm cho phòng trưng bày này.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type Tabs */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = type === tab.id;
                return (
                  <button
                    type="button"
                    key={tab.id}
                    onClick={() => {
                      setType(tab.id);
                      setFile(null);
                      setZipPreview(null);
                      setError(null);
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 px-3 py-3 text-center transition ${
                      active
                        ? "border-[#227CFF] bg-[#DEFEFF]/75 text-[#0A2777]"
                        : "border-[#E5E5E5] bg-[#F9F9F9] text-[#78787A] hover:border-[#227CFF]/50 hover:text-[#08143A]"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-xs font-bold">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="rounded-xl border border-[#C2F5FF] bg-[#DEFEFF]/55 px-3.5 py-2 text-xs font-medium text-[#0A2777]">
              {TABS.find((t) => t.id === type)?.hint}
            </p>

            {/* Student info */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#08143A]">
                  Họ tên học sinh *
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="VD: Nguyễn Minh Khang"
                  className="w-full rounded-xl border-2 border-[#E5E5E5] bg-[#F9F9F9] px-3.5 py-2 text-sm text-[#08143A] placeholder-[#78787A] focus:border-[#227CFF] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#08143A]">
                  Lớp / Nhóm
                </label>
                <input
                  type="text"
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value)}
                  placeholder="VD: 10A2"
                  className="w-full rounded-xl border-2 border-[#E5E5E5] bg-[#F9F9F9] px-3.5 py-2 text-sm text-[#08143A] placeholder-[#78787A] focus:border-[#227CFF] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#08143A]">
                Tên tác phẩm *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Game Hứng Sao HTML5 / Hoàng Hôn Thành Phố"
                className="w-full rounded-xl border-2 border-[#E5E5E5] bg-[#F9F9F9] px-3.5 py-2 text-sm text-[#08143A] placeholder-[#78787A] focus:border-[#227CFF] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Type-specific payload */}
            {type === "web-link" ? (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#08143A]">
                  Đường dẫn trang web (URL hoặc mã nhúng Canva) *
                </label>
                <input
                  type="text"
                  required
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(extractUrlFromInput(e.target.value))}
                  placeholder="https://my-project.vercel.app hoặc link Canva..."
                  className="w-full rounded-xl border-2 border-[#E5E5E5] bg-[#F9F9F9] px-3.5 py-2 text-sm text-[#08143A] placeholder-[#78787A] focus:border-[#227CFF] focus:bg-white focus:outline-none"
                />
                {(() => {
                  if (!externalUrl.trim()) return null;
                  const info = resolveEmbedUrl(externalUrl);
                  if (info.isCanvaSite) {
                    return (
                      <p className="mt-1.5 rounded-xl border border-[#C2F5FF] bg-[#DEFEFF]/60 px-3 py-2 text-[11px] leading-relaxed text-[#0A2777]">
                        <strong>Mẹo Canva Website:</strong> Tên miền <code className="font-semibold">my.canva.site</code> chặn nhúng iframe nên khi xem sẽ hiện thẻ xem trước + nút mở tab mới. Để chạy trực tiếp trong khung 3D, hãy chọn <strong>Chia sẻ → Nhúng</strong> trên Canva và dán link/mã <code className="font-semibold">canva.com/design/.../view?embed</code>.
                      </p>
                    );
                  }
                  if (info.isCanvaDesign) {
                    return (
                      <p className="mt-1.5 rounded-xl border border-[#C6F7E8] bg-[#E6FFF8] px-3 py-2 text-[11px] font-medium text-[#04422F]">
                        Đã nhận diện liên kết thiết kế Canva — hệ thống tự động chuyển sang chế độ nhúng trực tiếp!
                      </p>
                    );
                  }
                  return null;
                })()}
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#08143A]">
                  {type === "html-file"
                    ? "Chọn tệp .html (tối đa 4 MB) *"
                    : type === "zip-web"
                      ? "Chọn tệp .zip dự án web (tối đa 4 MB) *"
                      : "Chọn tệp tranh kỹ thuật số (PNG, JPG, WEBP, SVG) *"}
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#227CFF]/45 bg-[#DEFEFF]/40 px-4 py-5 text-center transition hover:border-[#227CFF] hover:bg-[#DEFEFF]">
                  <Upload className="h-6 w-6 text-[#227CFF]" />
                  <span className="text-sm font-semibold text-[#08143A]">
                    {file ? file.name : "Bấm để chọn tệp từ thiết bị"}
                  </span>
                  {file && (
                    <span className="text-xs text-[#78787A]">
                      {(file.size / 1024).toFixed(1)} KB
                    </span>
                  )}
                  <input
                    type="file"
                    className="hidden"
                    accept={
                      type === "html-file"
                        ? ".html,.htm"
                        : type === "zip-web"
                          ? ".zip"
                          : "image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    }
                    onChange={(e) =>
                      handleFileSelect(e.target.files?.[0] ?? null)
                    }
                  />
                </label>

                {zipPreview && (
                  <div
                    className={`mt-2 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                      zipPreview.warning
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-[#C6F7E8] bg-[#E6FFF8] text-[#04422F]"
                    }`}
                  >
                    {zipPreview.warning ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#08DEAA]" />
                    )}
                    <div>
                      {zipPreview.warning ? (
                        <p>{zipPreview.warning}</p>
                      ) : (
                        <p>
                          Hợp lệ: phát hiện {zipPreview.fileCount} tệp — trang chính:{" "}
                          <code className="font-semibold">{zipPreview.entryHtml}</code>
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {type !== "digital-art" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#08143A]">
                  Ảnh chụp minh họa khung tranh 3D (không bắt buộc — nếu bỏ trống sẽ tự tạo khung xem trước)
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setThumbnail(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-[#78787A] file:mr-3 file:rounded-lg file:border file:border-[#C2F5FF] file:bg-[#DEFEFF] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#0A2777] hover:file:bg-[#C2F5FF]"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#08143A]">
                Giới thiệu về tác phẩm
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ý tưởng thực hiện, công nghệ sử dụng hoặc hướng dẫn tương tác..."
                className="w-full rounded-xl border-2 border-[#E5E5E5] bg-[#F9F9F9] px-3.5 py-2 text-sm text-[#08143A] placeholder-[#78787A] focus:border-[#227CFF] focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#E5E5E5] px-4 py-2.5 text-sm font-semibold text-[#78787A] hover:bg-[#F9F9F9]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting || Boolean(zipPreview?.warning)}
                className="rounded-xl bg-[#227CFF] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#227CFF]/25 transition hover:bg-[#0A2777] disabled:opacity-50"
              >
                {submitting ? "Đang tải lên..." : "Treo lên phòng triển lãm"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
