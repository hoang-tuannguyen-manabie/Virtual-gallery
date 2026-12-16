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

export function createFloorTexture(theme: RoomTheme): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  if (theme === "cyberpunk") {
    ctx.fillStyle = "#080c18";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.22)";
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
    ctx.fillStyle = "rgba(168, 85, 247, 0.14)";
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

  if (theme === "cyberpunk") {
    ctx.fillStyle = "#101629";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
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
    // Subtle wainscoting band at bottom
    ctx.fillStyle = "#112420";
    ctx.fillRect(0, 390, 512, 122);
    ctx.fillStyle = "#9c7a32";
    ctx.fillRect(0, 386, 512, 5);
  } else {
    ctx.fillStyle = "#ebe8e1";
    ctx.fillRect(0, 0, 512, 512);
    // Very subtle plaster texture dots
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

export function createWebPreviewTexture(
  exhibit: Exhibit,
  theme: RoomTheme
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d")!;

  const seed = hashString(exhibit.id + exhibit.title);
  const hue1 = seed % 360;
  const hue2 = (hue1 + 52) % 360;

  // Browser card gradient background
  const grad = ctx.createLinearGradient(0, 0, 1024, 640);
  grad.addColorStop(0, theme === "cyberpunk" ? "#090d1e" : "#0f172a");
  grad.addColorStop(0.55, `hsla(${hue1}, 58%, 20%, 1)`);
  grad.addColorStop(1, `hsla(${hue2}, 62%, 14%, 1)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 640);

  // Decorative glowing orbs
  const orb1 = ctx.createRadialGradient(840, 180, 10, 840, 180, 260);
  orb1.addColorStop(0, `hsla(${hue1}, 90%, 62%, 0.42)`);
  orb1.addColorStop(1, "transparent");
  ctx.fillStyle = orb1;
  ctx.fillRect(540, 0, 484, 480);

  const orb2 = ctx.createRadialGradient(200, 520, 10, 200, 520, 240);
  orb2.addColorStop(0, `hsla(${hue2}, 85%, 56%, 0.35)`);
  orb2.addColorStop(1, "transparent");
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 260, 480, 380);

  // Stylized Browser Top Chrome
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fillRect(0, 0, 1024, 68);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(0, 67, 1024, 2);

  // Traffic dots
  const dotColors = ["#fb7185", "#fbbf24", "#34d399"];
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
      : `virtual-gallery://sites/${exhibit.id}/${exhibit.entryFile ?? "index.html"}`;
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.roundRect(128, 16, 760, 36, 18);
  ctx.fill();
  ctx.fillStyle = "#cbd5e1";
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
  ctx.roundRect(64, 128, 200, 42, 21);
  ctx.fill();
  ctx.fillStyle = "#090d16";
  ctx.font = "700 20px sans-serif";
  ctx.fillText(meta.shortLabel, 86, 156);

  // Title
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 46px sans-serif";
  const lines = wrapText(ctx, exhibit.title, 896, 2);
  lines.forEach((line, idx) => {
    ctx.fillText(line, 64, 240 + idx * 58);
  });

  // Author & details
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "500 26px sans-serif";
  ctx.fillText(
    `Tác giả: ${exhibit.studentName} (${exhibit.studentClass})`,
    64,
    385
  );

  if (exhibit.description) {
    ctx.fillStyle = "rgba(226, 232, 240, 0.78)";
    ctx.font = "400 22px sans-serif";
    const descLines = wrapText(ctx, exhibit.description, 880, 2);
    descLines.forEach((line, idx) => {
      ctx.fillText(line, 64, 438 + idx * 32);
    });
  }

  // Interactive CTA button visual
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.strokeStyle = meta.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(64, 536, 420, 58, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 23px sans-serif";
  ctx.fillText("▶  Bấm để chạy & trải nghiệm Web", 92, 573);

  if (exhibit.siteFileCount && exhibit.siteFileCount > 1) {
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "500 20px sans-serif";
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

  ctx.fillStyle = theme === "modern" ? "#fafaf9" : "#111827";
  ctx.fillRect(0, 0, 512, 180);

  ctx.strokeStyle =
    theme === "cyberpunk"
      ? "#22d3ee"
      : theme === "classic"
        ? "#c9a23f"
        : "#cbd5e1";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 174);

  const meta = EXHIBIT_TYPE_META[exhibit.type];
  ctx.fillStyle = meta.color;
  ctx.fillRect(22, 22, 10, 136);

  ctx.fillStyle = theme === "modern" ? "#0f172a" : "#f8fafc";
  ctx.font = "700 28px sans-serif";
  const titleLines = wrapText(ctx, exhibit.title, 440, 1);
  ctx.fillText(titleLines[0] ?? exhibit.title, 48, 56);

  ctx.fillStyle = theme === "modern" ? "#475569" : "#cbd5e1";
  ctx.font = "500 22px sans-serif";
  ctx.fillText(
    `${exhibit.studentName} • ${exhibit.studentClass}`,
    48,
    102
  );

  ctx.fillStyle = theme === "modern" ? "#64748b" : "#94a3b8";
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

  ctx.fillStyle =
    theme === "cyberpunk"
      ? "#070b19"
      : theme === "classic"
        ? "#10241f"
        : "#1e293b";
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle =
    theme === "cyberpunk"
      ? "#22d3ee"
      : theme === "classic"
        ? "#d4af37"
        : "#f59e0b";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 1008, 240);

  ctx.textAlign = "center";
  ctx.fillStyle =
    theme === "cyberpunk"
      ? "#22d3ee"
      : theme === "classic"
        ? "#facc15"
        : "#fbbf24";
  ctx.font = "700 22px sans-serif";
  ctx.fillText(`PHÒNG TRƯNG BÀY ẢO 3D  •  MÃ PHÒNG: ${roomCode}`, 512, 64);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 46px sans-serif";
  const lines = wrapText(ctx, title, 920, 1);
  ctx.fillText(lines[0] ?? title, 512, 136);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "500 26px sans-serif";
  ctx.fillText(`Chủ trì: ${teacherName}`, 512, 198);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
