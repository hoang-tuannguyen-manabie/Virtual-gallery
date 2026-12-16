"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, RotateCw } from "lucide-react";

interface TouchControllerProps {
  onMove: (forward: number, strafe: number) => void;
  onTurn: (turn: number) => void;
}

export function TouchController({ onMove, onTurn }: TouchControllerProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [activeTurn, setActiveTurn] = useState<-1 | 0 | 1>(0);

  const maxRadius = 40;

  useEffect(() => {
    return () => {
      onMove(0, 0);
      onTurn(0);
    };
  }, [onMove, onTurn]);

  function updateJoystick(clientX: number, clientY: number) {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnob({ x: dx, y: dy });

    const nx = dx / maxRadius;
    const ny = dy / maxRadius;
    const deadzone = 0.12;
    const forward = Math.abs(ny) < deadzone ? 0 : -ny;
    const strafe = Math.abs(nx) < deadzone ? 0 : nx;
    onMove(forward, strafe);
  }

  function resetJoystick() {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }

  function handleTurnStart(dir: -1 | 1, e: React.PointerEvent<HTMLButtonElement>) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setActiveTurn(dir);
    onTurn(dir);
  }

  function handleTurnEnd(e: React.PointerEvent<HTMLButtonElement>) {
    e.stopPropagation();
    setActiveTurn(0);
    onTurn(0);
  }

  return (
    <>
      {/* Left: Analog Virtual Joystick */}
      <div className="pointer-events-auto fixed bottom-20 left-4 z-30 flex flex-col items-center gap-1.5 select-none sm:bottom-24 sm:left-6">
        <div
          ref={padRef}
          onPointerDown={(e) => {
            e.stopPropagation();
            pointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            resetJoystick();
          }}
          onPointerCancel={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            resetJoystick();
          }}
          onLostPointerCapture={() => resetJoystick()}
          className="relative flex h-32 w-32 touch-none items-center justify-center rounded-full border border-white/25 bg-slate-950/65 shadow-2xl backdrop-blur-md sm:h-36 sm:w-36"
          aria-label="Cần điều khiển di chuyển"
        >
          {/* Inner guide ring */}
          <div className="pointer-events-none h-20 w-20 rounded-full border border-dashed border-white/15" />

          {/* Cardinal markers */}
          <span className="pointer-events-none absolute top-2 text-[10px] font-bold text-slate-400">
            ▲
          </span>
          <span className="pointer-events-none absolute bottom-2 text-[10px] font-bold text-slate-400">
            ▼
          </span>
          <span className="pointer-events-none absolute left-2.5 text-[10px] font-bold text-slate-400">
            ◄
          </span>
          <span className="pointer-events-none absolute right-2.5 text-[10px] font-bold text-slate-400">
            ►
          </span>

          {/* Movable thumb knob */}
          <div
            style={{
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
            className="pointer-events-none absolute flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-200/80 bg-gradient-to-br from-amber-300 to-amber-500 shadow-lg shadow-amber-500/30 transition-transform duration-75"
          >
            <div className="h-4 w-4 rounded-full bg-white/60" />
          </div>
        </div>
        <span className="rounded-full bg-slate-950/70 px-2.5 py-0.5 text-[10px] font-semibold text-slate-200 backdrop-blur-sm">
          Di chuyển
        </span>
      </div>

      {/* Right: Smooth Turn Left / Turn Right buttons */}
      <div className="pointer-events-auto fixed bottom-20 right-4 z-30 flex flex-col items-center gap-1.5 select-none sm:bottom-52 sm:right-5">
        <div className="flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/65 p-1.5 shadow-2xl backdrop-blur-md">
          <button
            type="button"
            onPointerDown={(e) => handleTurnStart(1, e)}
            onPointerUp={handleTurnEnd}
            onPointerCancel={handleTurnEnd}
            onLostPointerCapture={handleTurnEnd}
            aria-label="Xoay sang trái"
            className={`flex h-12 w-12 touch-none items-center justify-center rounded-full border transition ${
              activeTurn === 1
                ? "border-amber-300 bg-amber-400 text-slate-950"
                : "border-white/15 bg-white/10 text-white active:bg-amber-400 active:text-slate-950"
            }`}
          >
            <RotateCcw className="h-5 w-5" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => handleTurnStart(-1, e)}
            onPointerUp={handleTurnEnd}
            onPointerCancel={handleTurnEnd}
            onLostPointerCapture={handleTurnEnd}
            aria-label="Xoay sang phải"
            className={`flex h-12 w-12 touch-none items-center justify-center rounded-full border transition ${
              activeTurn === -1
                ? "border-amber-300 bg-amber-400 text-slate-950"
                : "border-white/15 bg-white/10 text-white active:bg-amber-400 active:text-slate-950"
            }`}
          >
            <RotateCw className="h-5 w-5" />
          </button>
        </div>
        <span className="rounded-full bg-slate-950/70 px-2.5 py-0.5 text-[10px] font-semibold text-slate-200 backdrop-blur-sm">
          Xoay góc nhìn
        </span>
      </div>
    </>
  );
}
