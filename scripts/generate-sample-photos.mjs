import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'assets', 'photos');
fs.mkdirSync(outDir, { recursive: true });

function findExecutable() {
  const home = os.homedir();
  const pwCacheDirs = [
    path.join(home, 'Library', 'Caches', 'ms-playwright'),
    path.join(home, '.cache', 'ms-playwright'),
    path.join(process.env.LOCALAPPDATA || '', 'ms-playwright'),
  ];
  for (const dir of pwCacheDirs) {
    if (!dir || !fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir).filter((d) => d.startsWith('chromium-')).sort().reverse();
    for (const entry of entries) {
      const candidates = [
        path.join(dir, entry, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
        path.join(dir, entry, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
        path.join(dir, entry, 'chrome-linux', 'chrome'),
        path.join(dir, entry, 'chrome-win', 'chrome.exe'),
      ];
      for (const c of candidates) {
        if (fs.existsSync(c)) return c;
      }
    }
  }
  const systemCandidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];
  for (const p of systemCandidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

// 4 rich painterly warm holiday scenes with deliberately mixed orientations:
// 1: 3:4 Portrait, 2: 4:3 Landscape, 3: 2:3 Tall Portrait, 4: 16:10 Wide Landscape
const scenes = [
  {
    file: 'photo-1.jpg',
    width: 900,
    height: 1200,
    title: 'Candlelit Eve',
    draw: (ctx, w, h) => {
      // Warm evening pine room & glowing tapered candles
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.05, w * 0.5, h * 0.5, h * 0.72);
      bg.addColorStop(0, '#5a3b22');
      bg.addColorStop(0.45, '#26291e');
      bg.addColorStop(1, '#0d1a14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Soft warm bokeh orbs
      const orbs = [
        [0.18, 0.22, 95, 0.22], [0.82, 0.19, 120, 0.2], [0.72, 0.34, 70, 0.26],
        [0.26, 0.41, 60, 0.22], [0.52, 0.16, 130, 0.16], [0.86, 0.46, 85, 0.18],
        [0.14, 0.55, 65, 0.18], [0.42, 0.28, 52, 0.3], [0.64, 0.22, 42, 0.32],
      ];
      for (const [ox, oy, r, a] of orbs) {
        const g = ctx.createRadialGradient(w * ox, h * oy, 0, w * ox, h * oy, r);
        g.addColorStop(0, `rgba(255, 224, 155, ${a})`);
        g.addColorStop(0.55, `rgba(232, 180, 98, ${a * 0.4})`);
        g.addColorStop(1, 'rgba(232, 180, 98, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(w * ox, h * oy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Evergreen boughs framing lower mantle
      for (let i = 0; i < 42; i++) {
        const x = (i / 41) * w;
        const y = h * 0.78 + Math.sin(i * 0.7) * 24;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((Math.sin(i * 1.9) * 0.55) - 0.2);
        ctx.strokeStyle = i % 3 === 0 ? '#2b5840' : '#183a29';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, 40);
        ctx.lineTo(0, -85 - (i % 5) * 16);
        ctx.stroke();
        for (let n = 0; n < 12; n++) {
          const ny = -n * 8;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, ny);
          ctx.lineTo(-26, ny - 14);
          ctx.moveTo(0, ny);
          ctx.lineTo(26, ny - 14);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Wooden tabletop / mantle
      const tableGrad = ctx.createLinearGradient(0, h * 0.76, 0, h);
      tableGrad.addColorStop(0, '#3a2417');
      tableGrad.addColorStop(0.4, '#24150d');
      tableGrad.addColorStop(1, '#120a06');
      ctx.fillStyle = tableGrad;
      ctx.fillRect(0, h * 0.77, w, h * 0.23);

      // Three cream wax candles in brass holders (focal portrait center)
      const candles = [
        { x: w * 0.34, top: h * 0.45, cw: 66, ch: h * 0.33 },
        { x: w * 0.51, top: h * 0.36, cw: 78, ch: h * 0.42 },
        { x: w * 0.68, top: h * 0.49, cw: 62, ch: h * 0.29 },
      ];
      for (const c of candles) {
        // Warm glow around flame
        const fg = ctx.createRadialGradient(c.x, c.top - 36, 4, c.x, c.top - 36, 175);
        fg.addColorStop(0, 'rgba(255, 245, 200, 0.82)');
        fg.addColorStop(0.28, 'rgba(255, 198, 102, 0.38)');
        fg.addColorStop(1, 'rgba(255, 170, 70, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(c.x, c.top - 36, 175, 0, Math.PI * 2);
        ctx.fill();

        // Wax pillar
        const wg = ctx.createLinearGradient(c.x - c.cw / 2, 0, c.x + c.cw / 2, 0);
        wg.addColorStop(0, '#c8b392');
        wg.addColorStop(0.35, '#f8eed9');
        wg.addColorStop(0.75, '#e8d7b8');
        wg.addColorStop(1, '#a98d66');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.roundRect(c.x - c.cw / 2, c.top, c.cw, c.ch, [12, 12, 4, 4]);
        ctx.fill();

        // Brass dish
        ctx.fillStyle = '#cfa45d';
        ctx.beginPath();
        ctx.ellipse(c.x, c.top + c.ch, c.cw * 0.82, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        // Flame teardrop
        ctx.save();
        ctx.translate(c.x, c.top - 10);
        ctx.fillStyle = '#ffbe55';
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.bezierCurveTo(18, -22, 16, 0, 0, 0);
        ctx.bezierCurveTo(-16, 0, -18, -22, 0, -48);
        ctx.fill();
        ctx.fillStyle = '#fff9df';
        ctx.beginPath();
        ctx.moveTo(0, -32);
        ctx.bezierCurveTo(8, -15, 7, -2, 0, -2);
        ctx.bezierCurveTo(-7, -2, -8, -15, 0, -32);
        ctx.fill();
        ctx.restore();
      }

      // Red winter berries & gold ornaments on mantle
      const berries = [[0.23, 0.78, 12], [0.26, 0.80, 10], [0.24, 0.82, 9], [0.76, 0.79, 13], [0.80, 0.81, 10], [0.78, 0.76, 9]];
      for (const [bx, by, r] of berries) {
        ctx.fillStyle = '#9e2629';
        ctx.beginPath();
        ctx.arc(w * bx, h * by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,230,210,0.5)';
        ctx.beginPath();
        ctx.arc(w * bx - r * 0.3, h * by - r * 0.3, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle sample keepsake vignette & fine border
      ctx.strokeStyle = 'rgba(232, 206, 152, 0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, w - 48, h - 48);
    },
  },
  {
    file: 'photo-2.jpg',
    width: 1200,
    height: 900,
    title: 'Snowy Alpine Cabin',
    draw: (ctx, w, h) => {
      // Twilight winter sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      sky.addColorStop(0, '#0e2229');
      sky.addColorStop(0.55, '#1d3c42');
      sky.addColorStop(1, '#445c58');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Soft winter moon glow
      const moon = ctx.createRadialGradient(w * 0.76, h * 0.22, 18, w * 0.76, h * 0.22, 220);
      moon.addColorStop(0, 'rgba(255, 246, 220, 0.92)');
      moon.addColorStop(0.18, 'rgba(248, 232, 188, 0.45)');
      moon.addColorStop(1, 'rgba(248, 232, 188, 0)');
      ctx.fillStyle = moon;
      ctx.beginPath();
      ctx.arc(w * 0.76, h * 0.22, 220, 0, Math.PI * 2);
      ctx.fill();

      // Distant snowy mountain ridge
      ctx.fillStyle = '#254246';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.62);
      ctx.lineTo(w * 0.2, h * 0.34);
      ctx.lineTo(w * 0.44, h * 0.56);
      ctx.lineTo(w * 0.68, h * 0.31);
      ctx.lineTo(w * 0.9, h * 0.48);
      ctx.lineTo(w, h * 0.39);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Rolling snow hills
      const hill1 = ctx.createLinearGradient(0, h * 0.58, 0, h);
      hill1.addColorStop(0, '#d8e3e0');
      hill1.addColorStop(1, '#93aca8');
      ctx.fillStyle = hill1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.68);
      ctx.quadraticCurveTo(w * 0.32, h * 0.54, w * 0.62, h * 0.66);
      ctx.quadraticCurveTo(w * 0.85, h * 0.74, w, h * 0.62);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Pine silhouettes flanking cabin
      function drawPine(px, py, scale) {
        ctx.save();
        ctx.translate(px, py);
        for (let t = 0; t < 4; t++) {
          const ty = -t * 36 * scale;
          const tw = (76 - t * 14) * scale;
          ctx.fillStyle = '#143127';
          ctx.beginPath();
          ctx.moveTo(0, ty - 62 * scale);
          ctx.lineTo(-tw, ty);
          ctx.lineTo(tw, ty);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(235, 244, 240, 0.58)';
          ctx.beginPath();
          ctx.moveTo(0, ty - 62 * scale);
          ctx.lineTo(-tw * 0.6, ty - 28 * scale);
          ctx.lineTo(tw * 0.55, ty - 26 * scale);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      drawPine(w * 0.14, h * 0.72, 1.35);
      drawPine(w * 0.25, h * 0.69, 1.0);
      drawPine(w * 0.83, h * 0.73, 1.4);
      drawPine(w * 0.73, h * 0.67, 0.92);

      // Cozy timber cabin centered
      const cx = w * 0.5;
      const cy = h * 0.69;
      // Warm glow cast onto snow
      const snowGlow = ctx.createRadialGradient(cx, cy + 20, 20, cx, cy + 35, 240);
      snowGlow.addColorStop(0, 'rgba(255, 200, 110, 0.52)');
      snowGlow.addColorStop(1, 'rgba(255, 200, 110, 0)');
      ctx.fillStyle = snowGlow;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 38, 250, 75, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabin wall
      ctx.fillStyle = '#4e3120';
      ctx.fillRect(cx - 128, cy - 110, 256, 128);
      // Chimney + wisps of smoke
      ctx.fillStyle = '#3c2519';
      ctx.fillRect(cx + 58, cy - 224, 34, 90);
      ctx.fillStyle = 'rgba(240, 244, 242, 0.35)';
      for (let s = 0; s < 5; s++) {
        ctx.beginPath();
        ctx.arc(cx + 78 + s * 14, cy - 245 - s * 28, 18 + s * 7, 0, Math.PI * 2);
        ctx.fill();
      }
      // Snow-covered pitched roof
      ctx.fillStyle = '#2d1c12';
      ctx.beginPath();
      ctx.moveTo(cx - 166, cy - 102);
      ctx.lineTo(cx, cy - 216);
      ctx.lineTo(cx + 166, cy - 102);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#eef4f1';
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 158, cy - 106);
      ctx.lineTo(cx, cy - 214);
      ctx.lineTo(cx + 158, cy - 106);
      ctx.stroke();

      // Glowing golden cabin windows & door
      const winColors = ctx.createRadialGradient(cx - 56, cy - 52, 4, cx - 56, cy - 52, 56);
      winColors.addColorStop(0, '#fff7d4');
      winColors.addColorStop(1, '#f0a642');
      ctx.fillStyle = winColors;
      ctx.fillRect(cx - 88, cy - 80, 62, 54);
      ctx.fillRect(cx + 26, cy - 80, 62, 54);
      // Window mullions
      ctx.strokeStyle = '#4e3120';
      ctx.lineWidth = 5;
      for (const wx of [cx - 88, cx + 26]) {
        ctx.strokeRect(wx, cy - 80, 62, 54);
        ctx.beginPath();
        ctx.moveTo(wx + 31, cy - 80);
        ctx.lineTo(wx + 31, cy - 26);
        ctx.moveTo(wx, cy - 53);
        ctx.lineTo(wx + 62, cy - 53);
        ctx.stroke();
      }

      // Falling snow flecks
      for (let i = 0; i < 160; i++) {
        const sx = ((i * 197.3) % w);
        const sy = ((i * 127.7) % h);
        const sr = 1.5 + (i % 4) * 1.1;
        ctx.fillStyle = `rgba(255, 252, 245, ${0.35 + (i % 5) * 0.12})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(232, 206, 152, 0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, w - 48, h - 48);
    },
  },
  {
    file: 'photo-3.jpg',
    width: 800,
    height: 1200,
    title: 'Golden Wreath & Ribbon',
    draw: (ctx, w, h) => {
      // Deep spruce painted door backdrop
      const door = ctx.createLinearGradient(0, 0, w, h);
      door.addColorStop(0, '#143328');
      door.addColorStop(0.5, '#0f281f');
      door.addColorStop(1, '#091a14');
      ctx.fillStyle = door;
      ctx.fillRect(0, 0, w, h);

      // Door molding panels
      ctx.strokeStyle = 'rgba(226, 199, 146, 0.22)';
      ctx.lineWidth = 5;
      ctx.strokeRect(72, 72, w - 144, h - 144);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 2;
      ctx.strokeRect(94, 94, w - 188, h - 188);

      // Soft warm top porch-lamp halo
      const lamp = ctx.createRadialGradient(w * 0.5, h * 0.12, 10, w * 0.5, h * 0.38, 480);
      lamp.addColorStop(0, 'rgba(255, 228, 165, 0.42)');
      lamp.addColorStop(0.5, 'rgba(230, 185, 110, 0.14)');
      lamp.addColorStop(1, 'rgba(230, 185, 110, 0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.48;
      const R = 215;

      // Satin champagne hanging ribbon from top
      ctx.fillStyle = '#cfa45e';
      ctx.fillRect(cx - 12, 72, 24, cy - R - 60);

      // Lush evergreen wreath ring
      for (let i = 0; i < 84; i++) {
        const a = (i / 84) * Math.PI * 2;
        const rad = R + Math.sin(i * 3.1) * 18;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a + Math.PI / 2 + Math.sin(i) * 0.4);
        ctx.fillStyle = i % 3 === 0 ? '#2b6147' : i % 3 === 1 ? '#1c4734' : '#397355';
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Gold fairy lights & crimson berries tucked into wreath
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2 + 0.15;
        const r = R + (i % 2 === 0 ? 18 : -16);
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i % 2 === 0) {
          const g = ctx.createRadialGradient(x, y, 2, x, y, 26);
          g.addColorStop(0, 'rgba(255, 245, 200, 0.95)');
          g.addColorStop(0.45, 'rgba(255, 205, 112, 0.4)');
          g.addColorStop(1, 'rgba(255, 205, 112, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, 26, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#a4292e';
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x + 11, y + 6, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Velvet crimson bow at top of wreath
      const bowY = cy - R + 12;
      ctx.fillStyle = '#8f1f26';
      ctx.beginPath();
      ctx.moveTo(cx, bowY);
      ctx.bezierCurveTo(cx - 120, bowY - 75, cx - 140, bowY + 45, cx - 10, bowY + 12);
      ctx.moveTo(cx, bowY);
      ctx.bezierCurveTo(cx + 120, bowY - 75, cx + 140, bowY + 45, cx + 10, bowY + 12);
      ctx.fill();
      // Ribbon tails
      ctx.strokeStyle = '#a6262f';
      ctx.lineWidth = 28;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 10, bowY + 12);
      ctx.quadraticCurveTo(cx - 46, bowY + 120, cx - 72, bowY + 215);
      ctx.moveTo(cx + 10, bowY + 12);
      ctx.quadraticCurveTo(cx + 46, bowY + 120, cx + 68, bowY + 205);
      ctx.stroke();
      ctx.fillStyle = '#b9343b';
      ctx.beginPath();
      ctx.arc(cx, bowY + 4, 22, 0, Math.PI * 2);
      ctx.fill();

      // Gold bells hanging in center
      for (const [bx, by, rot] of [[cx - 26, cy + 36, 0.22], [cx + 26, cy + 44, -0.2]]) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rot);
        const bg = ctx.createLinearGradient(-28, 0, 28, 0);
        bg.addColorStop(0, '#9e7535');
        bg.addColorStop(0.45, '#f4dda5');
        bg.addColorStop(1, '#a97e3b');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.bezierCurveTo(22, -36, 30, 14, 38, 30);
        ctx.lineTo(-38, 30);
        ctx.bezierCurveTo(-30, 14, -22, -36, 0, -40);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#c89b4b';
        ctx.beginPath();
        ctx.arc(0, 34, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
  },
  {
    file: 'photo-4.jpg',
    width: 1280,
    height: 800,
    title: 'Warm Cocoa & Starlight',
    draw: (ctx, w, h) => {
      // Cozy evening window overlooking falling snow
      const night = ctx.createLinearGradient(0, 0, 0, h * 0.65);
      night.addColorStop(0, '#0a1920');
      night.addColorStop(1, '#19353c');
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, w, h);

      // Twinkling stars outside
      for (let i = 0; i < 65; i++) {
        const sx = (i * 213.7) % w;
        const sy = (i * 89.3) % (h * 0.56);
        const r = 1 + (i % 3);
        ctx.fillStyle = `rgba(255, 245, 215, ${0.4 + (i % 4) * 0.16})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draped golden fairy-light garland across top of window
      ctx.strokeStyle = 'rgba(220, 190, 130, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 80);
      ctx.quadraticCurveTo(w * 0.25, 220, w * 0.5, 115);
      ctx.quadraticCurveTo(w * 0.75, 225, w, 85);
      ctx.stroke();

      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const x = t * w;
        const y = t < 0.5
          ? (1 - 2 * t) * (1 - 2 * t) * 80 + 2 * (1 - 2 * t) * (2 * t) * 220 + (2 * t) * (2 * t) * 115
          : (1 - (2 * t - 1)) * (1 - (2 * t - 1)) * 115 + 2 * (1 - (2 * t - 1)) * (2 * t - 1) * 225 + (2 * t - 1) * (2 * t - 1) * 85;
        const g = ctx.createRadialGradient(x, y, 2, x, y, 42);
        g.addColorStop(0, 'rgba(255, 248, 214, 0.95)');
        g.addColorStop(0.35, 'rgba(248, 198, 108, 0.45)');
        g.addColorStop(1, 'rgba(248, 198, 108, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 42, 0, Math.PI * 2);
        ctx.fill();
      }

      // Window sill / warm timber table
      const sill = ctx.createLinearGradient(0, h * 0.62, 0, h);
      sill.addColorStop(0, '#5a3a24');
      sill.addColorStop(0.35, '#3b2416');
      sill.addColorStop(1, '#1b100a');
      ctx.fillStyle = sill;
      ctx.fillRect(0, h * 0.63, w, h * 0.37);

      // Two steaming ceramic mugs of hot cocoa (wide cozy composition)
      function drawMug(mx, my, bodyColor) {
        // Handle
        ctx.strokeStyle = bodyColor;
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.arc(mx + 76, my + 2, 42, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        // Mug body
        const mg = ctx.createLinearGradient(mx - 80, 0, mx + 80, 0);
        mg.addColorStop(0, '#c8b8a2');
        mg.addColorStop(0.45, bodyColor);
        mg.addColorStop(1, '#9f8b73');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.roundRect(mx - 80, my - 72, 160, 152, [10, 10, 32, 32]);
        ctx.fill();
        // Gold rim
        ctx.fillStyle = '#dfbe7e';
        ctx.beginPath();
        ctx.ellipse(mx, my - 70, 80, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        // Rich cocoa + marshmallows
        ctx.fillStyle = '#4e2715';
        ctx.beginPath();
        ctx.ellipse(mx, my - 70, 70, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8f0e2';
        for (const [ox, oy] of [[-24, -71], [8, -73], [28, -69], [-5, -67]]) {
          ctx.beginPath();
          ctx.ellipse(mx + ox, my + oy, 14, 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Soft steam curls
        ctx.strokeStyle = 'rgba(255, 245, 228, 0.34)';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        for (const ox of [-24, 12]) {
          ctx.beginPath();
          ctx.moveTo(mx + ox, my - 96);
          ctx.bezierCurveTo(mx + ox - 24, my - 145, mx + ox + 26, my - 190, mx + ox - 6, my - 240);
          ctx.stroke();
        }
      }

      drawMug(w * 0.40, h * 0.65, '#f2e5d2');
      drawMug(w * 0.62, h * 0.68, '#d9c2a3');

      // Pine sprigs & cinnamon stars on table
      ctx.fillStyle = '#1f4d37';
      ctx.beginPath();
      ctx.ellipse(w * 0.18, h * 0.78, 120, 26, -0.2, 0, Math.PI * 2);
      ctx.ellipse(w * 0.84, h * 0.79, 130, 28, 0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(232, 206, 152, 0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, w - 48, h - 48);
    },
  },
];

async function run() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: findExecutable(),
  });
  const page = await browser.newPage();

  for (const sc of scenes) {
    await page.setViewportSize({ width: sc.width, height: sc.height });
    const dataUrl = await page.evaluate(({ w, h, fnStr }) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      const drawFn = eval(`(${fnStr})`);
      drawFn(ctx, w, h);
      return canvas.toDataURL('image/jpeg', 0.90);
    }, { w: sc.width, h: sc.height, fnStr: sc.draw.toString() });

    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
    fs.writeFileSync(path.join(outDir, sc.file), Buffer.from(base64, 'base64'));
    console.log(`Generated ${sc.file} (${sc.width}x${sc.height})`);
  }

  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
