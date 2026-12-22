// Cake all over the glass. Fingers wipe it off, and then somebody comes and
// licks the screen clean.

import { randFloat as rand } from '../../engine/rand.js';
import { imageOf } from './boxes.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = k => k * k * (3 - 2 * k);
const SWEETS = ['#f0605a', '#3f97ea', '#ffc935', '#4cb860', '#9a68e4', '#ff8fc0'];

export function createCream(world) {
  const { audio, fx } = world;
  const glass = document.createElement('canvas'), g2 = glass.getContext('2d');
  let full = null, blobs = [], t = -1, wiped = 0, idle = 0, cells = [], rows = 0, licker = null, tongue = null, leave = null, W = 0, H = 0;

  // A whole screen of whipped cream, painted before it is needed.
  function whip() {
    W = Math.round(world.w); H = Math.round(world.h);
    full = document.createElement('canvas');
    glass.width = full.width = W; glass.height = full.height = H;
    const g = full.getContext('2d'), s = world.small;
    g.fillStyle = '#ffeef4';
    g.fillRect(0, 0, W, H);
    g.lineCap = 'round';
    // Dollop next to dollop, each with a curl on top.
    const dab = s * 0.19, spots = [];
    for (let row = 0; row * dab * 0.8 < H + dab; row++) for (let x = (row % 2) * dab * 0.5; x < W + dab; x += dab) spots.push([x + rand(-0.12, 0.12) * dab, row * dab * 0.8 + rand(-0.12, 0.12) * dab]);
    spots.sort(() => Math.random() - 0.5).forEach(([x, y], i) => {
      const [light, shade] = [['#fffaf3', '#f3dbe0'], ['#fffaf3', '#f3dbe0'], ['#ffdcea', '#f5b3cf'], ['#fff0cf', '#f0d59a']][i % 4], r = dab * rand(0.62, 0.8), turn = rand(0, 6.3);
      g.beginPath();
      for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.283, q = r * (1 + Math.sin(a * 8 + turn) * 0.06); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      g.fillStyle = shade; g.fill();
      g.beginPath(); g.arc(x - r * 0.05, y - r * 0.09, r * 0.88, 0, 7); g.fillStyle = light; g.fill();
      g.strokeStyle = shade; g.lineWidth = r * 0.13;
      g.beginPath();
      for (let k = 0; k <= 30; k++) { const a = turn + k / 30 * 9, q = r * (0.68 - k / 30 * 0.6); g.lineTo(x + Math.cos(a) * q, y - r * 0.09 + Math.sin(a) * q); }
      g.stroke();
      g.strokeStyle = 'rgba(255, 255, 255, 0.95)'; g.lineWidth = r * 0.1;
      g.beginPath(); g.arc(x - r * 0.05, y - r * 0.09, r * 0.76, 3.5, 4.6); g.stroke();
    });
    for (let i = 0; i < W * H / (s * s) * 34; i++) {
      const x = rand(0, W), y = rand(0, H), a = rand(0, 6.3), r = s * 0.024;
      g.strokeStyle = SWEETS[i % 6]; g.lineWidth = s * 0.019;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke();
    }
    for (let i = 0; i < W * H / (s * s) * 3; i++) {
      const x = rand(0.08, 0.92) * W, y = rand(0.08, 0.92) * H, r = s * 0.05;
      g.fillStyle = '#e23f45'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.fillStyle = '#ff9b98'; g.beginPath(); g.arc(x - r * 0.32, y - r * 0.35, r * 0.24, 0, 7); g.fill();
    }
    cells = new Uint8Array(12 * 20); rows = 20;
  }

  const self = {
    get on() { return t >= 0; },
    get covered() { return t > 0.32; },
    get clean() { return wiped / cells.length; },
    get licking() { return !!tongue; },
    prepare() { if (!full || W !== Math.round(world.w) || H !== Math.round(world.h)) whip(); },
    // `who` licks it off at the end, then `done` is called.
    pour(who, done) {
      self.prepare();
      g2.globalCompositeOperation = 'source-over';
      g2.clearRect(0, 0, W, H);
      cells.fill(0);
      wiped = idle = t = 0; licker = who; leave = done; tongue = null;
      blobs = Array.from({ length: 30 }, (_, i) => ({ x: W / 2 + rand(-0.55, 0.55) * W * Math.min(1, i / 14), y: H * 0.62 + rand(-0.62, 0.38) * H * Math.min(1, i / 14), r: world.small * rand(0.12, 0.28), at: i * 0.009 }));
    },
    wipe(x0, y0, x1, y1, r = world.small * 0.105) {
      g2.globalCompositeOperation = 'destination-out';
      g2.lineCap = 'round'; g2.lineWidth = r * 2;
      g2.beginPath(); g2.moveTo(x0, y0); g2.lineTo(x1 + 0.1, y1); g2.stroke();
      g2.globalCompositeOperation = 'source-over';
      idle = 0;
      const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / r) + 1;
      for (let s = 0; s <= steps; s++) {
        const x = x0 + (x1 - x0) * s / steps, y = y0 + (y1 - y0) * s / steps;
        for (let cy = Math.floor((y - r) / H * rows); cy <= (y + r) / H * rows; cy++) for (let cx = Math.floor((x - r) / W * 12); cx <= (x + r) / W * 12; cx++) {
          if (cx < 0 || cy < 0 || cx > 11 || cy >= rows || cells[cy * 12 + cx]) continue;
          if (Math.hypot((cx + 0.5) / 12 * W - x, (cy + 0.5) / rows * H - y) < r * 1.05) { cells[cy * 12 + cx] = 1; wiped++; }
        }
      }
    },
    update(dt) {
      if (t < 0) return;
      const was = t;
      t += dt;
      for (const b of blobs) if (b.at >= was && b.at < t) {
        const n = 11, wob = rand(0, 6);
        g2.save(); g2.beginPath();
        for (let i = 0; i <= 44; i++) { const a = i / 44 * 6.283, r = b.r * (1 + Math.sin(a * n + wob) * 0.12); g2.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); }
        g2.clip(); g2.drawImage(full, 0, 0); g2.restore();
      }
      if (was < 0.32 && t >= 0.32) g2.drawImage(full, 0, 0);
      if (t < 0.32) return;
      if (!tongue) {
        idle += dt;
        if (t > 1.7 && (idle > 1.1 || t > 6 || self.clean > 0.7)) startLick();
        return;
      }
      lick(dt);
    },
    draw(g) {
      if (t < 0) return;
      g.globalAlpha = tongue ? clamp(1 - (tongue.t - tongue.end) / 0.25, 0, 1) : 1;
      g.drawImage(glass, 0, 0, world.w, world.h);
      g.globalAlpha = 1;
      if (tongue) drawLicker(g);
    },
    stop() { t = -1; tongue = null; },
  };

  function startLick() {
    const size = Math.min(world.small * 1.02, world.h * 1.05), [mx, my] = licker.mouth, wide = world.small * (world.w > world.h ? 0.4 : 0.31), n = Math.ceil(world.h / (wide * 0.92));
    const path = [[world.w * 0.5, world.h * 0.86]];
    for (let i = 0; i < n; i++) { const y = Math.min(world.h, (i + 0.42) * world.h / n), a = [wide * 0.2, y], b = [world.w - wide * 0.2, y + world.h / n * 0.25]; path.push(...(i % 2 ? [b, a] : [a, b])); }
    let len = 0;
    const at = path.map((p, i) => (i ? (len += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])) : 0));
    tongue = { t: 0, path, at, len, wide, size, mx, my, d: 0, end: 0.42 + len / (world.small * 6.4), row: -1, tip: path[0], out: 0, img: imageOf(licker), burped: false };
    audio.greet();
  }
  function lick(dt) {
    const k = tongue;
    k.t += dt;
    k.out = ease(clamp(k.t / 0.34, 0, 1)) * (1 - ease(clamp((k.t - k.end - 0.5) / 0.35, 0, 1)));
    if (k.t > 0.36 && k.d < k.len) {
      const [px, py] = k.tip;
      k.d = Math.min(k.len, (k.t - 0.36) * k.len / (k.end - 0.36));
      let i = 1; while (i < k.at.length - 1 && k.at[i] < k.d) i++;
      const q = (k.d - k.at[i - 1]) / (k.at[i] - k.at[i - 1] || 1), a = k.path[i - 1], b = k.path[i];
      k.tip = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
      self.wipe(px, py, ...k.tip, k.wide * 0.56);
      if (i !== k.row) { k.row = i; if (i % 2 === 0) { audio.slurp(0.26); fx.crumbs(...k.tip, '#fff9f0', 5); } }
    }
    if (k.t > k.end + 0.22 && !k.burped) { k.burped = true; audio.burp(); fx.bubbles(world.w / 2, world.h * 0.72, 5, 13); }
    if (k.t > k.end + 0.9) { t = -1; tongue = null; leave(); }
  }
  function drawLicker(g) {
    const k = tongue, jig = Math.sin(k.t * 15) * 7 * (k.t < k.end ? 1 : 0), burp = k.burped ? Math.max(0, 1 - (k.t - k.end - 0.22) * 3) : 0;
    const x0 = world.w / 2 - k.mx * k.size + jig, y0 = world.h * 0.9 - k.my * k.size + (1 - k.out) * k.size * 0.95;
    const mouth = [x0 + k.mx * k.size, y0 + k.my * k.size];
    if (k.img.complete && k.img.naturalWidth) {
      g.save(); g.translate(...mouth); g.scale(1 + burp * 0.09, 1 - burp * 0.07); g.translate(-mouth[0], -mouth[1]);
      g.drawImage(k.img, x0, y0, k.size, k.size); g.restore();
    }
    const shown = clamp((k.t - 0.3) / 0.1, 0, 1) * (1 - clamp((k.t - k.end) / 0.16, 0, 1));
    if (shown <= 0) return;
    const tx = mouth[0] + (k.tip[0] - mouth[0]) * shown, ty = mouth[1] + (k.tip[1] - mouth[1]) * shown, W0 = k.size * 0.055, W1 = k.wide * 0.5, gape = k.size * 0.075;
    const cx = mouth[0] + (tx - mouth[0]) * 0.1 + Math.sin(k.t * 12) * k.wide * 0.4, cy = ty + (mouth[1] - ty) * 0.25, left = [], right = [], mid = [];
    g.fillStyle = '#7c2c40'; g.strokeStyle = '#5b2333'; g.lineWidth = 4;
    g.beginPath(); g.ellipse(...mouth, gape * 1.25, gape, 0, 0, 7); g.fill(); g.stroke();
    let dir = [0, -1];
    for (let i = 0; i <= 16; i++) {
      const q = i / 16, a = (1 - q) ** 2, b = 2 * q * (1 - q), c = q * q, x = a * mouth[0] + b * cx + c * tx, y = a * mouth[1] + b * cy + c * ty;
      const dx = 2 * (1 - q) * (cx - mouth[0]) + 2 * q * (tx - cx), dy = 2 * (1 - q) * (cy - mouth[1]) + 2 * q * (ty - cy), n = Math.hypot(dx, dy) || 1, r = W0 + (W1 - W0) * Math.min(1, q * 1.5) ** 0.9;
      dir = [dx / n, dy / n];
      left.push([x - dir[1] * r, y + dir[0] * r]); right.push([x + dir[1] * r, y - dir[0] * r]); mid.push([x, y]);
    }
    const turn = Math.atan2(dir[1], dir[0]);
    g.lineJoin = g.lineCap = 'round';
    const back = Math.atan2(cy - mouth[1], cx - mouth[0]);
    g.beginPath(); g.arc(...mouth, W0, back - Math.PI / 2, back + Math.PI / 2, true); left.forEach(p => g.lineTo(...p)); g.arc(tx, ty, W1, turn + Math.PI / 2, turn - Math.PI / 2, true); right.reverse().forEach(p => g.lineTo(...p)); g.closePath();
    g.strokeStyle = '#b8405f'; g.lineWidth = 7; g.stroke();
    g.fillStyle = '#ff8299'; g.fill();
    g.strokeStyle = '#e4607c'; g.lineWidth = k.wide * 0.05;
    g.beginPath(); mid.forEach(p => g.lineTo(...p)); g.stroke();
    g.fillStyle = 'rgba(255, 255, 255, 0.45)';
    g.beginPath(); g.ellipse(tx - dir[1] * W1 * 0.5, ty + dir[0] * W1 * 0.5, W1 * 0.26, W1 * 0.14, turn, 0, 7); g.fill();
  }
  return self;
}
