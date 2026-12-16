"use client";

import { useEffect, useRef, useState } from "react";
import {
  Download,
  ExternalLink,
  FolderOpen,
  Heart,
  Maximize2,
  MessageCircle,
  Monitor,
  RefreshCw,
  Send,
  Smartphone,
  Tablet,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { EXHIBIT_TYPE_META, Exhibit, ExhibitComment } from "@/lib/types";

interface ExhibitViewerModalProps {
  exhibit: Exhibit | null;
  roomCode: string;
  onClose: () => void;
  onLiked: (exhibitId: string, newLikes: number) => void;
  onCommentAdded: (exhibitId: string) => void;
}

type ViewportMode = "desktop" | "tablet" | "mobile";

export function ExhibitViewerModal({
  exhibit,
  roomCode,
  onClose,
  onLiked,
  onCommentAdded,
}: ExhibitViewerModalProps) {
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [reloadSeed, setReloadSeed] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [showFiles, setShowFiles] = useState(false);

  const [likes, setLikes] = useState(0);
  const [liking, setLiking] = useState(false);
  const [comments, setComments] = useState<ExhibitComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [message, setMessage] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!exhibit) return;
    setLikes(exhibit.likes);
    setZoom(1);
    setViewport("desktop");
    setShowFiles(false);
    setReloadSeed((s) => s + 1);

    let active = true;
    setLoadingComments(true);
    fetch(`/api/rooms/${roomCode}/exhibits/${exhibit.id}/comments`)
      .then((r) => r.json())
      .then((data) => {
        if (active && Array.isArray(data.comments)) {
          setComments(data.comments);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingComments(false);
      });

    return () => {
      active = false;
    };
  }, [exhibit, roomCode]);

  if (!exhibit) return null;

  const isWeb = exhibit.type !== "digital-art";
  const webSrc =
    exhibit.type === "web-link"
      ? exhibit.externalUrl ?? ""
      : `/api/sites/${exhibit.id}/${exhibit.entryFile ?? "index.html"}`;

  const meta = EXHIBIT_TYPE_META[exhibit.type];

  async function handleLike() {
    if (!exhibit || liking) return;
    setLiking(true);
    try {
      const res = await fetch(
        `/api/rooms/${roomCode}/exhibits/${exhibit.id}/react`,
        { method: "POST" }
      );
      if (res.ok) {
        const data = await res.json();
        setLikes(data.likes);
        onLiked(exhibit.id, data.likes);
      }
    } finally {
      setLiking(false);
    }
  }

  async function handleSendComment(e: React.FormEvent) {
    e.preventDefault();
    if (!exhibit || !message.trim() || sendingComment) return;
    setSendingComment(true);
    try {
      const res = await fetch(
        `/api/rooms/${roomCode}/exhibits/${exhibit.id}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ authorName, message }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        setComments((prev) => [...prev, data.comment]);
        setMessage("");
        onCommentAdded(exhibit.id);
      }
    } finally {
      setSendingComment(false);
    }
  }

  function handleFullscreen() {
    if (!stageRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      stageRef.current.requestFullscreen?.();
    }
  }

  const iframeMaxWidth =
    viewport === "mobile"
      ? "390px"
      : viewport === "tablet"
        ? "768px"
        : "100%";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-5 backdrop-blur-md">
      <div className="relative flex h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950 shadow-2xl lg:flex-row">
        {/* Left: Interactive Stage */}
        <div
          ref={stageRef}
          className="flex min-h-[45%] flex-1 flex-col bg-[#050811] lg:min-h-full"
        >
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/90 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
              {exhibit.type === "zip-web" && exhibit.siteFiles && (
                <button
                  onClick={() => setShowFiles((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  {exhibit.siteFiles.length} tệp
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {isWeb ? (
                <>
                  <div className="hidden items-center rounded-lg border border-white/10 bg-slate-950 p-0.5 sm:flex">
                    <button
                      onClick={() => setViewport("desktop")}
                      className={`rounded-md p-1.5 ${
                        viewport === "desktop"
                          ? "bg-white/15 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                      title="Màn hình máy tính"
                    >
                      <Monitor className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setViewport("tablet")}
                      className={`rounded-md p-1.5 ${
                        viewport === "tablet"
                          ? "bg-white/15 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                      title="Máy tính bảng (768px)"
                    >
                      <Tablet className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setViewport("mobile")}
                      className={`rounded-md p-1.5 ${
                        viewport === "mobile"
                          ? "bg-white/15 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                      title="Điện thoại (390px)"
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    onClick={() => setReloadSeed((s) => s + 1)}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                    title="Tải lại trang web"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <button
                    onClick={handleFullscreen}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                    title="Toàn màn hình"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                  <a
                    href={webSrc}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                  >
                    Mở tab mới
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)))}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10"
                    title="Thu nhỏ"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="px-1.5 text-xs text-slate-300">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    onClick={() => setZoom((z) => Math.min(3, +(z + 0.5).toFixed(1)))}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10"
                    title="Phóng to"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    onClick={handleFullscreen}
                    className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10"
                    title="Toàn màn hình"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                  {exhibit.imageUrl && (
                    <a
                      href={exhibit.imageUrl}
                      download
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Tải về
                    </a>
                  )}
                </>
              )}

              <button
                onClick={onClose}
                className="ml-1 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Optional ZIP file list bar */}
          {showFiles && exhibit.siteFiles && (
            <div className="max-h-28 overflow-y-auto border-b border-white/10 bg-slate-900/60 px-4 py-2 text-xs text-slate-300">
              <div className="mb-1 font-semibold text-slate-400">
                Danh sách tệp trong gói ZIP:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {exhibit.siteFiles.map((f) => (
                  <span
                    key={f}
                    className="rounded bg-white/10 px-2 py-0.5 font-mono text-[11px]"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Stage content */}
          <div className="relative flex flex-1 items-center justify-center overflow-auto p-3">
            {isWeb ? (
              <div className="flex h-full w-full flex-col items-center justify-center">
                <iframe
                  key={`${exhibit.id}-${reloadSeed}`}
                  src={webSrc}
                  title={exhibit.title}
                  sandbox="allow-scripts allow-forms allow-pointer-lock allow-modals allow-popups"
                  style={{ width: iframeMaxWidth }}
                  className="h-full max-w-full rounded-xl border border-white/15 bg-white shadow-2xl transition-all duration-200"
                />
                {exhibit.type === "web-link" && (
                  <p className="mt-2 text-center text-[11px] text-slate-400">
                    Lưu ý: Nếu trang ngoài chặn nhúng trực tiếp (X-Frame-Options), hãy bấm{" "}
                    <a
                      href={webSrc}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-300 underline"
                    >
                      Mở tab mới
                    </a>{" "}
                    để xem đầy đủ.
                  </p>
                )}
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center overflow-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={exhibit.imageUrl}
                  alt={exhibit.title}
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: "center center",
                  }}
                  className="max-h-full max-w-full rounded-lg object-contain shadow-2xl transition-transform duration-150"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right: Info & Comments Sidebar */}
        <div className="flex w-full shrink-0 flex-col border-t border-white/10 bg-slate-900 lg:w-88 lg:border-l lg:border-t-0">
          <div className="flex items-start justify-between border-b border-white/10 p-4">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                {exhibit.title}
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                Tác giả:{" "}
                <span className="font-semibold text-amber-300">
                  {exhibit.studentName}
                </span>{" "}
                • Lớp {exhibit.studentClass}
              </p>
            </div>
            <button
              onClick={onClose}
              className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:block"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="border-b border-white/10 p-4">
            <p className="text-sm leading-relaxed text-slate-300">
              {exhibit.description || "Không có mô tả thêm cho tác phẩm này."}
            </p>

            <div className="mt-4 flex items-center gap-3">
              <button
                onClick={handleLike}
                disabled={liking}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
              >
                <Heart className="h-4 w-4 fill-rose-400 text-rose-400" />
                Thích ({likes})
              </button>
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <MessageCircle className="h-4 w-4" />
                {comments.length} nhận xét
              </div>
            </div>
          </div>

          {/* Comments List */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {loadingComments ? (
              <p className="text-xs text-slate-500">Đang tải nhận xét...</p>
            ) : comments.length === 0 ? (
              <p className="text-xs text-slate-500">
                Chưa có nhận xét nào. Hãy để lại lời khen hoặc góp ý cho tác giả!
              </p>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-white/10 bg-slate-950/60 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-300">
                      {c.authorName}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(c.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    {c.message}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Add comment */}
          <form
            onSubmit={handleSendComment}
            className="space-y-2 border-t border-white/10 bg-slate-950/60 p-3"
          >
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Tên của bạn (GV / Bạn học)"
              className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Viết nhận xét cho tác phẩm..."
                className="flex-1 rounded-lg border border-white/10 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingComment || !message.trim()}
                className="rounded-lg bg-amber-400 p-2 text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                title="Gửi nhận xét"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
