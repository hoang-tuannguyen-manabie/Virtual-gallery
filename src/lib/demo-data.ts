import { Exhibit, GalleryRoomRecord } from "./types";
import { createSalt, hashPin } from "./crypto";

export const DEMO_ROOM_CODE = "DEMO01";

const DEMO_SALT = "demo-static-salt-2026";
const DEMO_PIN_HASH = hashPin("1234", DEMO_SALT);

export function getDemoRoomRecord(): GalleryRoomRecord {
  return {
    code: DEMO_ROOM_CODE,
    title: "Triển lãm Mẫu — Web & Digital Art Studio",
    teacherName: "Cô Minh Anh",
    description:
      "Phòng trưng bày mẫu giới thiệu các tác phẩm Web HTML5, dự án ZIP tương tác, liên kết web 3D và tranh vẽ kỹ thuật số của học sinh. Mã PIN giáo viên trải nghiệm: 1234.",
    theme: "manabie-signal",
    submissionsOpen: true,
    createdAt: "2026-12-01T08:00:00.000Z",
    isDemo: true,
    pinSalt: DEMO_SALT,
    pinHash: DEMO_PIN_HASH,
  };
}

export function getDemoExhibits(): Exhibit[] {
  return [
    {
      id: "demo-solar",
      roomCode: DEMO_ROOM_CODE,
      title: "Mô phỏng Hệ Mặt Trời Tương Tác",
      studentName: "Nguyễn Gia Bảo",
      studentClass: "10A1",
      description:
        "Trang web HTML5 Canvas tự viết mô phỏng quỹ đạo các hành tinh quanh Mặt Trời. Học sinh có thể chỉnh tốc độ thời gian và bấm vào từng hành tinh để xem thông số.",
      type: "html-file",
      entryFile: "index.html",
      siteFileCount: 1,
      siteFiles: ["index.html"],
      createdAt: "2026-12-02T09:15:00.000Z",
      likes: 24,
      commentsCount: 2,
    },
    {
      id: "demo-pixel",
      roomCode: DEMO_ROOM_CODE,
      title: "Studio Vẽ Pixel Art Mini (ZIP)",
      studentName: "Trần Thảo Vy",
      studentClass: "9B2",
      description:
        "Dự án web gồm 3 tệp (index.html, style.css, app.js) đóng gói từ file ZIP cho phép người xem vẽ tranh Pixel Art trực tiếp ngay trong triển lãm 3D.",
      type: "zip-web",
      entryFile: "index.html",
      siteFileCount: 3,
      siteFiles: ["index.html", "style.css", "app.js"],
      createdAt: "2026-12-03T10:30:00.000Z",
      likes: 31,
      commentsCount: 1,
    },
    {
      id: "demo-three",
      roomCode: DEMO_ROOM_CODE,
      title: "Three.js Khối Lập Phương Động (Web Link)",
      studentName: "Lê Minh Khôi",
      studentClass: "11Tin",
      description:
        "Liên kết tới bản demo Three.js trực tuyến minh họa cách nhúng sản phẩm web đã deploy bên ngoài vào khung triển lãm 3D.",
      type: "web-link",
      externalUrl: "https://threejs.org/examples/webgl_geometry_cube.html",
      createdAt: "2026-12-04T14:00:00.000Z",
      likes: 18,
      commentsCount: 1,
    },
    {
      id: "demo-art-neon",
      roomCode: DEMO_ROOM_CODE,
      title: "Sài Gòn Cyberpunk 2099",
      studentName: "Phạm Khánh Linh",
      studentClass: "10D3",
      description:
        "Tác phẩm đồ họa vector ánh sáng neon lấy cảm hứng từ thành phố tương lai và lưới không gian synthwave.",
      type: "digital-art",
      imageUrl: "/demo/neon-city.svg",
      createdAt: "2026-12-05T11:20:00.000Z",
      likes: 42,
      commentsCount: 2,
    },
    {
      id: "demo-art-forest",
      roomCode: DEMO_ROOM_CODE,
      title: "Khu Rừng Đom Đóm Đêm Trăng",
      studentName: "Vũ Hoàng Nam",
      studentClass: "8A4",
      description:
        "Tranh phong cảnh kỹ thuật số sử dụng gam màu lục bảo dịu mắt và hiệu ứng ánh sáng đom đóm phát quang.",
      type: "digital-art",
      imageUrl: "/demo/luminous-forest.svg",
      createdAt: "2026-12-06T16:45:00.000Z",
      likes: 29,
      commentsCount: 1,
    },
    {
      id: "demo-art-cosmic",
      roomCode: DEMO_ROOM_CODE,
      title: "Hành Trình Vũ Trụ",
      studentName: "Đặng Ngọc Hân",
      studentClass: "11A2",
      description:
        "Minh họa hành tinh và vành đai sao băng giữa tinh vân rực rỡ sắc cam và tím thiên hà.",
      type: "digital-art",
      imageUrl: "/demo/cosmic-voyage.svg",
      createdAt: "2026-12-07T08:50:00.000Z",
      likes: 37,
      commentsCount: 1,
    },
  ];
}

const SOLAR_HTML = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Mô phỏng Hệ Mặt Trời</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #050814; color: #f8fafc; font-family: system-ui, sans-serif; overflow: hidden; }
    canvas { display: block; width: 100vw; height: 100vh; }
    .hud {
      position: fixed; top: 14px; left: 14px; right: 14px;
      display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;
      pointer-events: none;
    }
    .card {
      background: rgba(15, 23, 42, 0.78); backdrop-filter: blur(8px);
      border: 1px solid rgba(255,255,255,0.12); border-radius: 12px;
      padding: 10px 14px; pointer-events: auto; font-size: 13px;
    }
    input[type="range"] { accent-color: #fbbf24; vertical-align: middle; }
  </style>
</head>
<body>
  <canvas id="c"></canvas>
  <div class="hud">
    <div class="card"><strong>Hệ Mặt Trời HTML5</strong> — Bấm vào hành tinh để xem tên</div>
    <div class="card">
      Tốc độ: <input id="speed" type="range" min="0.2" max="4" step="0.1" value="1.2" />
      <span id="info" style="margin-left:10px;color:#fcd34d">Đang quan sát toàn cảnh</span>
    </div>
  </div>
  <script>
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    const speedEl = document.getElementById('speed');
    const infoEl = document.getElementById('info');
    let w, h, t = 0, selected = null;
    const stars = Array.from({length: 180}, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4 }));
    const planets = [
      { name: 'Sao Thủy', dist: 65, r: 5, speed: 2.2, color: '#94a3b8' },
      { name: 'Sao Kim', dist: 95, r: 8, speed: 1.5, color: '#fbbf24' },
      { name: 'Trái Đất', dist: 135, r: 9.5, speed: 1.0, color: '#38bdf8' },
      { name: 'Sao Hỏa', dist: 175, r: 7, speed: 0.75, color: '#f87171' },
      { name: 'Sao Mộc', dist: 230, r: 17, speed: 0.45, color: '#fdba74' },
      { name: 'Sao Thổ', dist: 288, r: 14, speed: 0.32, color: '#fde68a', ring: true }
    ];
    function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
    window.addEventListener('resize', resize); resize();
    canvas.addEventListener('click', (e) => {
      const cx = w / 2, cy = h / 2;
      const scale = Math.min(w, h) / 680;
      for (const p of planets) {
        const a = t * p.speed;
        const px = cx + Math.cos(a) * p.dist * scale;
        const py = cy + Math.sin(a) * p.dist * scale;
        if (Math.hypot(e.clientX - px, e.clientY - py) <= p.r * scale + 14) {
          selected = p.name;
          infoEl.textContent = 'Đang chọn: ' + p.name + ' (Quỹ đạo ' + p.dist + 'px)';
          return;
        }
      }
      selected = null;
      infoEl.textContent = 'Đang quan sát toàn cảnh';
    });
    function draw() {
      t += 0.012 * parseFloat(speedEl.value);
      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      for (const s of stars) { ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill(); }
      const cx = w / 2, cy = h / 2;
      const scale = Math.min(w, h) / 680;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52 * scale);
      g.addColorStop(0, '#fff7ed'); g.addColorStop(0.4, '#f59e0b'); g.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 52 * scale, 0, Math.PI * 2); ctx.fill();
      for (const p of planets) {
        const d = p.dist * scale;
        ctx.strokeStyle = 'rgba(148,163,184,0.2)';
        ctx.beginPath(); ctx.arc(cx, cy, d, 0, Math.PI * 2); ctx.stroke();
        const a = t * p.speed;
        const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
        if (p.ring) {
          ctx.strokeStyle = 'rgba(253,230,138,0.6)'; ctx.lineWidth = 3 * scale;
          ctx.beginPath(); ctx.ellipse(px, py, p.r * 1.9 * scale, p.r * 0.7 * scale, 0.35, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 1;
        }
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(px, py, p.r * scale, 0, Math.PI * 2); ctx.fill();
        if (selected === p.name) {
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(px, py, (p.r + 5) * scale, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 1;
        }
      }
      requestAnimationFrame(draw);
    }
    draw();
  </script>
</body>
</html>`;

const PIXEL_HTML = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Pixel Art Studio</title>
  <link rel="stylesheet" href="./style.css" />
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Pixel Art Mini Studio</h1>
      <p>Kéo chuột lên bảng lưới để vẽ tác phẩm của bạn</p>
    </header>
    <div class="toolbar" id="palette"></div>
    <div class="grid" id="grid"></div>
    <div class="actions">
      <button id="clearBtn">Xóa bảng</button>
      <button id="sampleBtn">Mẫu trái tim</button>
    </div>
  </div>
  <script src="./app.js"></script>
</body>
</html>`;

const PIXEL_CSS = `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  min-height: 100vh; display: grid; place-items: center; padding: 16px;
  background: radial-gradient(circle at top, #1e1b4b, #090d16);
  color: #f8fafc; font-family: system-ui, sans-serif;
}
.wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; }
header { text-align: center; }
h1 { font-size: 20px; color: #c4b5fd; }
p { font-size: 13px; color: #94a3b8; margin-top: 4px; }
.toolbar { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
.swatch {
  width: 28px; height: 28px; border-radius: 8px; border: 2px solid transparent; cursor: pointer;
}
.swatch.active { border-color: #ffffff; transform: scale(1.12); }
.grid {
  display: grid; grid-template-columns: repeat(16, 20px); gap: 2px;
  background: #1e293b; padding: 10px; border-radius: 14px; border: 1px solid rgba(255,255,255,0.1);
  user-select: none; touch-action: none;
}
.cell { width: 20px; height: 20px; background: #0f172a; border-radius: 3px; cursor: crosshair; }
.actions { display: flex; gap: 10px; }
button {
  background: #4f46e5; color: #fff; border: none; border-radius: 8px; padding: 8px 14px;
  font-weight: 600; cursor: pointer;
}
button:hover { background: #6366f1; }`;

const PIXEL_JS = `const colors = ['#f43f5e','#fb923c','#facc15','#34d399','#38bdf8','#a78bfa','#f8fafc','#0f172a'];
let active = colors[0];
let drawing = false;
const palette = document.getElementById('palette');
const grid = document.getElementById('grid');

colors.forEach((c, idx) => {
  const btn = document.createElement('button');
  btn.className = 'swatch' + (idx === 0 ? ' active' : '');
  btn.style.background = c;
  btn.onclick = () => {
    active = c;
    document.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
  };
  palette.appendChild(btn);
});

const cells = [];
for (let i = 0; i < 256; i++) {
  const cell = document.createElement('div');
  cell.className = 'cell';
  cell.onpointerdown = () => { drawing = true; cell.style.background = active; };
  cell.onpointerenter = () => { if (drawing) cell.style.background = active; };
  grid.appendChild(cell);
  cells.push(cell);
}
window.addEventListener('pointerup', () => { drawing = false; });

document.getElementById('clearBtn').onclick = () => {
  cells.forEach(c => c.style.background = '#0f172a');
};

function drawHeart() {
  cells.forEach(c => c.style.background = '#0f172a');
  const pts = [
    [4,3],[5,3],[10,3],[11,3],
    [3,4],[4,4],[5,4],[6,4],[9,4],[10,4],[11,4],[12,4],
    [2,5],[3,5],[4,5],[5,5],[6,5],[7,5],[8,5],[9,5],[10,5],[11,5],[12,5],[13,5],
    [2,6],[3,6],[4,6],[5,6],[6,6],[7,6],[8,6],[9,6],[10,6],[11,6],[12,6],[13,6],
    [3,7],[4,7],[5,7],[6,7],[7,7],[8,7],[9,7],[10,7],[11,7],[12,7],
    [4,8],[5,8],[6,8],[7,8],[8,8],[9,8],[10,8],[11,8],
    [5,9],[6,9],[7,9],[8,9],[9,9],[10,9],
    [6,10],[7,10],[8,10],[9,10],
    [7,11],[8,11]
  ];
  pts.forEach(([x,y]) => { cells[y * 16 + x].style.background = '#f43f5e'; });
}
document.getElementById('sampleBtn').onclick = drawHeart;
drawHeart();`;

export function getDemoSiteFile(
  exhibitId: string,
  relPath: string
): { body: Buffer; contentType: string } | null {
  const clean = relPath.replace(/^\/+/, "") || "index.html";
  if (exhibitId === "demo-solar" && clean === "index.html") {
    return {
      body: Buffer.from(SOLAR_HTML, "utf-8"),
      contentType: "text/html; charset=utf-8",
    };
  }
  if (exhibitId === "demo-pixel") {
    if (clean === "index.html") {
      return {
        body: Buffer.from(PIXEL_HTML, "utf-8"),
        contentType: "text/html; charset=utf-8",
      };
    }
    if (clean === "style.css") {
      return {
        body: Buffer.from(PIXEL_CSS, "utf-8"),
        contentType: "text/css; charset=utf-8",
      };
    }
    if (clean === "app.js") {
      return {
        body: Buffer.from(PIXEL_JS, "utf-8"),
        contentType: "application/javascript; charset=utf-8",
      };
    }
  }
  return null;
}

// Keep unused createSalt import reference avoided
void createSalt;
