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
import { resolveEmbedUrl } from "@/lib/embed-url";

interface EmbedCheckResult {
  embeddable: boolean;
  reason?: string;
  finalUrl: string;
  title?: string;
  description?: string;
  image?: string;
  isCanvaSite: boolean;
}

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
  if (!exhibit) return null;
  return (
    <ExhibitViewerBody
      key={exhibit.id}
      exhibit={exhibit}
      roomCode={roomCode}
      onClose={onClose}
      onLiked={onLiked}
      onCommentAdded={onCommentAdded}
    />
  );
}

function ExhibitViewerBody({
  exhibit,
  roomCode,
  onClose,
  onLiked,
  onCommentAdded,
}: {
  exhibit: Exhibit;
  roomCode: string;
  onClose: () => void;
  onLiked: (exhibitId: string, newLikes: number) => void;
  onCommentAdded: (exhibitId: string) => void;
}) {
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [reloadSeed, setReloadSeed] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [showFiles, setShowFiles] = useState(false);

  const [likes, setLikes] = useState(exhibit.likes);
  const [liking, setLiking] = useState(false);
  const [comments, setComments] = useState<ExhibitComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [authorName, setAuthorName] = useState("");
  const [message, setMessage] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  const [embedCheck, setEmbedCheck] = useState<EmbedCheckResult | null>(null);
  const [forceIframe, setForceIframe] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);

  const resolvedWeb =
    exhibit.type === "web-link"
      ? resolveEmbedUrl(exhibit.externalUrl ?? "")
      : null;

  useEffect(() => {
    let active = true;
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
  }, [exhibit.id, roomCode]);

  useEffect(() => {
    if (exhibit.type !== "web-link" || !resolvedWeb?.embedUrl) return;
    let active = true;
    fetch(`/api/embed-check?url=${encodeURIComponent(resolvedWeb.embedUrl)}`)
      .then((r) => r.json())
      .then((data: EmbedCheckResult) => {
        if (active && typeof data.embeddable === "boolean") {
          setEmbedCheck(data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [exhibit.id, exhibit.type, resolvedWeb?.embedUrl]);

  const isWeb = exhibit.type !== "digital-art";
  const webSrc =
    exhibit.type === "web-link"
      ? resolvedWeb?.embedUrl ?? ""
      : `/api/sites/${exhibit.id}/${exhibit.entryFile ?? "index.html"}`;
  const openExternalUrl =
    exhibit.type === "web-link"
      ? resolvedWeb?.openUrl ?? webSrc
      : webSrc;
  const showBlockedFallback =
    exhibit.type === "web-link" &&
    embedCheck !== null &&
    !embedCheck.embeddable &&
    !forceIframe;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#08143A]/80 p-2 backdrop-blur-md sm:p-5">
      <div className="relative flex h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-[#227CFF]/35 bg-[#08143A] shadow-2xl lg:flex-row">
        {/* Left: Interactive Stage */}
        <div
          ref={stageRef}
          className="flex min-h-[45%] flex-1 flex-col bg-[#050C24] lg:min-h-full"
        >
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0A2777]/45 px-4 py-2.5">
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
                    href={openExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#227CFF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#08DEAA] hover:text-[#08143A]"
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
              showBlockedFallback ? (
                <div className="flex h-full w-full items-center justify-center p-2 sm:p-6">
                  <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#C2F5FF]/35 bg-white text-[#08143A] shadow-2xl">
                    {(embedCheck?.image || exhibit.thumbnailUrl) && (
                      <div className="relative h-48 w-full overflow-hidden bg-[#DEFEFF]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={embedCheck?.image || exhibit.thumbnailUrl}
                          alt={embedCheck?.title || exhibit.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}

                    <div className="space-y-4 p-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#DEFEFF] px-3 py-1 text-[11px] font-bold text-[#0A2777]">
                          {embedCheck?.isCanvaSite || resolvedWeb?.isCanvaSite
                            ? "Canva Website"
                            : "Website ngoài"}
                        </span>
                        <span className="truncate text-xs text-[#78787A]">
                          {openExternalUrl}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-xl font-bold text-[#08143A]">
                          {embedCheck?.title || exhibit.title}
                        </h3>
                        {(embedCheck?.description || exhibit.description) && (
                          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#78787A]">
                            {embedCheck?.description || exhibit.description}
                          </p>
                        )}
                      </div>

                      <div className="rounded-2xl border border-[#FFE565] bg-[#FFFEE6] p-3.5 text-xs leading-relaxed text-[#3E3000]">
                        {embedCheck?.isCanvaSite || resolvedWeb?.isCanvaSite ? (
                          <>
                            <strong>Lưu ý từ Canva:</strong> Trang web xuất bản dạng{" "}
                            <code className="rounded bg-white px-1 font-semibold">*.my.canva.site</code>{" "}
                            bị Canva chặn hiển thị trực tiếp trong khung nhúng (chính sách bảo mật trình duyệt). Bạn có thể bấm nút bên dưới để mở xem trực tiếp, hoặc lấy link{" "}
                            <strong>Chia sẻ → Khác → Nhúng (Embed)</strong>{" "}
                            (<code className="rounded bg-white px-1 font-semibold">canva.com/design/.../view?embed</code>) để chạy ngay trong phòng 3D.
                          </>
                        ) : (
                          <>
                            Trang web này bật chính sách bảo mật chặn nhúng trong iframe (X-Frame-Options / CSP). Hãy bấm nút bên dưới để trải nghiệm đầy đủ trong tab mới.
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <a
                          href={openExternalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#227CFF] px-5 py-3 text-sm font-bold text-white shadow-md shadow-[#227CFF]/25 transition hover:bg-[#0A2777]"
                        >
                          Mở Website trong tab mới
                          <ExternalLink className="h-4 w-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setForceIframe(true)}
                          className="rounded-2xl border border-[#E5E5E5] px-4 py-3 text-xs font-semibold text-[#78787A] transition hover:border-[#227CFF] hover:text-[#0A2777]"
                        >
                          Thử nhúng iframe
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center">
                  <iframe
                    key={`${exhibit.id}-${reloadSeed}`}
                    src={webSrc}
                    title={exhibit.title}
                    sandbox={
                      exhibit.type === "web-link"
                        ? "allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-modals allow-popups allow-popups-to-escape-sandbox allow-presentation"
                        : "allow-scripts allow-forms allow-pointer-lock allow-modals allow-popups"
                    }
                    allow="fullscreen; autoplay"
                    style={{ width: iframeMaxWidth }}
                    className="h-full max-w-full rounded-xl border border-white/15 bg-white shadow-2xl transition-all duration-200"
                  />
                  {exhibit.type === "web-link" && (
                    <p className="mt-2 text-center text-[11px] text-[#C2F5FF]/75">
                      Nếu trang không hiển thị do chặn nhúng, hãy bấm{" "}
                      <a
                        href={openExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#FFE565] underline"
                      >
                        Mở tab mới
                      </a>{" "}
                      để xem đầy đủ.
                    </p>
                  )}
                </div>
              )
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
        <div className="flex w-full shrink-0 flex-col border-t border-white/10 bg-[#08143A] lg:w-88 lg:border-l lg:border-t-0">
          <div className="flex items-start justify-between border-b border-white/10 p-4">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                {exhibit.title}
              </h2>
              <p className="mt-1 text-xs text-[#C2F5FF]/85">
                Tác giả:{" "}
                <span className="font-semibold text-[#FFE565]">
                  {exhibit.studentName}
                </span>{" "}
                • Lớp {exhibit.studentClass}
              </p>
            </div>
            <button
              onClick={onClose}
              className="hidden rounded-lg p-1.5 text-[#C2F5FF]/70 hover:bg-white/10 hover:text-white lg:block"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="border-b border-white/10 p-4">
            <p className="text-sm leading-relaxed text-[#DEFEFF]/85">
              {exhibit.description || "Không có mô tả thêm cho tác phẩm này."}
            </p>

            <div className="mt-4 flex items-center gap-3">
              <button
                onClick={handleLike}
                disabled={liking}
                className="inline-flex items-center gap-2 rounded-xl border border-[#FFE565]/40 bg-[#FFE565]/15 px-3.5 py-2 text-xs font-semibold text-[#FFE565] transition hover:bg-[#FFE565]/25"
              >
                <Heart className="h-4 w-4 fill-[#FFE565] text-[#FFE565]" />
                Thích ({likes})
              </button>
              <div className="inline-flex items-center gap-1.5 text-xs text-[#C2F5FF]/75">
                <MessageCircle className="h-4 w-4 text-[#08DEAA]" />
                {comments.length} nhận xét
              </div>
            </div>
          </div>

          {/* Comments List */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {loadingComments ? (
              <p className="text-xs text-[#C2F5FF]/60">Đang tải nhận xét...</p>
            ) : comments.length === 0 ? (
              <p className="text-xs text-[#C2F5FF]/60">
                Chưa có nhận xét nào. Hãy để lại lời khen hoặc góp ý cho tác giả!
              </p>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#227CFF]/25 bg-[#0A2777]/35 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#08DEAA]">
                      {c.authorName}
                    </span>
                    <span className="text-[10px] text-[#C2F5FF]/60">
                      {new Date(c.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/90">
                    {c.message}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Add comment */}
          <form
            onSubmit={handleSendComment}
            className="space-y-2 border-t border-white/10 bg-[#050C24] p-3"
          >
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Tên của bạn (GV / Bạn học)"
              className="w-full rounded-lg border border-[#227CFF]/30 bg-[#08143A] px-3 py-1.5 text-xs text-white placeholder-[#C2F5FF]/40 focus:border-[#08DEAA] focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Viết nhận xét cho tác phẩm..."
                className="flex-1 rounded-lg border border-[#227CFF]/30 bg-[#08143A] px-3 py-1.5 text-xs text-white placeholder-[#C2F5FF]/40 focus:border-[#08DEAA] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingComment || !message.trim()}
                className="rounded-lg bg-[#227CFF] p-2 text-white hover:bg-[#08DEAA] hover:text-[#08143A] disabled:opacity-50"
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
