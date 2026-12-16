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

export function createFloorTexture(theme: RoomTheme): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  if (theme === "manabie-signal") {
    // Blank Page #F9F9F9 clean museum tiles with Open Sky #C2F5FF seams & Growth Pulse flecks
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
    // Subtle terrazzo flecks in Beacon Blue & Growth Pulse
    for (let i = 0; i < 160; i++) {
      const fx = (i * 89 + 17) % 512;
      const fy = (i * 157 + 43) % 512;
      ctx.fillStyle = i % 3 === 0 ? "rgba(8, 222, 170, 0.14)" : "rgba(34, 124, 255, 0.1)";
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === "manabie-spark") {
    // Soft Horizon #FFFEE6 & pale honey birch planks with Morning Glow warmth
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
    // Pale ash wood with delicate Fresh Leaf #C6F7E8 accent lines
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
    // First Light #DEFEFF upper wall, subtle Soft Horizon bottom band, crisp Beacon Blue rings + Growth Pulse nodes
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
    // Soft Horizon #FFFEE6 upper wall with Morning Glow #FFFAC2 dado band + Beacon Blue rule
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
    // New Dawn #E6FFF8 gallery wall with Fresh Leaf #C6F7E8 dado & Learning Groves #04422F molding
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
  const nodeColor =
    theme === "manabie-spark" ? "#227cff" : "#08deaa";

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

  // Inner emblem badge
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
    theme === "manabie-groves"
      ? "#08deaa"
      : theme === "manabie-spark"
        ? "#ffe565"
        : "#227cff";
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Growth Pulse indicator dot
  ctx.fillStyle = "#08deaa";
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

  const seed = hashString(exhibit.id + exhibit.title);
  const hue1 = seed % 360;
  const hue2 = (hue1 + 52) % 360;

  if (isBrand) {
    // Bright Manabie System Layout card
    const grad = ctx.createLinearGradient(0, 0, 1024, 640);
    if (theme === "manabie-spark") {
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

    // Light Chrome Bar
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

  // Traffic dots
  const dotColors = ["#227cff", "#08deaa", "#ffe565"];
  dotColors.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(36 + idx * 24, 34, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // URL bar
  const urlText =
    exhibit.type === "web-link"
      ? exhibit.externalUrl ?? "https://student-project.web"
      : `manabie-gallery://sites/${exhibit.id}/${exhibit.entryFile ?? "index.html"}`;
  ctx.fillStyle = isBrand ? "#f9f9f9" : "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.roundRect(128, 16, 760, 36, 18);
  ctx.fill();
  ctx.fillStyle = isBrand ? "#0a2777" : "#c2f5ff";
  ctx.font = "500 18px sans-serif";
  ctx.fillText(
    urlText.length > 62 ? urlText.slice(0, 59) + "..." : urlText,
    148,
    40
  );

  // Category Pill
  const meta = EXHIBIT_TYPE_META[exhibit.type];
  ctx.fillStyle = meta.color;
  ctx.beginPath();
  ctx.roundRect(64, 128, 210, 42, 21);
  ctx.fill();
  ctx.fillStyle = exhibit.type === "digital-art" || exhibit.type === "html-file" ? "#08143a" : "#ffffff";
  ctx.font = "700 19px sans-serif";
  ctx.fillText(meta.shortLabel, 86, 155);

  // Title
  ctx.fillStyle = isBrand ? "#08143a" : "#f8fafc";
  ctx.font = "700 46px Cabin, sans-serif";
  const lines = wrapText(ctx, exhibit.title, 896, 2);
  lines.forEach((line, idx) => {
    ctx.fillText(line, 64, 240 + idx * 58);
  });

  // Author & details
  ctx.fillStyle = isBrand ? "#0a2777" : "#e2e8f0";
  ctx.font = "600 26px sans-serif";
  ctx.fillText(
    `Tác giả: ${exhibit.studentName} (${exhibit.studentClass})`,
    64,
    385
  );

  if (exhibit.description) {
    ctx.fillStyle = isBrand ? "#334155" : "rgba(226, 232, 240, 0.78)";
    ctx.font = "400 22px sans-serif";
    const descLines = wrapText(ctx, exhibit.description, 880, 2);
    descLines.forEach((line, idx) => {
      ctx.fillText(line, 64, 438 + idx * 32);
    });
  }

  // Interactive CTA button visual
  ctx.fillStyle = isBrand ? "#227cff" : "rgba(255, 255, 255, 0.14)";
  ctx.strokeStyle = isBrand ? "#0a2777" : meta.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(64, 536, 430, 58, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 23px sans-serif";
  ctx.fillText("▶  Bấm để chạy & trải nghiệm Web", 92, 573);

  if (exhibit.siteFileCount && exhibit.siteFileCount > 1) {
    ctx.fillStyle = isBrand ? "#0a2777" : "rgba(255,255,255,0.75)";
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
    theme === "manabie-groves";

  ctx.fillStyle = isLightPlaque ? "#ffffff" : "#08143a";
  ctx.fillRect(0, 0, 512, 180);

  ctx.strokeStyle =
    theme === "manabie-signal"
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
    // Official Manabie System Layout: Open Sky / Soft Horizon / New Dawn split + Signal Rings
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

    // Growth Pulse accent dot next to room label
    ctx.fillStyle = "#08deaa";
    ctx.beginPath();
    ctx.arc(955, 48, 12, 0, Math.PI * 2);
    ctx.fill();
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
