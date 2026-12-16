"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Gamepad2,
  Heart,
  LayoutGrid,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  X,
  Check,
  Copy,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  EXHIBIT_TYPE_META,
  Exhibit,
  ExhibitType,
  GalleryRoom,
  ROOM_THEMES,
} from "@/lib/types";
import { VisitorPose } from "@/lib/three/GalleryEngine";
import { Gallery3D, Gallery3DHandle } from "./Gallery3D";
import { GalleryMinimap } from "./GalleryMinimap";
import { SubmitExhibitModal } from "./SubmitExhibitModal";
import { ExhibitViewerModal } from "./ExhibitViewerModal";
import { TeacherPanelModal } from "./TeacherPanelModal";
import { TouchController } from "./TouchController";

interface RoomClientProps {
  initialRoom: GalleryRoom;
  initialExhibits: Exhibit[];
}

export function RoomClient({
  initialRoom,
  initialExhibits,
}: RoomClientProps) {
  const searchParams = useSearchParams();
  const galleryRef = useRef<Gallery3DHandle | null>(null);

  const [room, setRoom] = useState<GalleryRoom>(initialRoom);
  const [exhibits, setExhibits] = useState<Exhibit[]>(initialExhibits);
  const [selectedExhibit, setSelectedExhibit] = useState<Exhibit | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogFilter, setCatalogFilter] = useState<ExhibitType | "all">("all");

  const [pose, setPose] = useState<VisitorPose>({ x: 0, z: 6, yaw: 0 });
  const [pointerLocked, setPointerLocked] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [showTouchController, setShowTouchController] = useState(false);
  const [touchOverride, setTouchOverride] = useState<boolean | null>(null);
  const [tourIdx, setTourIdx] = useState<number>(-1);
  const [autoTour, setAutoTour] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Detect phone / tablet for automatic TouchController visibility
  useEffect(() => {
    if (touchOverride !== null) return;
    const detect = () => {
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      const hasTouch =
        (navigator.maxTouchPoints ?? 0) > 0 && window.innerWidth <= 1280;
      const isSmallScreen = window.innerWidth < 1024;
      setShowTouchController(isCoarse || hasTouch || isSmallScreen);
    };
    detect();
    const mq = window.matchMedia("(pointer: coarse)");
    mq.addEventListener?.("change", detect);
    window.addEventListener("resize", detect);
    return () => {
      mq.removeEventListener?.("change", detect);
      window.removeEventListener("resize", detect);
    };
  }, [touchOverride]);

  const handleTouchMove = useCallback((forward: number, strafe: number) => {
    galleryRef.current?.setVirtualMove(forward, strafe);
  }, []);

  const handleTouchTurn = useCallback((turn: number) => {
    galleryRef.current?.setVirtualTurn(turn);
  }, []);

  // Auto-open submission modal when arriving via ?submit=1
  useEffect(() => {
    if (searchParams.get("submit") === "1") {
      setSubmitOpen(true);
    }
  }, [searchParams]);

  // Guided Tour Auto-Play timer
  useEffect(() => {
    if (!autoTour || exhibits.length === 0) return;

    const timer = setInterval(() => {
      setTourIdx((prev) => {
        const next = (prev + 1) % exhibits.length;
        const target = exhibits[next];
        if (target) {
          galleryRef.current?.focusExhibit(target.id);
        }
        return next;
      });
    }, 4500);

    return () => clearInterval(timer);
  }, [autoTour, exhibits]);

  function stepTour(dir: 1 | -1) {
    if (exhibits.length === 0) return;
    setAutoTour(false);
    setTourIdx((prev) => {
      const base = prev < 0 ? 0 : prev;
      const next = (base + dir + exhibits.length) % exhibits.length;
      const target = exhibits[next];
      if (target) {
        galleryRef.current?.focusExhibit(target.id);
      }
      return next;
    });
  }

  function toggleAutoTour() {
    if (exhibits.length === 0) return;
    setAutoTour((prev) => {
      const next = !prev;
      if (next) {
        const idx = tourIdx < 0 ? 0 : tourIdx;
        setTourIdx(idx);
        galleryRef.current?.focusExhibit(exhibits[idx].id);
      }
      return next;
    });
  }

  function handleSubmitted(newExhibit: Exhibit) {
    setExhibits((prev) => [...prev, newExhibit]);
    setRoom((r) => ({ ...r, exhibitCount: r.exhibitCount + 1 }));
    setTimeout(() => {
      galleryRef.current?.focusExhibit(newExhibit.id);
    }, 250);
  }

  function handleExhibitDeleted(exhibitId: string) {
    setExhibits((prev) => prev.filter((e) => e.id !== exhibitId));
    setRoom((r) => ({ ...r, exhibitCount: Math.max(0, r.exhibitCount - 1) }));
    if (selectedExhibit?.id === exhibitId) {
      setSelectedExhibit(null);
    }
  }

  function handleLiked(exhibitId: string, newLikes: number) {
    setExhibits((prev) =>
      prev.map((e) => (e.id === exhibitId ? { ...e, likes: newLikes } : e))
    );
  }

  function handleCommentAdded(exhibitId: string) {
    setExhibits((prev) =>
      prev.map((e) =>
        e.id === exhibitId ? { ...e, commentsCount: e.commentsCount + 1 } : e
      )
    );
  }

  function copyRoomCode() {
    navigator.clipboard.writeText(room.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  }

  const filteredExhibits = useMemo(() => {
    if (catalogFilter === "all") return exhibits;
    return exhibits.filter((e) => e.type === catalogFilter);
  }, [exhibits, catalogFilter]);

  const currentTourExhibit =
    tourIdx >= 0 && tourIdx < exhibits.length ? exhibits[tourIdx] : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#07090f]">
      {/* 3D Canvas */}
      <Gallery3D
        ref={galleryRef}
        roomCode={room.code}
        roomTitle={room.title}
        teacherName={room.teacherName}
        theme={room.theme}
        exhibits={exhibits}
        onSelectExhibit={(ex) => {
          setAutoTour(false);
          setSelectedExhibit(ex);
        }}
        onPoseChange={setPose}
        onPointerLockChange={setPointerLocked}
        onZoomChange={setZoomPercent}
      />

      {/* Top Glass HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-4">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-white/15 bg-slate-950/75 px-3 py-2 shadow-2xl backdrop-blur-md">
          <Link
            href="/"
            className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#395AD2] shadow-sm transition hover:opacity-90"
            title="Về trang chủ Manabie"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/manabie-icon.png"
              alt="Manabie"
              className="h-8 w-8 object-cover"
            />
          </Link>
          <div className="min-w-0 max-w-[180px] sm:max-w-xs">
            <h1 className="truncate font-display text-sm font-bold text-white">
              {room.title}
            </h1>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="truncate">GV: {room.teacherName}</span>
              <span>•</span>
              <span className="truncate text-amber-300/90">
                {ROOM_THEMES[room.theme].label}
              </span>
            </div>
          </div>

          <button
            onClick={copyRoomCode}
            className="hidden items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-bold tracking-wider text-amber-300 hover:bg-amber-400/20 sm:inline-flex"
            title="Sao chép mã phòng"
          >
            {room.code}
            {copiedCode ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Action buttons */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Guided tour controls */}
          <div className="flex items-center gap-1 rounded-2xl border border-white/15 bg-slate-950/75 p-1 shadow-xl backdrop-blur-md">
            <button
              onClick={() => stepTour(-1)}
              className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              title="Tác phẩm trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={toggleAutoTour}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                autoTour
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-200 hover:bg-white/10"
              }`}
              title="Tham quan tự động"
            >
              {autoTour ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">
                {autoTour ? "Đang dẫn" : "Tham quan"}
              </span>
            </button>
            <button
              onClick={() => stepTour(1)}
              className="rounded-xl p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              title="Tác phẩm tiếp theo"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            onClick={() => setCatalogOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/75 px-3.5 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md hover:bg-slate-900"
          >
            <LayoutGrid className="h-4 w-4 text-sky-300" />
            <span>Danh sách ({exhibits.length})</span>
          </button>

          <button
            onClick={() => setSubmitOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xl transition hover:bg-amber-300"
          >
            <Plus className="h-4 w-4" />
            <span>Nộp tác phẩm</span>
          </button>

          <button
            onClick={() => setTeacherOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/75 px-3 py-2 text-xs font-semibold text-slate-200 shadow-xl backdrop-blur-md hover:bg-slate-900"
            title="Bảng điều khiển Giáo viên"
          >
            <ShieldCheck className="h-4 w-4 text-amber-300" />
            <span className="hidden sm:inline">Giáo viên</span>
          </button>
        </div>
      </header>

      {/* Active Tour Floating Banner */}
      {currentTourExhibit && (
        <div className="pointer-events-auto fixed left-1/2 top-20 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-amber-400/30 bg-slate-950/85 px-4 py-2 shadow-2xl backdrop-blur-md">
          <Compass className="h-4 w-4 shrink-0 text-amber-300" />
          <div className="min-w-0 max-w-[220px] sm:max-w-xs">
            <div className="truncate text-xs font-semibold text-white">
              {currentTourExhibit.title}
            </div>
            <div className="text-[11px] text-slate-400">
              {currentTourExhibit.studentName} ({tourIdx + 1}/{exhibits.length})
            </div>
          </div>
          <button
            onClick={() => setSelectedExhibit(currentTourExhibit)}
            className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300"
          >
            Mở xem
          </button>
          <button
            onClick={() => {
              setAutoTour(false);
              setTourIdx(-1);
            }}
            className="text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Center FPS crosshair */}
      {pointerLocked && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="h-2 w-2 rounded-full bg-amber-300/90 ring-4 ring-black/40" />
        </div>
      )}

      {/* Touch Controller for Phones & Tablets */}
      {showTouchController &&
        !selectedExhibit &&
        !submitOpen &&
        !teacherOpen &&
        !catalogOpen && (
          <TouchController onMove={handleTouchMove} onTurn={handleTouchTurn} />
        )}

      {/* Bottom HUD: Controls Hint + Zoom + Controller Toggle + Minimap */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between gap-3 p-3 sm:p-4">
        <div className="pointer-events-auto flex flex-col gap-2">
          {/* Desktop / Touch controls bar */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/75 px-3 py-2 text-[11px] text-slate-300 shadow-xl backdrop-blur-md">
            <span className="hidden lg:inline">
              <strong className="text-white">WASD / Mũi tên</strong> di chuyển •{" "}
              <strong className="text-white">Kéo chuột</strong> xoay nhìn •{" "}
              <strong className="text-white">Cuộn / + -</strong> thu phóng •{" "}
              <strong className="text-amber-300">Bấm khung tranh</strong> để chạy Web / xem Tranh
            </span>
            <span className="lg:hidden">Dùng cần điều khiển • Chạm tranh để mở</span>

            {/* Optical Zoom Controls */}
            <div className="flex items-center gap-1 border-l border-white/15 pl-2">
              <button
                onClick={() => galleryRef.current?.zoomOut()}
                className="rounded-lg bg-white/10 p-1.5 text-slate-200 transition hover:bg-white/20"
                title="Thu nhỏ tầm nhìn (- hoặc cuộn xuống)"
                aria-label="Thu nhỏ tầm nhìn"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => galleryRef.current?.resetZoom()}
                className="min-w-[44px] rounded-lg bg-white/5 px-1.5 py-1 text-center text-[11px] font-semibold text-amber-300 transition hover:bg-white/15"
                title="Đặt lại mức thu phóng 100% (phím 0)"
              >
                {zoomPercent}%
              </button>
              <button
                onClick={() => galleryRef.current?.zoomIn()}
                className="rounded-lg bg-white/10 p-1.5 text-slate-200 transition hover:bg-white/20"
                title="Phóng to tầm nhìn (+ hoặc cuộn lên)"
                aria-label="Phóng to tầm nhìn"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 border-l border-white/15 pl-2">
              <button
                onClick={() => {
                  const next = !showTouchController;
                  setTouchOverride(next);
                  setShowTouchController(next);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                  showTouchController
                    ? "bg-amber-400 text-slate-950"
                    : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
                title="Bật/tắt bộ điều khiển cảm ứng"
                aria-label="Bật hoặc tắt bộ điều khiển cảm ứng"
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Điều khiển</span>
              </button>
              <button
                onClick={() => galleryRef.current?.togglePointerLock()}
                className={`hidden items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition lg:inline-flex ${
                  pointerLocked
                    ? "bg-amber-400 text-slate-950"
                    : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
                title="Chế độ góc nhìn thứ nhất (ESC để thoát)"
              >
                <Crosshair className="h-3 w-3" />
                {pointerLocked ? "ESC để thoát" : "Góc nhìn FPS"}
              </button>
              <button
                onClick={() => galleryRef.current?.resetView()}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] text-slate-200 hover:bg-white/20"
                title="Về vị trí cửa vào"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Minimap */}
        <div className="pointer-events-auto hidden sm:block">
          <GalleryMinimap
            exhibits={exhibits}
            pose={pose}
            selectedId={selectedExhibit?.id ?? currentTourExhibit?.id}
            onSelectPlacement={(id) => {
              setAutoTour(false);
              galleryRef.current?.focusExhibit(id);
            }}
          />
        </div>
      </div>

      {/* 2D Catalog Drawer */}
      {catalogOpen && (
        <div className="fixed inset-y-0 left-0 z-40 flex w-full max-w-sm flex-col border-r border-white/15 bg-slate-950/95 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-white/10 p-4">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Danh mục tác phẩm ({exhibits.length})
              </h2>
              <p className="text-xs text-slate-400">
                Chọn 1 tác phẩm để bay tới vị trí trưng bày
              </p>
            </div>
            <button
              onClick={() => setCatalogOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 border-b border-white/10 p-3">
            {(
              [
                { id: "all", label: "Tất cả" },
                { id: "web-link", label: "Link Web" },
                { id: "html-file", label: "HTML" },
                { id: "zip-web", label: "ZIP" },
                { id: "digital-art", label: "Tranh số" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setCatalogFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  catalogFilter === f.id
                    ? "bg-amber-400 text-slate-950"
                    : "bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {filteredExhibits.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Chưa có tác phẩm nào trong mục này.
              </div>
            ) : (
              filteredExhibits.map((ex) => {
                const meta = EXHIBIT_TYPE_META[ex.type];
                return (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-white/10 bg-slate-900/80 p-3 transition hover:border-amber-400/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-rose-300">
                        <Heart className="h-3 w-3 fill-rose-400 text-rose-400" />
                        {ex.likes}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-white">
                      {ex.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {ex.studentName} • {ex.studentClass}
                    </p>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        onClick={() => {
                          galleryRef.current?.focusExhibit(ex.id);
                          setCatalogOpen(false);
                        }}
                        className="flex-1 rounded-lg border border-white/15 bg-white/5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                      >
                        Đi tới vị trí 3D
                      </button>
                      <button
                        onClick={() => {
                          galleryRef.current?.focusExhibit(ex.id);
                          setSelectedExhibit(ex);
                          setCatalogOpen(false);
                        }}
                        className="flex-1 rounded-lg bg-amber-400 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                      >
                        Mở xem ngay
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <SubmitExhibitModal
        open={submitOpen}
        roomCode={room.code}
        submissionsOpen={room.submissionsOpen}
        onClose={() => setSubmitOpen(false)}
        onSubmitted={handleSubmitted}
      />

      <ExhibitViewerModal
        exhibit={selectedExhibit}
        roomCode={room.code}
        onClose={() => setSelectedExhibit(null)}
        onLiked={handleLiked}
        onCommentAdded={handleCommentAdded}
      />

      <TeacherPanelModal
        open={teacherOpen}
        room={room}
        exhibits={exhibits}
        onClose={() => setTeacherOpen(false)}
        onRoomUpdated={(updated) => setRoom(updated)}
        onExhibitDeleted={handleExhibitDeleted}
      />
    </div>
  );
}
