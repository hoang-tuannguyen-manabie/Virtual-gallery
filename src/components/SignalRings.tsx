"use client";

import React from "react";

export type SignalRingsVariant =
  | "corner-tr"
  | "corner-bl"
  | "bottom-arc"
  | "right-arc";

interface SignalRingsProps {
  variant?: SignalRingsVariant;
  className?: string;
  strokeColor?: string;
  strokeOpacity?: number;
  nodeColor?: string;
}

interface RingSpec {
  cx: number;
  cy: number;
  radii: number[];
  nodes: { ringIdx: number; angleDeg: number }[];
}

const RING_SPECS: Record<SignalRingsVariant, RingSpec> = {
  "corner-tr": {
    cx: 560,
    cy: -40,
    radii: [160, 260, 360, 460, 560],
    nodes: [
      { ringIdx: 0, angleDeg: 142 },
      { ringIdx: 1, angleDeg: 118 },
      { ringIdx: 2, angleDeg: 156 },
      { ringIdx: 3, angleDeg: 132 },
      { ringIdx: 4, angleDeg: 164 },
    ],
  },
  "corner-bl": {
    cx: 40,
    cy: 440,
    radii: [150, 250, 350, 450, 550],
    nodes: [
      { ringIdx: 0, angleDeg: -38 },
      { ringIdx: 1, angleDeg: -65 },
      { ringIdx: 2, angleDeg: -24 },
      { ringIdx: 3, angleDeg: -50 },
    ],
  },
  "bottom-arc": {
    cx: 300,
    cy: 480,
    radii: [180, 270, 360, 450],
    nodes: [
      { ringIdx: 0, angleDeg: -115 },
      { ringIdx: 1, angleDeg: -62 },
      { ringIdx: 2, angleDeg: -134 },
      { ringIdx: 3, angleDeg: -82 },
    ],
  },
  "right-arc": {
    cx: 650,
    cy: 200,
    radii: [170, 270, 370, 470, 570],
    nodes: [
      { ringIdx: 0, angleDeg: 162 },
      { ringIdx: 1, angleDeg: 205 },
      { ringIdx: 2, angleDeg: 148 },
      { ringIdx: 3, angleDeg: 185 },
      { ringIdx: 4, angleDeg: 218 },
    ],
  },
};

/**
 * Official Manabie Brand Graphic Device ("Manabie as the Learning Signal", Pages 22-23):
 * Concentric signal rings extending naturally beyond the frame with Growth Pulse nodes
 * aligned strictly on the ring paths.
 */
export function SignalRings({
  variant = "corner-tr",
  className = "",
  strokeColor = "#227CFF",
  strokeOpacity = 0.28,
  nodeColor = "#08DEAA",
}: SignalRingsProps) {
  const spec = RING_SPECS[variant];

  return (
    <svg
      viewBox="0 0 600 400"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {spec.radii.map((r, idx) => (
        <circle
          key={`ring-${idx}`}
          cx={spec.cx}
          cy={spec.cy}
          r={r}
          stroke={strokeColor}
          strokeOpacity={strokeOpacity}
          strokeWidth={1.6}
        />
      ))}

      {spec.nodes.map((node, idx) => {
        const r = spec.radii[node.ringIdx];
        const rad = (node.angleDeg * Math.PI) / 180;
        const nx = +(spec.cx + r * Math.cos(rad)).toFixed(2);
        const ny = +(spec.cy + r * Math.sin(rad)).toFixed(2);
        return (
          <circle
            key={`node-${idx}`}
            cx={nx}
            cy={ny}
            r={6.5}
            fill={nodeColor}
            className="animate-vg-pulse-node"
            style={{ animationDelay: `${idx * 0.55}s` }}
          />
        );
      })}
    </svg>
  );
}
