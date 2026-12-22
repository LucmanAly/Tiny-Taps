// One number's rocket: its painted hull, the numbered windows and who looks
// out of them, and a face that watches, laughs and holds its breath.

import { INK, rasterize } from '../../engine/storybook.js';
import { CELL } from './layout.js';
import { rocketArt } from './art.js';

const hulls = new Map();       // the last few painted hulls, by number and size

// The picture without passengers: hull, numbers on the glass, number plate.
async function hull(p, paint, scale, font) {
  const key = `${p.n}@${Math.round(scale * 100)}`;
  if (!hulls.has(key)) {
    const art = await rasterize(rocketArt(p, paint), scale);
    if (!art) return null;
    const g = art.canvas.getContext('2d'), [x, y] = art.vb;
    g.scale(scale, scale);
    g.translate(-x, -y);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    p.windows.forEach((win, i) => {
      g.font = `900 ${i > 8 ? 40 : 48}px ${font}`;
      g.fillStyle = '#ffffff';
      g.globalAlpha = 0.92;
      g.fillText(String(i + 1), win.x, win.y + 3);
    });
    g.globalAlpha = 1;
    g.font = `900 ${Math.round(p.plate * 0.86)}px ${font}`;
    g.fillStyle = paint.body;
    g.strokeStyle = INK;
    g.lineJoin = 'round';
    g.lineWidth = 9;
    g.strokeText(String(p.n), 0, p.plateY + p.plate * 0.03);
    g.fillText(String(p.n), 0, p.plateY + p.plate * 0.03);
    hulls.set(key, art);
    if (hulls.size > 5) hulls.delete(hulls.keys().next().value);
  }
  return hulls.get(key);
}

export async function createRocket(world, p, paint, scale) {
  const art = await hull(p, paint, scale * world.dpr, world.font);
  const self = {
    p, paint, x: 0, y: 0, s: scale, rot: 0, squash: 0, stretch: 0, power: 0, shiver: 0,
    aboard: [],                // the animal in each window, once it is in
    mood: 'smile', eye: null, blink: 2,
    seat(i) { return self.at(p.windows[i].x, p.windows[i].y); },
    // A point of the drawing, on the screen.
    at(px, py) {
      const x = px * self.s, y = py * self.s, c = Math.cos(self.rot), s = Math.sin(self.rot), hub = -p.H * 0.45 * self.s;
      return { x: self.x + x * c - (y - hub) * s, y: self.y + hub + x * s + (y - hub) * c };
    },
    get height() { return p.H * self.s; },
    get width() { return p.wide * self.s; },
    get center() { return { x: self.x, y: self.y - p.H * 0.45 * self.s }; },
    // 'nose', a window's index, 'body', or null.
    hit(x, y, room = 0) {
      const c = Math.cos(-self.rot), s = Math.sin(-self.rot), hub = self.center, dx = x - hub.x, dy = y - hub.y;
      const ux = (dx * c - dy * s) / self.s, uy = (dx * s + dy * c) / self.s - p.H * 0.45, r = room / self.s;
      if (Math.abs(ux) > p.wide / 2 + r || uy > 10 + r || uy < -p.H - r) return null;
      if (uy < p.noseY) return 'nose';
      const i = p.windows.findIndex(win => Math.hypot(win.x - ux, win.y - uy) < CELL * 0.5);
      return i >= 0 ? i : 'body';
    },
    update(dt) {
      self.squash *= Math.exp(-7 * dt);
      self.wave = (self.wave || 0) + dt * 17;
      self.blink -= dt;
      if (self.blink < -0.13) self.blink = 1.6 + Math.random() * 2.6;
      for (const a of self.aboard) if (a) { a.pop = Math.max(0, a.pop - dt * 2.4); a.wiggle = Math.max(0, (a.wiggle || 0) - dt); }
    },
    draw(g) {
      if (!art) return;
      const b = Math.sin(self.wave) * self.squash * 0.13, hub = -p.H * 0.45 * self.s;
      g.save();
      g.translate(self.x + (self.shiver ? (Math.random() - 0.5) * self.shiver : 0), self.y + hub);
      g.rotate(self.rot);
      g.translate(0, -hub);
      g.scale(self.s * (1 + b - self.stretch * 0.6), self.s * (1 - b + self.stretch));
      const [x, y, w, h] = art.vb;
      g.drawImage(art.canvas, x, y, w, h);
      self.aboard.forEach((a, i) => {
        if (!a) return;
        const win = p.windows[i], r = 37 * (1 + Math.sin(a.pop * 9) * a.pop * 0.35);
        const jig = Math.sin(world.time * 9 + i * 1.7) * (self.power * 2.4 + (a.wiggle ? 6 : 0.8));
        g.drawImage(world.portrait(a.who), win.x - r + jig * 0.4, win.y - r + (jig > 0 ? -jig : jig) * 0.5, r * 2, r * 2);
      });
      face(g);
      g.restore();
    },
  };

  function face(g) {
    const half = p.W / 2, top = p.noseY - p.nose * 0.36, gap = half * 0.4, r = Math.min(half * 0.27, p.nose * 0.17);
    const look = self.eye || { x: world.w / 2, y: world.h * 0.8 }, hub = self.center, d = Math.hypot(look.x - hub.x, look.y - hub.y) || 1;
    const turn = -self.rot, lx = (look.x - hub.x) / d, ly = (look.y - hub.y) / d;
    const ex = (lx * Math.cos(turn) - ly * Math.sin(turn)) * r * 0.36, ey = (lx * Math.sin(turn) + ly * Math.cos(turn)) * r * 0.36;
    const shut = self.blink < 0 || self.mood === 'laugh' || self.mood === 'dizzy';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const side of [-1, 1]) {
      const x = side * gap;
      g.strokeStyle = INK;
      g.lineWidth = Math.max(4, r * 0.14);
      if (shut) {
        g.beginPath();
        if (self.mood === 'dizzy') { g.moveTo(x - r * 0.6, top - r * 0.5); g.lineTo(x + r * 0.6, top + r * 0.5); g.moveTo(x + r * 0.6, top - r * 0.5); g.lineTo(x - r * 0.6, top + r * 0.5); }
        else g.arc(x, top + r * 0.35, r * 0.75, Math.PI * 1.12, Math.PI * 1.88);
        g.stroke();
      } else {
        const big = self.mood === 'oh' ? 1.18 : 1;
        g.fillStyle = '#fff';
        g.beginPath(); g.ellipse(x, top, r * 0.94 * big, r * 1.1 * big, 0, 0, 7); g.fill(); g.stroke();
        g.fillStyle = '#33264d';
        g.beginPath(); g.arc(x + ex, top + ey, r * (self.mood === 'oh' ? 0.42 : 0.55), 0, 7); g.fill();
        g.fillStyle = '#fff';
        g.beginPath(); g.arc(x + ex - r * 0.2, top + ey - r * 0.22, r * 0.18, 0, 7); g.fill();
      }
      g.fillStyle = 'rgba(255, 120, 130, 0.45)';
      g.beginPath(); g.ellipse(side * half * 0.7, top + r * 1.25, r * 0.5, r * 0.34, 0, 0, 7); g.fill();
    }
    const my = top + r * 1.42;
    g.strokeStyle = INK;
    g.fillStyle = '#8c2f45';
    g.lineWidth = Math.max(4, r * 0.14);
    g.beginPath();
    if (self.mood === 'oh') { g.ellipse(0, my + r * 0.2, r * 0.36, r * 0.46, 0, 0, 7); g.fill(); g.stroke(); }
    else if (self.mood === 'dizzy') { g.moveTo(-r * 0.6, my + r * 0.2); g.quadraticCurveTo(-r * 0.3, my - r * 0.2, 0, my + r * 0.2); g.quadraticCurveTo(r * 0.3, my + r * 0.6, r * 0.6, my + r * 0.2); g.stroke(); }
    else {
      const wide = self.mood === 'smile' ? 0.55 : 0.85, deep = self.mood === 'smile' ? 0.5 : 1.05;
      g.moveTo(-r * wide, my);
      g.quadraticCurveTo(0, my + r * 0.16, r * wide, my);
      g.quadraticCurveTo(r * wide * 0.8, my + r * deep, 0, my + r * deep);
      g.quadraticCurveTo(-r * wide * 0.8, my + r * deep, -r * wide, my);
      g.fill(); g.stroke();
      g.fillStyle = '#ff9aa8';
      g.beginPath(); g.ellipse(0, my + r * deep * 0.78, r * wide * 0.42, r * deep * 0.2, 0, 0, 7); g.fill();
    }
  }
  return self;
}
