import * as THREE from "three";
import { EXHIBIT_TYPE_META, Exhibit, RoomTheme } from "../types";

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.length > 0) {
    const last = lines[maxLines - 1];
    if (ctx.measureText(last).width > maxWidth - 20) {
      lines[maxLines - 1] = last.slice(0, Math.max(0, last.length - 3)) + "...";
    }
  }
  return lines;
}

function drawCanvasSignalRings(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radii: number[],
  nodes: { ringIdx: number; angleDeg: number }[],
  strokeStyle: string,
  nodeColor: string,
  lineWidth = 2.2,
  nodeRadius = 7
) {
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  for (const r of radii) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = nodeColor;
  for (const n of nodes) {
    const r = radii[n.ringIdx];
    const rad = (n.angleDeg * Math.PI) / 180;
    const x = cx + r * Math.cos(rad);
    const y = cy + r * Math.sin(rad);
    ctx.beginPath();
    ctx.arc(x, y, nodeRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFivePetalBlossom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  petalColor: string,
  centerColor: string
) {
  ctx.save();
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const px = cx + Math.cos(angle) * (radius * 0.55);
    const py = cy + Math.sin(angle) * (radius * 0.55);
    ctx.beginPath();
    ctx.arc(px, py, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(cx - dx, cy - dy);
    ctx.lineTo(cx + dx, cy + dy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMapleLeaf(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  rot: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.28, -size * 0.32);
  ctx.lineTo(size * 0.9, -size * 0.25);
  ctx.lineTo(size * 0.42, size * 0.22);
  ctx.lineTo(size * 0.58, size * 0.8);
  ctx.lineTo(0, size * 0.45);
  ctx.lineTo(-size * 0.58, size * 0.8);
  ctx.lineTo(-size * 0.42, size * 0.22);
  ctx.lineTo(-size * 0.9, -size * 0.25);
  ctx.lineTo(-size * 0.28, -size * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.55, "rgba(255, 255, 255, 0.85)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFloorTexture(theme: RoomTheme): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  if (theme === "manabie-signal") {
    ctx.fillStyle = "#f9f9f9";
    ctx.fillRect(0, 0, 512, 512);
    const tile = 128;
    for (let x = 0; x < 512; x += tile) {
      for (let y = 0; y < 512; y += tile) {
        const alt = ((x / tile + y / tile) % 2) === 0;
        ctx.fillStyle = alt ? "#f9f9f9" : "#f2f8ff";
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        ctx.strokeStyle = "rgba(194, 245, 255, 0.85)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }
    for (let i = 0; i < 160; i++) {
      const fx = (i * 89 + 17) % 512;
      const fy = (i * 157 + 43) % 512;
      ctx.fillStyle =
        i % 3 === 0 ? "rgba(8, 222, 170, 0.14)" : "rgba(34, 124, 255, 0.1)";
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === "manabie-spark") {
    ctx.fillStyle = "#fffee6";
    ctx.fillRect(0, 0, 512, 512);
    const plankW = 64;
    const plankH = 170;
    for (let x = 0; x < 512; x += plankW) {
      for (let y = 0; y < 512; y += plankH) {
        const offset = (x / plankW) % 2 === 0 ? 0 : 85;
        const n = ((x * 5 + y * 11) % 16) - 8;
        ctx.fillStyle = `rgb(${248 + Math.floor(n * 0.4)}, ${236 + Math.floor(n * 0.5)}, ${196 + n})`;
        ctx.fillRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
        ctx.strokeStyle = "rgba(115, 92, 0, 0.1)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
      }
    }
  } else if (theme === "manabie-groves") {
    ctx.fillStyle = "#eef9f4";
    ctx.fillRect(0, 0, 512, 512);
    const plankW = 64;
    const plankH = 128;
    for (let x = 0; x < 512; x += plankW) {
      for (let y = 0; y < 512; y += plankH) {
        const offset = (x / plankW) % 2 === 0 ? 0 : 64;
        const shade = ((x * 3 + y * 7) % 12) - 6;
        ctx.fillStyle = `rgb(${224 + shade}, ${238 + shade}, ${228 + shade})`;
        ctx.fillRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
        ctx.strokeStyle = "rgba(8, 222, 170, 0.16)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
      }
    }
  } else if (theme === "season-spring") {
    // Vietnamese rosewood planks with imperial gold decorative seams
    ctx.fillStyle = "#622c1d";
    ctx.fillRect(0, 0, 512, 512);
    const plankW = 64;
    const plankH = 128;
    for (let x = 0; x < 512; x += plankW) {
      for (let y = 0; y < 512; y += plankH) {
        const offset = (x / plankW) % 2 === 0 ? 0 : 64;
        const n = ((x * 5 + y * 9) % 18) - 9;
        ctx.fillStyle = `rgb(${98 + n}, ${44 + Math.floor(n * 0.5)}, ${30 + Math.floor(n * 0.4)})`;
        ctx.fillRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.14)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
      }
    }
  } else if (theme === "season-summer") {
    // Sun-bleached coastal boardwalk planks with subtle sea-foam accents
    ctx.fillStyle = "#f2dfb8";
    ctx.fillRect(0, 0, 512, 512);
    const plankW = 64;
    const plankH = 170;
    for (let x = 0; x < 512; x += plankW) {
      for (let y = 0; y < 512; y += plankH) {
        const offset = (x / plankW) % 2 === 0 ? 0 : 85;
        const n = ((x * 7 + y * 13) % 16) - 8;
        ctx.fillStyle = `rgb(${241 + Math.floor(n * 0.4)}, ${222 + Math.floor(n * 0.5)}, ${184 + n})`;
        ctx.fillRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
        ctx.strokeStyle = "rgba(14, 165, 233, 0.16)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
      }
    }
  } else if (theme === "season-autumn") {
    // Warm amber-walnut hardwood planks
    ctx.fillStyle = "#854f2b";
    ctx.fillRect(0, 0, 512, 512);
    const plankW = 64;
    const plankH = 170;
    for (let x = 0; x < 512; x += plankW) {
      for (let y = 0; y < 512; y += plankH) {
        const offset = (x / plankW) % 2 === 0 ? 0 : 85;
        const n = ((x * 9 + y * 11) % 20) - 10;
        ctx.fillStyle = `rgb(${135 + n}, ${80 + Math.floor(n * 0.7)}, ${43 + Math.floor(n * 0.5)})`;
        ctx.fillRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
        ctx.strokeStyle = "rgba(245, 158, 11, 0.15)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
      }
    }
  } else if (theme === "season-winter") {
    // Frosted pale ice-blue stone/wood tiles with snow speckles
    ctx.fillStyle = "#e2f0fa";
    ctx.fillRect(0, 0, 512, 512);
    const tile = 128;
    for (let x = 0; x < 512; x += tile) {
      for (let y = 0; y < 512; y += tile) {
        const alt = ((x / tile + y / tile) % 2) === 0;
        ctx.fillStyle = alt ? "#e6f3fc" : "#d6e9f8";
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }
    for (let i = 0; i < 120; i++) {
      const sx = (i * 97 + 23) % 512;
      const sy = (i * 149 + 11) % 512;
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === "cyberpunk") {
    ctx.fillStyle = "#080c18";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(34, 124, 255, 0.25)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(8, 222, 170, 0.18)";
    for (let x = 0; x < 512; x += 64) {
      for (let y = 0; y < 512; y += 64) {
        ctx.fillRect(x + 2, y + 2, 4, 4);
      }
    }
  } else if (theme === "classic") {
    ctx.fillStyle = "#482c1d";
    ctx.fillRect(0, 0, 512, 512);
    const plankW = 64;
    const plankH = 128;
    for (let x = 0; x < 512; x += plankW) {
      for (let y = 0; y < 512; y += plankH) {
        const offset = (x / plankW) % 2 === 0 ? 0 : plankH / 2;
        const shade = ((x + y) % 192) / 192;
        ctx.fillStyle = `rgb(${68 + shade * 18}, ${40 + shade * 12}, ${26 + shade * 10})`;
        ctx.fillRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
      }
    }
  } else {
    // Modern warm oak parquet
    ctx.fillStyle = "#b59268";
    ctx.fillRect(0, 0, 512, 512);
    const plankW = 64;
    const plankH = 170;
    for (let x = 0; x < 512; x += plankW) {
      for (let y = 0; y < 512; y += plankH) {
        const offset = (x / plankW) % 2 === 0 ? 0 : 85;
        const n = ((x * 7 + y * 13) % 24) - 12;
        ctx.fillStyle = `rgb(${178 + n}, ${142 + n}, ${98 + Math.floor(n * 0.7)})`;
        ctx.fillRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
        ctx.strokeStyle = "rgba(85, 58, 30, 0.14)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1, (y + offset) % 512, plankW - 2, plankH - 2);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWallTexture(theme: RoomTheme): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  if (theme === "manabie-signal") {
    ctx.fillStyle = "#defeff";
    ctx.fillRect(0, 0, 512, 396);
    ctx.fillStyle = "#fffee6";
    ctx.fillRect(0, 396, 512, 116);
    ctx.fillStyle = "rgba(34, 124, 255, 0.25)";
    ctx.fillRect(0, 395, 512, 2);

    drawCanvasSignalRings(
      ctx,
      540,
      40,
      [170, 270, 370, 470],
      [
        { ringIdx: 0, angleDeg: 145 },
        { ringIdx: 1, angleDeg: 120 },
        { ringIdx: 2, angleDeg: 158 },
        { ringIdx: 3, angleDeg: 136 },
      ],
      "rgba(34, 124, 255, 0.16)",
      "rgba(8, 222, 170, 0.65)",
      2,
      6
    );
  } else if (theme === "manabie-spark") {
    ctx.fillStyle = "#fffee6";
    ctx.fillRect(0, 0, 512, 392);
    ctx.fillStyle = "#fffac2";
    ctx.fillRect(0, 392, 512, 120);
    ctx.fillStyle = "rgba(34, 124, 255, 0.24)";
    ctx.fillRect(0, 391, 512, 3);

    drawCanvasSignalRings(
      ctx,
      -40,
      440,
      [170, 270, 370, 470],
      [
        { ringIdx: 0, angleDeg: -42 },
        { ringIdx: 1, angleDeg: -65 },
        { ringIdx: 2, angleDeg: -26 },
        { ringIdx: 3, angleDeg: -50 },
      ],
      "rgba(34, 124, 255, 0.15)",
      "#08deaa",
      2,
      6
    );
  } else if (theme === "manabie-groves") {
    ctx.fillStyle = "#e6fff8";
    ctx.fillRect(0, 0, 512, 392);
    ctx.fillStyle = "#c6f7e8";
    ctx.fillRect(0, 392, 512, 120);
    ctx.fillStyle = "#04422f";
    ctx.fillRect(0, 390, 512, 4);

    drawCanvasSignalRings(
      ctx,
      540,
      440,
      [170, 270, 370, 470],
      [
        { ringIdx: 0, angleDeg: 215 },
        { ringIdx: 1, angleDeg: 240 },
        { ringIdx: 2, angleDeg: 198 },
        { ringIdx: 3, angleDeg: 224 },
      ],
      "rgba(4, 66, 47, 0.15)",
      "#08deaa",
      2,
      6
    );
  } else if (theme === "season-spring") {
    // Festive Tết cream wall with hoa mai & hoa đào blossoms + crimson wainscoting
    ctx.fillStyle = "#fff7e8";
    ctx.fillRect(0, 0, 512, 392);
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(0, 392, 512, 120);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 389, 512, 5);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 26, 512, 4);

    // Subtle delicate branches & blossoms near top corners
    ctx.strokeStyle = "rgba(120, 53, 15, 0.25)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 80);
    ctx.quadraticCurveTo(95, 110, 165, 68);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(512, 95);
    ctx.quadraticCurveTo(420, 125, 355, 76);
    ctx.stroke();

    drawFivePetalBlossom(ctx, 72, 94, 15, "rgba(250, 204, 21, 0.65)", "#ea580c");
    drawFivePetalBlossom(ctx, 130, 84, 12, "rgba(250, 204, 21, 0.65)", "#ea580c");
    drawFivePetalBlossom(ctx, 435, 102, 15, "rgba(244, 114, 182, 0.65)", "#be185d");
    drawFivePetalBlossom(ctx, 378, 86, 12, "rgba(244, 114, 182, 0.65)", "#be185d");
  } else if (theme === "season-summer") {
    // Coastal whitewashed boards + turquoise sea-breeze lower dado
    ctx.fillStyle = "#f0f9ff";
    ctx.fillRect(0, 0, 512, 390);
    ctx.strokeStyle = "rgba(186, 230, 253, 0.65)";
    ctx.lineWidth = 2;
    for (let x = 0; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 390);
      ctx.stroke();
    }
    ctx.fillStyle = "#bae6fd";
    ctx.fillRect(0, 390, 512, 122);
    // Decorative wave crest
    ctx.fillStyle = "#5eead4";
    ctx.beginPath();
    ctx.moveTo(0, 392);
    for (let x = 0; x <= 512; x += 64) {
      ctx.quadraticCurveTo(x + 32, 378, x + 64, 392);
    }
    ctx.lineTo(512, 410);
    ctx.lineTo(0, 410);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 388, 512, 3);
  } else if (theme === "season-autumn") {
    // Warm parchment wall with maple leaves & burnt-sienna wainscoting
    ctx.fillStyle = "#fbf2e3";
    ctx.fillRect(0, 0, 512, 392);
    ctx.fillStyle = "#9a3412";
    ctx.fillRect(0, 392, 512, 120);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(0, 389, 512, 5);

    drawMapleLeaf(ctx, 85, 95, 16, -0.3, "rgba(234, 88, 12, 0.25)");
    drawMapleLeaf(ctx, 430, 110, 18, 0.4, "rgba(220, 38, 38, 0.22)");
    drawMapleLeaf(ctx, 255, 72, 13, 0.15, "rgba(245, 158, 11, 0.26)");
  } else if (theme === "season-winter") {
    // Crisp frosty ice-blue upper wall with snowflakes + deep pine green wainscoting
    ctx.fillStyle = "#e8f4fd";
    ctx.fillRect(0, 0, 512, 392);
    ctx.fillStyle = "#14532d";
    ctx.fillRect(0, 392, 512, 120);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(0, 386, 512, 4);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 390, 512, 3);

    drawSnowflake(ctx, 78, 92, 16, "rgba(255, 255, 255, 0.85)");
    drawSnowflake(ctx, 240, 68, 12, "rgba(56, 189, 248, 0.4)");
    drawSnowflake(ctx, 424, 108, 18, "rgba(255, 255, 255, 0.85)");
  } else if (theme === "cyberpunk") {
    ctx.fillStyle = "#101629";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(34, 124, 255, 0.12)";
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  } else if (theme === "classic") {
    ctx.fillStyle = "#18332d";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "#112420";
    ctx.fillRect(0, 390, 512, 122);
    ctx.fillStyle = "#9c7a32";
    ctx.fillRect(0, 386, 512, 5);
  } else {
    ctx.fillStyle = "#ebe8e1";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "rgba(0,0,0,0.018)";
    for (let i = 0; i < 600; i++) {
      const x = (i * 73) % 512;
      const y = (i * 137) % 512;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFloorSignalDecalTexture(
  theme: RoomTheme
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, 512, 512);

  const ringColor =
    theme === "manabie-groves"
      ? "rgba(4, 66, 47, 0.24)"
      : "rgba(34, 124, 255, 0.28)";
  const nodeColor = theme === "manabie-spark" ? "#227cff" : "#08deaa";

  drawCanvasSignalRings(
    ctx,
    256,
    256,
    [76, 128, 180, 232],
    [
      { ringIdx: 0, angleDeg: -35 },
      { ringIdx: 1, angleDeg: 140 },
      { ringIdx: 2, angleDeg: 35 },
      { ringIdx: 3, angleDeg: -145 },
    ],
    ringColor,
    nodeColor,
    3,
    8
  );

  ctx.fillStyle =
    theme === "manabie-groves"
      ? "rgba(8, 222, 170, 0.14)"
      : theme === "manabie-spark"
        ? "rgba(255, 229, 101, 0.25)"
        : "rgba(194, 245, 255, 0.35)";
  ctx.beginPath();
  ctx.arc(256, 256, 52, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMascotTagTexture(
  text: string,
  theme: RoomTheme
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 116, 28);
  ctx.fill();

  const borderColor =
    theme === "season-spring"
      ? "#dc2626"
      : theme === "season-summer"
        ? "#0ea5e9"
        : theme === "season-autumn"
          ? "#ea580c"
          : theme === "season-winter"
            ? "#0284c7"
            : theme === "manabie-groves"
              ? "#08deaa"
              : theme === "manabie-spark"
                ? "#ffe565"
                : "#227cff";
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 6;
  ctx.stroke();

  const dotColor =
    theme === "season-spring"
      ? "#facc15"
      : theme === "season-summer"
        ? "#14b8a6"
        : theme === "season-autumn"
          ? "#f59e0b"
          : theme === "season-winter"
            ? "#16a34a"
            : "#08deaa";
  ctx.fillStyle = dotColor;
  ctx.beginPath();
  ctx.arc(42, 64, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#08143a";
  ctx.font = "700 28px Cabin, sans-serif";
  ctx.textBaseline = "middle";
  const lines = wrapText(ctx, text, 410, 1);
  ctx.fillText(lines[0] ?? text, 68, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWebPreviewTexture(
  exhibit: Exhibit,
  theme: RoomTheme
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d")!;

  const isBrand =
    theme === "manabie-signal" ||
    theme === "manabie-spark" ||
    theme === "manabie-groves";
  const isSeason =
    theme === "season-spring" ||
    theme === "season-summer" ||
    theme === "season-autumn" ||
    theme === "season-winter";
  const isLightCard = isBrand || isSeason;

  const seed = hashString(exhibit.id + exhibit.title);
  const hue1 = seed % 360;
  const hue2 = (hue1 + 52) % 360;

  if (isLightCard) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 640);
    if (theme === "season-spring") {
      grad.addColorStop(0, "#fff8ec");
      grad.addColorStop(1, "#fef08a");
    } else if (theme === "season-summer") {
      grad.addColorStop(0, "#e0f2fe");
      grad.addColorStop(1, "#ccfbf1");
    } else if (theme === "season-autumn") {
      grad.addColorStop(0, "#fff7ed");
      grad.addColorStop(1, "#fed7aa");
    } else if (theme === "season-winter") {
      grad.addColorStop(0, "#f0f9ff");
      grad.addColorStop(1, "#dbeafe");
    } else if (theme === "manabie-spark") {
      grad.addColorStop(0, "#fffee6");
      grad.addColorStop(1, "#fffac2");
    } else if (theme === "manabie-groves") {
      grad.addColorStop(0, "#e6fff8");
      grad.addColorStop(1, "#c6f7e8");
    } else {
      grad.addColorStop(0, "#defeff");
      grad.addColorStop(1, "#c2f5ff");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 640);

    if (isBrand) {
      drawCanvasSignalRings(
        ctx,
        960,
        80,
        [180, 290, 400, 510],
        [
          { ringIdx: 0, angleDeg: 145 },
          { ringIdx: 1, angleDeg: 168 },
          { ringIdx: 2, angleDeg: 132 },
        ],
        "rgba(34, 124, 255, 0.2)",
        "#08deaa",
        2.5,
        8
      );
    } else if (theme === "season-spring") {
      drawFivePetalBlossom(ctx, 900, 160, 44, "rgba(250, 204, 21, 0.45)", "#dc2626");
      drawFivePetalBlossom(ctx, 810, 520, 32, "rgba(244, 114, 182, 0.35)", "#be185d");
    } else if (theme === "season-autumn") {
      drawMapleLeaf(ctx, 890, 180, 52, 0.25, "rgba(234, 88, 12, 0.2)");
      drawMapleLeaf(ctx, 820, 510, 36, -0.35, "rgba(220, 38, 38, 0.18)");
    } else if (theme === "season-winter") {
      drawSnowflake(ctx, 890, 180, 48, "rgba(14, 165, 233, 0.28)");
      drawSnowflake(ctx, 810, 510, 34, "rgba(255, 255, 255, 0.8)");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 1024, 68);
    ctx.fillStyle = "#e5e5e5";
    ctx.fillRect(0, 67, 1024, 2);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 1024, 640);
    grad.addColorStop(0, theme === "cyberpunk" ? "#08143a" : "#0f172a");
    grad.addColorStop(0.55, `hsla(${hue1}, 58%, 20%, 1)`);
    grad.addColorStop(1, `hsla(${hue2}, 62%, 14%, 1)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 640);

    const orb1 = ctx.createRadialGradient(840, 180, 10, 840, 180, 260);
    orb1.addColorStop(0, `hsla(${hue1}, 90%, 62%, 0.42)`);
    orb1.addColorStop(1, "transparent");
    ctx.fillStyle = orb1;
    ctx.fillRect(540, 0, 484, 480);

    ctx.fillStyle = "rgba(8, 20, 58, 0.9)";
    ctx.fillRect(0, 0, 1024, 68);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(0, 67, 1024, 2);
  }

  const dotColors = ["#227cff", "#08deaa", "#ffe565"];
  dotColors.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(36 + idx * 24, 34, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  const urlText =
    exhibit.type === "web-link"
      ? exhibit.externalUrl ?? "https://student-project.web"
      : `manabie-gallery://sites/${exhibit.id}/${exhibit.entryFile ?? "index.html"}`;
  ctx.fillStyle = isLightCard ? "#f9f9f9" : "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.roundRect(128, 16, 760, 36, 18);
  ctx.fill();
  ctx.fillStyle = isLightCard ? "#0a2777" : "#c2f5ff";
  ctx.font = "500 18px sans-serif";
  ctx.fillText(
    urlText.length > 62 ? urlText.slice(0, 59) + "..." : urlText,
    148,
    40
  );

  const meta = EXHIBIT_TYPE_META[exhibit.type];
  ctx.fillStyle = meta.color;
  ctx.beginPath();
  ctx.roundRect(64, 128, 210, 42, 21);
  ctx.fill();
  ctx.fillStyle =
    exhibit.type === "digital-art" || exhibit.type === "html-file"
      ? "#08143a"
      : "#ffffff";
  ctx.font = "700 19px sans-serif";
  ctx.fillText(meta.shortLabel, 86, 155);

  ctx.fillStyle = isLightCard ? "#08143a" : "#f8fafc";
  ctx.font = "700 46px Cabin, sans-serif";
  const lines = wrapText(ctx, exhibit.title, 896, 2);
  lines.forEach((line, idx) => {
    ctx.fillText(line, 64, 240 + idx * 58);
  });

  ctx.fillStyle = isLightCard ? "#0a2777" : "#e2e8f0";
  ctx.font = "600 26px sans-serif";
  ctx.fillText(
    `Tác giả: ${exhibit.studentName} (${exhibit.studentClass})`,
    64,
    385
  );

  if (exhibit.description) {
    ctx.fillStyle = isLightCard ? "#334155" : "rgba(226, 232, 240, 0.78)";
    ctx.font = "400 22px sans-serif";
    const descLines = wrapText(ctx, exhibit.description, 880, 2);
    descLines.forEach((line, idx) => {
      ctx.fillText(line, 64, 438 + idx * 32);
    });
  }

  const ctaFill =
    theme === "season-spring"
      ? "#dc2626"
      : theme === "season-summer"
        ? "#0284c7"
        : theme === "season-autumn"
          ? "#ea580c"
          : theme === "season-winter"
            ? "#0369a1"
            : isBrand
              ? "#227cff"
              : "rgba(255, 255, 255, 0.14)";
  ctx.fillStyle = ctaFill;
  ctx.strokeStyle = isLightCard ? "#08143a" : meta.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(64, 536, 430, 58, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 23px sans-serif";
  ctx.fillText("▶  Bấm để chạy & trải nghiệm Web", 92, 573);

  if (exhibit.siteFileCount && exhibit.siteFileCount > 1) {
    ctx.fillStyle = isLightCard ? "#0a2777" : "rgba(255,255,255,0.75)";
    ctx.font = "600 20px sans-serif";
    ctx.fillText(`Gói gồm ${exhibit.siteFileCount} tệp`, 520, 572);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlaqueTexture(
  exhibit: Exhibit,
  theme: RoomTheme
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 180;
  const ctx = canvas.getContext("2d")!;

  const isLightPlaque =
    theme === "modern" ||
    theme === "manabie-signal" ||
    theme === "manabie-spark" ||
    theme === "manabie-groves" ||
    theme === "season-spring" ||
    theme === "season-summer" ||
    theme === "season-autumn" ||
    theme === "season-winter";

  ctx.fillStyle = isLightPlaque ? "#ffffff" : "#08143a";
  ctx.fillRect(0, 0, 512, 180);

  ctx.strokeStyle =
    theme === "season-spring"
      ? "#dc2626"
      : theme === "season-summer"
        ? "#0ea5e9"
        : theme === "season-autumn"
          ? "#ea580c"
          : theme === "season-winter"
            ? "#0284c7"
            : theme === "manabie-signal"
              ? "#227cff"
              : theme === "manabie-spark"
                ? "#ffe565"
                : theme === "manabie-groves"
                  ? "#08deaa"
                  : theme === "cyberpunk"
                    ? "#227cff"
                    : theme === "classic"
                      ? "#ffe565"
                      : "#c6c6c6";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 174);

  const meta = EXHIBIT_TYPE_META[exhibit.type];
  ctx.fillStyle = meta.color;
  ctx.fillRect(22, 22, 10, 136);

  ctx.fillStyle = isLightPlaque ? "#08143a" : "#f9f9f9";
  ctx.font = "700 28px Cabin, sans-serif";
  const titleLines = wrapText(ctx, exhibit.title, 440, 1);
  ctx.fillText(titleLines[0] ?? exhibit.title, 48, 56);

  ctx.fillStyle = isLightPlaque ? "#0a2777" : "#c2f5ff";
  ctx.font = "500 22px sans-serif";
  ctx.fillText(
    `${exhibit.studentName} • ${exhibit.studentClass}`,
    48,
    102
  );

  ctx.fillStyle = isLightPlaque ? "#78787a" : "#94a3b8";
  ctx.font = "600 18px sans-serif";
  ctx.fillText(`${meta.label.toUpperCase()}  •  ♥ ${exhibit.likes}`, 48, 144);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBannerTexture(
  title: string,
  teacherName: string,
  roomCode: string,
  theme: RoomTheme
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const isBrand =
    theme === "manabie-signal" ||
    theme === "manabie-spark" ||
    theme === "manabie-groves";

  if (isBrand) {
    ctx.fillStyle =
      theme === "manabie-spark"
        ? "#fffac2"
        : theme === "manabie-groves"
          ? "#e6fff8"
          : "#defeff";
    ctx.fillRect(0, 0, 1024, 256);

    ctx.fillStyle =
      theme === "manabie-spark"
        ? "#fffee6"
        : theme === "manabie-groves"
          ? "#c6f7e8"
          : "#fffee6";
    ctx.fillRect(680, 0, 344, 256);

    drawCanvasSignalRings(
      ctx,
      1000,
      128,
      [140, 220, 300, 380],
      [
        { ringIdx: 0, angleDeg: 155 },
        { ringIdx: 1, angleDeg: 192 },
        { ringIdx: 2, angleDeg: 168 },
      ],
      "rgba(34, 124, 255, 0.25)",
      "#08deaa",
      2.5,
      7
    );

    ctx.strokeStyle =
      theme === "manabie-groves"
        ? "#08deaa"
        : theme === "manabie-spark"
          ? "#ffe565"
          : "#227cff";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 1016, 248);

    ctx.textAlign = "left";
    ctx.fillStyle = "#227cff";
    ctx.font = "700 22px Cabin, sans-serif";
    ctx.fillText(
      `MANABIE VIRTUAL GALLERY 3D  •  MÃ PHÒNG: ${roomCode}`,
      48,
      62
    );

    ctx.fillStyle = "#08143a";
    ctx.font = "700 44px Cabin, sans-serif";
    const lines = wrapText(ctx, title, 640, 1);
    ctx.fillText(lines[0] ?? title, 48, 134);

    ctx.fillStyle = "#0a2777";
    ctx.font = "600 25px sans-serif";
    ctx.fillText(`Chủ trì: ${teacherName}`, 48, 198);

    ctx.fillStyle = "#08deaa";
    ctx.beginPath();
    ctx.arc(955, 48, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === "season-spring") {
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 1008, 240);
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 984, 216);

    drawFivePetalBlossom(ctx, 84, 84, 24, "#facc15", "#dc2626");
    drawFivePetalBlossom(ctx, 940, 172, 24, "#f472b6", "#facc15");

    ctx.textAlign = "center";
    ctx.fillStyle = "#fde047";
    ctx.font = "700 22px Cabin, sans-serif";
    ctx.fillText(`XUÂN TẾT NGUYÊN ĐÁN  •  MÃ PHÒNG: ${roomCode}`, 512, 66);

    ctx.fillStyle = "#fff8ec";
    ctx.font = "700 46px Cabin, sans-serif";
    const lines = wrapText(ctx, title, 820, 1);
    ctx.fillText(lines[0] ?? title, 512, 136);

    ctx.fillStyle = "#fef08a";
    ctx.font = "600 25px sans-serif";
    ctx.fillText(`Chủ trì: ${teacherName}`, 512, 198);
  } else if (theme === "season-summer") {
    const g = ctx.createLinearGradient(0, 0, 1024, 256);
    g.addColorStop(0, "#0284c7");
    g.addColorStop(1, "#0d9488");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 1008, 240);

    ctx.fillStyle = "rgba(253, 224, 71, 0.28)";
    ctx.beginPath();
    ctx.arc(935, 76, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#fde047";
    ctx.font = "700 22px Cabin, sans-serif";
    ctx.fillText(`MÙA HÈ & BÃI BIỂN  •  MÃ PHÒNG: ${roomCode}`, 512, 66);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 46px Cabin, sans-serif";
    const lines = wrapText(ctx, title, 840, 1);
    ctx.fillText(lines[0] ?? title, 512, 136);

    ctx.fillStyle = "#e0f2fe";
    ctx.font = "600 25px sans-serif";
    ctx.fillText(`Chủ trì: ${teacherName}`, 512, 198);
  } else if (theme === "season-autumn") {
    const g = ctx.createLinearGradient(0, 0, 1024, 256);
    g.addColorStop(0, "#7c2d12");
    g.addColorStop(1, "#b45309");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 1008, 240);

    drawMapleLeaf(ctx, 88, 128, 34, -0.25, "rgba(251, 191, 36, 0.35)");
    drawMapleLeaf(ctx, 936, 128, 34, 0.3, "rgba(251, 191, 36, 0.35)");

    ctx.textAlign = "center";
    ctx.fillStyle = "#fcd34d";
    ctx.font = "700 22px Cabin, sans-serif";
    ctx.fillText(`TRIỂN LÃM MÙA THU  •  MÃ PHÒNG: ${roomCode}`, 512, 66);

    ctx.fillStyle = "#fffbeb";
    ctx.font = "700 46px Cabin, sans-serif";
    const lines = wrapText(ctx, title, 820, 1);
    ctx.fillText(lines[0] ?? title, 512, 136);

    ctx.fillStyle = "#fed7aa";
    ctx.font = "600 25px sans-serif";
    ctx.fillText(`Chủ trì: ${teacherName}`, 512, 198);
  } else if (theme === "season-winter") {
    const g = ctx.createLinearGradient(0, 0, 1024, 256);
    g.addColorStop(0, "#0f2942");
    g.addColorStop(1, "#14532d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = "#bae6fd";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 1008, 240);

    drawSnowflake(ctx, 86, 84, 26, "rgba(255, 255, 255, 0.7)");
    drawSnowflake(ctx, 938, 172, 28, "rgba(186, 230, 253, 0.8)");

    ctx.textAlign = "center";
    ctx.fillStyle = "#fde047";
    ctx.font = "700 22px Cabin, sans-serif";
    ctx.fillText(`GIÁNG SINH & MÙA ĐÔNG  •  MÃ PHÒNG: ${roomCode}`, 512, 66);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 46px Cabin, sans-serif";
    const lines = wrapText(ctx, title, 820, 1);
    ctx.fillText(lines[0] ?? title, 512, 136);

    ctx.fillStyle = "#bae6fd";
    ctx.font = "600 25px sans-serif";
    ctx.fillText(`Chủ trì: ${teacherName}`, 512, 198);
  } else {
    ctx.fillStyle =
      theme === "cyberpunk"
        ? "#08143a"
        : theme === "classic"
          ? "#06231f"
          : "#08143a";
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle =
      theme === "cyberpunk"
        ? "#227cff"
        : theme === "classic"
          ? "#ffe565"
          : "#08deaa";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 1008, 240);

    ctx.textAlign = "center";
    ctx.fillStyle =
      theme === "cyberpunk"
        ? "#c2f5ff"
        : theme === "classic"
          ? "#ffe565"
          : "#08deaa";
    ctx.font = "700 22px Cabin, sans-serif";
    ctx.fillText(`PHÒNG TRƯNG BÀY ẢO 3D  •  MÃ PHÒNG: ${roomCode}`, 512, 64);

    ctx.fillStyle = "#f9f9f9";
    ctx.font = "700 46px Cabin, sans-serif";
    const lines = wrapText(ctx, title, 920, 1);
    ctx.fillText(lines[0] ?? title, 512, 136);

    ctx.fillStyle = "#c2f5ff";
    ctx.font = "500 26px sans-serif";
    ctx.fillText(`Chủ trì: ${teacherName}`, 512, 198);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLeaderboardTexture(
  exhibits: Exhibit[],
  theme: RoomTheme
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d")!;

  const isLightTheme =
    theme === "manabie-signal" ||
    theme === "manabie-spark" ||
    theme === "manabie-groves" ||
    theme === "season-summer" ||
    theme === "season-autumn" ||
    theme === "season-winter" ||
    theme === "modern";

  // Palette per theme
  const bg =
    theme === "season-spring"
      ? "#7f1d1d"
      : theme === "season-summer"
        ? "#f0f9ff"
        : theme === "season-autumn"
          ? "#fff7ed"
          : theme === "season-winter"
            ? "#f0f9ff"
            : theme === "manabie-spark"
              ? "#fffee6"
              : theme === "manabie-groves"
                ? "#e6fff8"
                : theme === "manabie-signal"
                  ? "#ffffff"
                  : theme === "modern"
                    ? "#f8fafc"
                    : theme === "classic"
                      ? "#06231f"
                      : "#08143a";

  const border =
    theme === "season-spring"
      ? "#facc15"
      : theme === "season-summer"
        ? "#0ea5e9"
        : theme === "season-autumn"
          ? "#ea580c"
          : theme === "season-winter"
            ? "#0284c7"
            : theme === "manabie-groves"
              ? "#08deaa"
              : theme === "manabie-spark"
                ? "#ffe565"
                : theme === "classic"
                  ? "#ffe565"
                  : "#227cff";

  const headerBg =
    theme === "season-spring"
      ? "#991b1b"
      : theme === "season-summer"
        ? "#0284c7"
        : theme === "season-autumn"
          ? "#9a3412"
          : theme === "season-winter"
            ? "#0f2942"
            : isLightTheme
              ? "#0a2777"
              : "#0f2454";

  const rowBg = isLightTheme ? "#ffffff" : "rgba(255, 255, 255, 0.08)";
  const rowBorder = isLightTheme ? "#e2e8f0" : "rgba(255, 255, 255, 0.14)";
  const primaryText = isLightTheme ? "#08143a" : "#ffffff";
  const subText = isLightTheme ? "#64748b" : "#cbd5e1";
  const barTrack = isLightTheme ? "#e2e8f0" : "rgba(255, 255, 255, 0.14)";
  const barFill =
    theme === "season-spring"
      ? "#facc15"
      : theme === "season-summer"
        ? "#0ea5e9"
        : theme === "season-autumn"
          ? "#ea580c"
          : theme === "season-winter"
            ? "#38bdf8"
            : "#08deaa";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 640);

  // Outer border
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 1014, 630);

  // Header Bar
  ctx.fillStyle = headerBg;
  ctx.fillRect(10, 10, 1004, 88);

  ctx.fillStyle = "#ffe565";
  ctx.font = "700 30px Cabin, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("🏆  BẢNG XẾP HẠNG LƯỢT THÍCH", 38, 55);

  const totalLikes = exhibits.reduce((sum, e) => sum + (e.likes ?? 0), 0);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(780, 31, 206, 46, 23);
  ctx.fill();
  ctx.fillStyle = "#e11d48";
  ctx.font = "700 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`♥ ${totalLikes} lượt thích`, 883, 55);

  const ranked = [...exhibits]
    .sort((a, b) => {
      if ((b.likes ?? 0) !== (a.likes ?? 0)) return (b.likes ?? 0) - (a.likes ?? 0);
      if ((b.commentsCount ?? 0) !== (a.commentsCount ?? 0)) {
        return (b.commentsCount ?? 0) - (a.commentsCount ?? 0);
      }
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    })
    .slice(0, 5);

  if (ranked.length === 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = primaryText;
    ctx.font = "700 30px Cabin, sans-serif";
    ctx.fillText("Chưa có tác phẩm nào trong phòng", 512, 300);
    ctx.fillStyle = subText;
    ctx.font = "500 22px sans-serif";
    ctx.fillText("Hãy nộp bài và bình chọn yêu thích để lên bảng vàng!", 512, 355);
  } else {
    const maxLikes = Math.max(1, ranked[0]?.likes ?? 0);
    const startY = 122;
    const rowH = 84;
    const gap = 12;

    ranked.forEach((ex, idx) => {
      const y = startY + idx * (rowH + gap);

      ctx.fillStyle = rowBg;
      ctx.beginPath();
      ctx.roundRect(32, y, 960, rowH, 16);
      ctx.fill();
      ctx.strokeStyle = rowBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Rank Medal Badge
      const medalBg =
        idx === 0
          ? "#facc15"
          : idx === 1
            ? "#cbd5e1"
            : idx === 2
              ? "#fb923c"
              : "#227cff";
      const medalFg = idx <= 2 ? "#08143a" : "#ffffff";
      ctx.fillStyle = medalBg;
      ctx.beginPath();
      ctx.arc(76, y + rowH / 2, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = medalFg;
      ctx.font = "700 22px Cabin, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${idx + 1}`, 76, y + rowH / 2 + 1);

      // Title + Student
      ctx.textAlign = "left";
      ctx.fillStyle = primaryText;
      ctx.font = "700 24px Cabin, sans-serif";
      const titleLines = wrapText(ctx, ex.title, 480, 1);
      ctx.fillText(titleLines[0] ?? ex.title, 118, y + 30);

      ctx.fillStyle = subText;
      ctx.font = "500 18px sans-serif";
      const sub = `${ex.studentName} • ${ex.studentClass}`;
      const subLines = wrapText(ctx, sub, 420, 1);
      ctx.fillText(subLines[0] ?? sub, 118, y + 60);

      // Progress Bar
      const barX = 605;
      const barY = y + 36;
      const barW = 210;
      const barH = 12;
      ctx.fillStyle = barTrack;
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 6);
      ctx.fill();

      const ratio = (ex.likes ?? 0) / maxLikes;
      const fillW = Math.max(ex.likes > 0 ? 14 : 0, Math.round(barW * ratio));
      if (fillW > 0) {
        ctx.fillStyle = idx === 0 ? "#facc15" : barFill;
        ctx.beginPath();
        ctx.roundRect(barX, barY, fillW, barH, 6);
        ctx.fill();
      }

      // Like count pill
      ctx.fillStyle = isLightTheme ? "#ffe4e6" : "rgba(244, 63, 94, 0.22)";
      ctx.beginPath();
      ctx.roundRect(838, y + 21, 130, 42, 21);
      ctx.fill();
      ctx.fillStyle = isLightTheme ? "#be123c" : "#fda4af";
      ctx.font = "700 22px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`♥ ${ex.likes ?? 0}`, 903, y + 43);
    });
  }

  // Footer CTA hint
  ctx.textAlign = "center";
  ctx.fillStyle = subText;
  ctx.font = "600 17px sans-serif";
  ctx.fillText("Bấm vào bảng để mở Xếp hạng đầy đủ & bay tới tác phẩm", 512, 614);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
