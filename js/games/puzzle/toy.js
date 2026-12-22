// The toy itself: its painted parts, how it moves once it is alive, its face,
// and the friends piled up on top of it.

import { blit, ink, painted, rasterize } from '../../engine/storybook.js';
import { buildBox } from './layout.js';
import { drawFace } from '../../engine/face.js';

const near = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const BUNCH = [[-62, -118, '#ff5f5f'], [4, -150, '#ffd93c'], [66, -116, '#4fa8f5'], [-30, -176, '#5fd068'], [40, -190, '#ff7eb6'], [-84, -170, '#a875ec'], [88, -172, '#ff9f3c']];

// Light from above and a shaded underside make a flat shape a chunky one.
export function chunky(part) {
  const { w, h } = part;
  return `<path d="${part.d}" fill="${part.color}"/><clipPath id="cut"><path d="${part.d}"/></clipPath>
    <g clip-path="url(#cut)"><ellipse cx="${-w * 0.12}" cy="${-h * 0.44}" rx="${w * 0.5}" ry="${h * 0.26}" fill="#fff" opacity=".26"/><ellipse cx="${w * 0.06}" cy="${h * 0.62}" rx="${w * 0.72}" ry="${h * 0.34}" fill="#4a2038" opacity=".13"/></g>`;
}

export function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img;
}

export async function createToy(world, build, scale) {
  const density = Math.min(3.4, scale * world.dpr);
  const bb = buildBox(build), { kind } = build.go;
  const ax = (bb.x0 + bb.x1) / 2, ay = build.ground ?? bb.y1, mid = ay - (bb.y0 + bb.y1) / 2;
  const reach = Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0);
  const [base, ...arts] = await Promise.all([
    build.base ? rasterize({ vb: [bb.x0 - 20, bb.y0 - 24, bb.x1 - bb.x0 + 40, bb.y1 - bb.y0 + 48], body: painted(build.base, { wobble: false }) }, density) : null,
    ...build.parts.map(p => {
      if (p.animal) return null;
      const m = 14 + (p.bleed || 0);
      const body = `${p.under || ''}${chunky(p)}<path d="${p.d}" fill="none" ${ink(4, 0.85)}/>${p.art || ''}`;
      return rasterize({ vb: [-p.w / 2 - m, -p.h / 2 - m, p.w + m * 2, p.h + m * 2], body: painted(body, { wobble: false }) }, density);
    }),
  ]);
  const pictures = build.parts.map(p => (p.animal ? loadImage(p.animal.art) : null));

  const self = {
    build, bb, ax, ay, mid, x: 0, y: 0, k: scale, rot: 0, flip: 0, squash: 0, lift: 0, phase: 0, turn: 0,
    mood: 'sleep', look: [0, 0], blink: 0, alive: false, door: 0, visitor: null, balloons: 0, speed: 0,
    done: new Map(),        // hole -> how much it still bounces
    friends: [], friendSize: 60,
    height: (bb.y1 - bb.y0), width: (bb.x1 - bb.x0), reach,

    put(j) { self.done.set(j, 1); self.squash = 0.12; },
    // Where a point of the blueprint is on the screen right now.
    at(px, py) {
      const g = self.gait(), k = self.k, sx = k * (1 + self.squash * 0.5) * g.sx, sy = k * (1 - self.squash);
      let dx = (px - ax) * sx, dy = (py - ay) * sy;
      const spin = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
      if (self.flip) { const [x, y] = spin(dx, dy + mid * k, self.flip); dx = x; dy = y - mid * k; }
      [dx, dy] = spin(dx, dy, self.rot + g.rot);
      return { x: self.x + dx, y: self.y + dy + g.y * k };
    },
    // How this kind of toy moves on its own, in blueprint units.
    gait() {
      const p = self.phase, on = self.alive ? 1 : 0;
      switch (kind) {
        case 'roll': return { y: -Math.abs(Math.sin(p * 9)) * 3 * on, rot: 0, sx: 1 };
        case 'hop': return { y: -Math.abs(Math.sin(p * 5)) * 34 * on, rot: Math.sin(p * 5) * 0.05 * on, sx: 1 };
        case 'waddle': return { y: -Math.abs(Math.sin(p * 7)) * 9 * on, rot: Math.sin(p * 7) * 0.08 * on, sx: 1 };
        case 'stomp': return { y: -Math.abs(Math.sin(p * 5.4)) * 18 * on, rot: Math.sin(p * 5.4) * 0.07 * on, sx: 1 };
        case 'bob': return { y: Math.sin(p * 3) * 5, rot: Math.sin(p * 2.3) * 0.05, sx: 1 };
        case 'swim': return { y: Math.sin(p * 3) * 6, rot: Math.sin(p * 6) * 0.05 * on, sx: 1 };
        case 'flutter': return { y: Math.sin(p * 4) * 7 * on, rot: Math.sin(p * 2) * 0.08 * on, sx: on ? 0.8 + Math.abs(Math.cos(p * 15)) * 0.2 : 1 };
        case 'float': case 'balloons': return { y: Math.sin(p * 2.6) * 8 * on, rot: Math.sin(p * 2.1) * 0.07 * on, sx: 1 };
        default: return { y: Math.sin(p * 3) * 4 * on, rot: 0, sx: 1 };
      }
    },
    // Is the finger on the toy? Generous, for small hands.
    touched(x, y) {
      const c = self.at(ax, ay - mid), r = Math.max(46, reach * self.k * 0.5);
      return Math.hypot(x - c.x, y - c.y) < r;
    },

    update(dt) {
      self.phase += dt;
      self.turn += self.speed * dt;
      self.squash = near(self.squash, 0, 9, dt);
      self.blink -= dt;
      if (self.blink < -0.12) self.blink = 1.4 + Math.random() * 3;
      for (const [j, v] of self.done) if (v > 0) self.done.set(j, Math.max(0, v - dt * 2.6));
      if (self.visitor) self.door = Math.min(1, self.door + dt * 3);
      if (self.alive && kind === 'balloons') self.balloons = Math.min(1, self.balloons + dt * 1.4);
      self.stack(dt);
    },
    // The friends stand on each other's heads. Each follows the one below a
    // little late, so the pile sways, flies apart in a jump and claps together.
    stack(dt) {
      const seat = self.at(...build.seat);
      let below = { x: seat.x, y: seat.y + self.friendSize * 0.1 };
      self.friends.forEach((f, i) => {
        if (f.leap != null) return;
        if (f.x == null) { f.x = below.x; f.y = below.y; }
        f.x = near(f.x, below.x, 26 - Math.min(16, i * 4), dt);
        f.y = near(f.y, below.y, 24 - Math.min(12, i * 3), dt);
        f.y = Math.max(below.y - self.friendSize * 0.42, Math.min(below.y + self.friendSize * 0.12, f.y));
        f.x = Math.max(below.x - self.friendSize * 0.4, Math.min(below.x + self.friendSize * 0.4, f.x));
        f.lean = near(f.lean || 0, (f.x - below.x) / self.friendSize, 12, dt);
        f.cheer = Math.max(0, (f.cheer || 0) - dt * 1.6);
        below = { x: f.x, y: f.y - self.friendSize * 0.66 };
      });
    },
    // The place on the pile where the next one lands.
    top() {
      const seated = self.friends.filter(f => f.leap == null), seat = self.at(...build.seat), last = seated[seated.length - 1];
      return last ? { x: last.x, y: last.y - self.friendSize * 0.66 } : seat;
    },

    // `hole(g, j)` draws what is still open, each at its own depth.
    draw(g, hole) {
      const m = self.gait(), k = self.k;
      g.save();
      g.translate(self.x, self.y + m.y * k);
      g.rotate(self.rot + m.rot);
      if (self.flip) { g.translate(0, -mid * k); g.rotate(self.flip); g.translate(0, mid * k); }
      g.scale(k * (1 + self.squash * 0.5) * m.sx, k * (1 - self.squash));
      g.translate(-ax, -ay);
      if (build.strings) drawBunch(g);
      blit(g, base);
      build.parts.forEach((p, j) => {
        const bounce = self.done.get(j);
        if (bounce == null) { if (hole) hole(g, j); return; }
        const pop = 1 + Math.sin(bounce * Math.PI) * 0.22 * bounce;
        g.save();
        g.translate(p.x, p.y);
        if (p.door && self.door) { g.translate(-p.w / 2, 0); g.scale(1 - 0.84 * self.door, 1); g.translate(p.w / 2, 0); }
        g.scale(pop, pop * (p.prop && self.alive ? 0.2 + Math.abs(Math.cos(self.phase * 38)) * 0.9 : 1));
        if (p.spin) g.rotate(self.turn);
        if (p.animal) drawPassenger(g, p, pictures[j], bounce); else blit(g, arts[j]);
        g.restore();
      });
      if (self.visitor && self.door > 0.3 && self.visitor.img.complete && self.visitor.img.naturalWidth) {
        const { x, y, size } = build.peek, s = size * Math.min(1, (self.door - 0.3) / 0.5) * (1 + Math.sin(self.phase * 9) * 0.03);
        g.drawImage(self.visitor.img, x - s / 2, y - s, s, s);
      }
      if (build.face && (self.alive || self.done.size >= Math.ceil(build.parts.length / 2) || build.animals)) {
        const [x, y, r] = build.face;
        drawFace(g, x, y, r, { mood: self.mood, look: self.look, blink: self.blink < 0 });
      }
      g.restore();
    },
    drawFriends(g) {
      const s = self.friendSize;
      for (const f of self.friends) {
        if (!f.img.complete || !f.img.naturalWidth || f.x == null) continue;
        const size = s * (1 + (f.cheer || 0) * 0.16) * (f.grow || 1);
        g.save();
        g.translate(f.x, f.y);
        g.rotate((f.lean || 0) * 0.5 + (f.spin || 0));
        g.drawImage(f.img, -size / 2, -size * 0.95, size, size);
        g.restore();
      }
    },
  };

  function drawPassenger(g, p, img, bounce) {
    if (!img.complete || !img.naturalWidth) return;
    const hop = self.alive ? Math.abs(Math.sin(self.phase * 6 + p.x)) * 6 : 0;
    g.drawImage(img, -p.w / 2, -p.h / 2 - hop - bounce * 10, p.w, p.h);
  }
  // The balloons that carry the house away.
  function drawBunch(g) {
    if (!self.balloons) return;
    const [x, y] = build.strings, up = 1 - (1 - self.balloons) ** 3;
    BUNCH.forEach(([dx, dy, color], i) => {
      const bx = x + dx * up + Math.sin(self.phase * 2 + i) * 5, by = y + dy * up, r = 34 * up;
      g.strokeStyle = '#6b4a3a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y + 14); g.quadraticCurveTo((x + bx) / 2, by + r + 20, bx, by + r); g.stroke();
      g.fillStyle = color; g.lineWidth = 3;
      g.beginPath(); g.ellipse(bx, by, r * 0.88, r, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath(); g.ellipse(bx - r * 0.3, by - r * 0.4, r * 0.18, r * 0.28, 0.5, 0, 7); g.fill();
    });
  }
  build.parts.forEach((p, j) => { if (p.fixed) self.done.set(j, 0); });
  return self;
}
