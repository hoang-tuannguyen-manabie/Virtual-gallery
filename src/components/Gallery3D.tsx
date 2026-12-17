"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { EXHIBIT_TYPE_META, Exhibit, RoomTheme } from "@/lib/types";
import {
  GalleryEngine,
  HoverExhibitInfo,
  VisitorPose,
} from "@/lib/three/GalleryEngine";

export interface Gallery3DHandle {
  focusExhibit: (exhibitId: string) => void;
  resetView: () => void;
  togglePointerLock: () => void;
  setVirtualMove: (forward: number, strafe: number) => void;
  setVirtualTurn: (turn: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  setZoomPercent: (percent: number) => void;
}

interface Gallery3DProps {
  roomCode: string;
  roomTitle: string;
  teacherName: string;
  theme: RoomTheme;
  exhibits: Exhibit[];
  onSelectExhibit: (exhibit: Exhibit) => void;
  onOpenLeaderboard?: () => void;
  onPoseChange?: (pose: VisitorPose) => void;
  onPointerLockChange?: (locked: boolean) => void;
  onZoomChange?: (zoomPercent: number) => void;
}

export const Gallery3D = forwardRef<Gallery3DHandle, Gallery3DProps>(
  function Gallery3D(
    {
      roomCode,
      roomTitle,
      teacherName,
      theme,
      exhibits,
      onSelectExhibit,
      onOpenLeaderboard,
      onPoseChange,
      onPointerLockChange,
      onZoomChange,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const engineRef = useRef<GalleryEngine | null>(null);
    const [hoverInfo, setHoverInfo] = useState<HoverExhibitInfo | null>(null);

    const callbacksRef = useRef({
      onSelectExhibit,
      onOpenLeaderboard,
      onPoseChange,
      onPointerLockChange,
      onZoomChange,
    });
    callbacksRef.current = {
      onSelectExhibit,
      onOpenLeaderboard,
      onPoseChange,
      onPointerLockChange,
      onZoomChange,
    };

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const engine = new GalleryEngine(
        el,
        {
          roomCode,
          roomTitle,
          teacherName,
          theme,
          exhibits,
        },
        {
          onSelectExhibit: (ex) => callbacksRef.current.onSelectExhibit(ex),
          onOpenLeaderboard: () => callbacksRef.current.onOpenLeaderboard?.(),
          onHoverExhibit: (info) => setHoverInfo(info),
          onPoseChange: (pose) => callbacksRef.current.onPoseChange?.(pose),
          onPointerLockChange: (locked) =>
            callbacksRef.current.onPointerLockChange?.(locked),
          onZoomChange: (pct) => callbacksRef.current.onZoomChange?.(pct),
        }
      );

      engineRef.current = engine;

      return () => {
        engine.dispose();
        engineRef.current = null;
      };
      // Re-mount only when roomCode changes
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [roomCode]);

    useEffect(() => {
      engineRef.current?.setTheme(theme);
    }, [theme]);

    useEffect(() => {
      engineRef.current?.setRoomMeta(roomTitle, teacherName);
    }, [roomTitle, teacherName]);

    useEffect(() => {
      engineRef.current?.setExhibits(exhibits);
    }, [exhibits]);

    useImperativeHandle(ref, () => ({
      focusExhibit: (id) => engineRef.current?.focusExhibit(id),
      resetView: () => engineRef.current?.resetView(),
      togglePointerLock: () => engineRef.current?.togglePointerLock(),
      setVirtualMove: (f, s) => engineRef.current?.setVirtualMove(f, s),
      setVirtualTurn: (t) => engineRef.current?.setVirtualTurn(t),
      zoomIn: () => engineRef.current?.zoomIn(),
      zoomOut: () => engineRef.current?.zoomOut(),
      resetZoom: () => engineRef.current?.resetZoom(),
      setZoomPercent: (pct) => engineRef.current?.setZoomPercent(pct),
    }));

    return (
      <div className="relative w-full h-full overflow-hidden select-none">
        <div ref={containerRef} className="w-full h-full" />

        {hoverInfo && (
          <div
            className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-full pb-3 transition-opacity duration-75"
            style={{
              left: Math.min(Math.max(hoverInfo.screenX, 130), window.innerWidth - 130),
              top: Math.max(hoverInfo.screenY - 8, 70),
            }}
          >
            <div className="rounded-xl border border-[#227CFF]/35 bg-[#08143A]/92 px-3.5 py-2 shadow-2xl backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    EXHIBIT_TYPE_META[hoverInfo.exhibit.type].badgeClass
                  }`}
                >
                  {EXHIBIT_TYPE_META[hoverInfo.exhibit.type].shortLabel}
                </span>
                <span className="text-xs text-[#C2F5FF]">
                  {hoverInfo.exhibit.studentName}
                </span>
              </div>
              <p className="mt-1 max-w-[240px] truncate font-display text-sm font-bold text-white">
                {hoverInfo.exhibit.title}
              </p>
              <p className="text-[11px] font-medium text-[#08DEAA]">
                Bấm để mở & trải nghiệm
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
