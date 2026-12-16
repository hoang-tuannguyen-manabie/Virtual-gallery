"use client";

import { useMemo } from "react";
import {
  EXHIBIT_TYPE_META,
  Exhibit,
  RoomTheme,
  getRoomThemeMeta,
} from "@/lib/types";
import { computeHallLayout } from "@/lib/three/layout";
import { VisitorPose } from "@/lib/three/GalleryEngine";

interface GalleryMinimapProps {
  exhibits: Exhibit[];
  theme: RoomTheme;
  pose: VisitorPose;
  selectedId?: string | null;
  onSelectPlacement: (exhibitId: string) => void;
}

export function GalleryMinimap({
  exhibits,
  theme,
  pose,
  selectedId,
  onSelectPlacement,
}: GalleryMinimapProps) {
  const layout = useMemo(() => computeHallLayout(exhibits), [exhibits]);
  const themeMeta = getRoomThemeMeta(theme);

  const mapW = 148;
  const mapH = Math.min(
    200,
    Math.max(136, Math.round(mapW * (layout.length / layout.width)))
  );
  const scaleX = (mapW - 20) / layout.width;
  const scaleZ = (mapH - 20) / layout.length;

  const toMapX = (wx: number) => mapW / 2 + wx * scaleX;
  const toMapY = (wz: number) => mapH / 2 + wz * scaleZ;

  const vx = toMapX(pose.x);
  const vy = toMapY(pose.z);
  const angleDeg = (-pose.yaw * 180) / Math.PI;

  return (
    <div className="rounded-2xl border border-[#227CFF]/30 bg-[#08143A]/85 p-2.5 shadow-2xl backdrop-blur-md">
      <div className="mb-1.5 flex items-center justify-between px-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#C2F5FF]">
          Bản đồ phòng
        </span>
        <span className="text-[10px] text-[#08DEAA]">{exhibits.length} mục</span>
      </div>
      <svg
        width={mapW}
        height={mapH}
        viewBox={`0 0 ${mapW} ${mapH}`}
        className="rounded-xl border border-[#227CFF]/25 bg-[#0A2777]/45"
      >
        {/* Room floor outline */}
        <rect
          x={10}
          y={10}
          width={mapW - 20}
          height={mapH - 20}
          rx={4}
          fill="#08143A"
          stroke="#227CFF"
          strokeOpacity={0.5}
          strokeWidth={1.5}
        />

        {/* Benches */}
        {layout.benches.map((b, i) => (
          <rect
            key={i}
            x={toMapX(b.x) - 4}
            y={toMapY(b.z) - 8}
            width={8}
            height={16}
            rx={2}
            fill="#0A2777"
            stroke="#227CFF"
            strokeOpacity={0.45}
            strokeWidth={0.8}
          />
        ))}

        {/* Mascot Mana markers (Growth Pulse) when theme has mascots */}
        {themeMeta.hasMascots &&
          layout.mascots.map((m) => (
            <g key={m.id}>
              <title>{`Mana: ${m.greeting}`}</title>
              <circle
                cx={toMapX(m.x)}
                cy={toMapY(m.z)}
                r={3.2}
                fill="#08DEAA"
                stroke="#08143A"
                strokeWidth={1}
              />
            </g>
          ))}

        {/* Exhibit markers */}
        {layout.placements.map((p) => {
          const cx = toMapX(p.x);
          const cy = toMapY(p.z);
          const color = EXHIBIT_TYPE_META[p.exhibit.type].color;
          const active = selectedId === p.exhibit.id;
          return (
            <g
              key={p.exhibit.id}
              onClick={() => onSelectPlacement(p.exhibit.id)}
              className="cursor-pointer"
            >
              <title>{`${p.exhibit.title} (${p.exhibit.studentName})`}</title>
              <circle
                cx={cx}
                cy={cy}
                r={active ? 6 : 4.2}
                fill={color}
                stroke={active ? "#ffffff" : "#08143A"}
                strokeWidth={active ? 1.8 : 1}
              />
            </g>
          );
        })}

        {/* Visitor arrow & view cone */}
        <g transform={`translate(${vx}, ${vy}) rotate(${angleDeg})`}>
          <path
            d="M0,0 L-10,-20 A22,22 0 0,1 10,-20 Z"
            fill="rgba(255, 229, 101, 0.28)"
          />
          <circle r={4.5} fill="#FFE565" stroke="#227CFF" strokeWidth={1.5} />
          <path d="M0,-7 L3,-2 L-3,-2 Z" fill="#ffffff" />
        </g>
      </svg>
    </div>
  );
}
