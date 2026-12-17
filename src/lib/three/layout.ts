import { Exhibit } from "../types";

export interface ExhibitPlacement {
  exhibit: Exhibit;
  index: number;
  wall: "left" | "right" | "back";
  x: number;
  y: number;
  z: number;
  rotY: number;
  viewX: number;
  viewZ: number;
  viewYaw: number;
}

export interface MascotPlacement {
  id: string;
  x: number;
  z: number;
  spriteIndex: number;
  greeting: string;
}

export interface HallDimensions {
  width: number;
  length: number;
  height: number;
  placements: ExhibitPlacement[];
  benches: { x: number; z: number }[];
  mascots: MascotPlacement[];
  corners: { x: number; z: number }[];
}

export function computeHallLayout(exhibits: Exhibit[]): HallDimensions {
  const width = 14;
  const height = 5.4;
  const count = exhibits.length;

  // Back wall holds up to 2 centerpiece works if >= 4 works, otherwise side walls
  const backCount = count >= 4 ? Math.min(2, count) : 0;
  const sideCount = count - backCount;
  const perSide = Math.ceil(sideCount / 2);

  const spacing = 4.3;
  const minLength = 20;
  const neededSideSpan = Math.max(0, perSide) * spacing + 6;
  const length = Math.max(minLength, neededSideSpan);

  const halfW = width / 2;
  const halfL = length / 2;
  const wallOffset = 0.11;
  const artCenterY = 2.15;
  const viewDist = 2.95;

  const placements: ExhibitPlacement[] = [];

  // Place side wall works evenly from front-ish to back-ish
  const sideZStart = -halfL + 4.2;
  let sideIdx = 0;

  for (let i = 0; i < count; i++) {
    const exhibit = exhibits[i];

    // Put the last `backCount` exhibits flanking the center Leaderboard on the back wall
    if (i >= count - backCount) {
      const backIdx = i - (count - backCount);
      const bx = backCount === 1 ? -3.45 : backIdx === 0 ? -3.45 : 3.45;
      const bz = -halfL + wallOffset;
      placements.push({
        exhibit,
        index: i,
        wall: "back",
        x: bx,
        y: artCenterY,
        z: bz,
        rotY: 0,
        viewX: bx,
        viewZ: bz + viewDist,
        viewYaw: 0,
      });
      continue;
    }

    const isLeft = sideIdx % 2 === 0;
    const row = Math.floor(sideIdx / 2);
    const z = sideZStart + row * spacing;
    sideIdx++;

    if (isLeft) {
      const x = -halfW + wallOffset;
      placements.push({
        exhibit,
        index: i,
        wall: "left",
        x,
        y: artCenterY,
        z,
        rotY: Math.PI / 2,
        viewX: x + viewDist,
        viewZ: z,
        viewYaw: Math.PI / 2,
      });
    } else {
      const x = halfW - wallOffset;
      placements.push({
        exhibit,
        index: i,
        wall: "right",
        x,
        y: artCenterY,
        z,
        rotY: -Math.PI / 2,
        viewX: x - viewDist,
        viewZ: z,
        viewYaw: -Math.PI / 2,
      });
    }
  }

  // Place central benches every ~9 meters
  const benches: { x: number; z: number }[] = [];
  for (let bz = -halfL + 6.5; bz <= halfL - 6.5; bz += 9) {
    benches.push({ x: 0, z: bz });
  }

  // Place Mana Mascot kiosks clear of corner trees and exhibits
  const mascots: MascotPlacement[] = [
    {
      id: "mana-entrance-left",
      x: -2.6,
      z: halfL - 3.6,
      spriteIndex: 0,
      greeting: "Chào mừng đến Manabie!",
    },
    {
      id: "mana-entrance-right",
      x: 2.6,
      z: halfL - 3.6,
      spriteIndex: 1,
      greeting: "Bấm vào tranh để xem!",
    },
    {
      id: "mana-back-left",
      x: -4.35,
      z: -halfL + 2.45,
      spriteIndex: 2,
      greeting: "Cùng khám phá 3D!",
    },
    {
      id: "mana-back-right",
      x: 4.35,
      z: -halfL + 2.45,
      spriteIndex: 3,
      greeting: "Tác phẩm thật tuyệt!",
    },
  ];

  if (length >= 26) {
    mascots.push({
      id: "mana-mid-hall",
      x: -2.4,
      z: 0,
      spriteIndex: 4,
      greeting: "Tiếp tục tham quan nhé!",
    });
  }

  // 4 architectural corners for seasonal trees / holiday props
  const corners = [
    { x: -5.85, z: -halfL + 1.25 },
    { x: 5.85, z: -halfL + 1.25 },
    { x: -5.85, z: halfL - 1.35 },
    { x: 5.85, z: halfL - 1.35 },
  ];

  return {
    width,
    length,
    height,
    placements,
    benches,
    mascots,
    corners,
  };
}
