// One living rubber face with arms and legs. A finger can pull any bit of it
// like chewing gum; let go, and it snaps back and wobbles. It looks where the
// finger is, blinks, laughs, opens its mouth and pops its eyes out.
//
// A face stands at (x, y), the middle of its head, and is `s` pixels per face
// unit. Its frame is 200 by 220 units (heads.js) with the middle at (100, 112).

import { randFloat as rand } from '../../engine/rand.js';
import { HEAD, HEADS } from './heads.js';
import { boxOf, feeling, PART } from './parts.js';
import { createPen, INK } from './pen.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const CX = 100, CY = 112, FAR = 150;
const lighter = c => { const n = parseInt(c.slice(1), 16), up = q => Math.round(((n >> q) & 255) + (255 - ((n >> q) & 255)) * 0.42); return `rgb(${up(16)}, ${up(8)}, ${up(0)})`; };

export function createFace(world, { base, parts = [] }) {
  let tugs = [], squash = 0, dsquash = 0, lookX = 0, lookY = 0, shut = 0, nextBlink = rand(0.8, 2.5), laughing = 0, chatter = 0, skins = new WeakMap(), wander = [0, 0], wanderAt = 0;

  const self = {
    base: HEAD.has(base) ? base : HEADS[0].id,
    parts: parts.map(p => ({ id: p.id, x: p.x, y: p.y, react: 0, grow: 1 })),
    x: 0, y: 0, s: 1, rot: 0, stretch: 0, ox: 0, oy: 0, alpha: 1,
    open: 0, wide: 0, pop: 0, look: null, limbs: 1, arms: 0, step: 0, holes: null, dizzy: 0, glass: 0, red: 0, bulge: 0,
    get head() { return HEAD.get(self.base); },
    has: kind => self.parts.some(p => PART.get(p.id).kind === kind),
    get whole() { return ['eyes', 'nose', 'mouth'].every(self.has); },
    get laughing() { return laughing > 0; },
    get pulled() { return tugs.reduce((m, q) => q.held ? Math.max(m, Math.hypot(q.dx, q.dy)) : m, 0); },
    save: () => ({ base: self.base, parts: self.parts.map(({ id, x, y }) => ({ id, x, y })) }),

    /* ---- where things are ---- */
    toFace(px, py) {
      const c = Math.cos(-self.rot), s = Math.sin(-self.rot), dx = px - self.x - self.ox, dy = py - self.y - self.oy, [kx, ky] = self.scales();
      return [CX + (dx * c - dy * s) / kx, CY + (dx * s + dy * c) / ky];
    },
    toScreen(u, v) {
      const c = Math.cos(self.rot), s = Math.sin(self.rot), [kx, ky] = self.scales(), p = [u, v];
      bend(p);
      const dx = (p[0] - CX) * kx, dy = (p[1] - CY) * ky;
      return [self.x + self.ox + dx * c - dy * s, self.y + self.oy + dx * s + dy * c];
    },
    scales: () => { const q = clamp(squash + self.stretch, -0.55, 0.6); return [self.s * (1 + q), self.s * (1 - q * 0.86)]; },
    covers(px, py, more = 12) { const [u, v] = self.toFace(px, py); return Math.hypot((u - CX) / (86 + more), (v - CY) / (90 + more)) < 1; },
    // The part under a finger, the top one first.
    partAt(px, py) {
      const [u, v] = self.toFace(px, py), room = 7;
      for (let i = self.parts.length - 1; i >= 0; i--) {
        const p = self.parts[i], b = boxOf(PART.get(p.id));
        if (PART.get(p.id).behind ? (Math.abs(u - CX) > 78 && Math.abs(v - p.y) < 50) : u > p.x + b.l - room && u < p.x + b.r + room && v > p.y + b.t - room && v < p.y + b.b + room) return p;
      }
      return null;
    },

    /* ---- what can be done to it ---- */
    // A finger takes hold. Returns the hold, to move and to let go.
    grab(px, py) {
      const [u, v] = self.toFace(px, py), q = { ax: clamp(u, -4, 204), ay: clamp(v, -30, 226), dx: 0, dy: 0, vx: 0, vy: 0, r: 34, held: true, px, py };
      tugs.push(q);
      if (tugs.length > 9) tugs.splice(tugs.findIndex(o => !o.held), 1);
      return q;
    },
    pull(q, px, py) {
      const [kx, ky] = self.scales(), c = Math.cos(-self.rot), s = Math.sin(-self.rot), dx = px - q.px, dy = py - q.py;
      const x = (dx * c - dy * s) / kx, y = (dx * s + dy * c) / ky, d = Math.hypot(x, y) || 1, k = FAR * (1 - Math.exp(-d / FAR)) / d;
      q.tx = x * k; q.ty = y * k;
    },
    letGo(q) { q.held = false; const d = Math.hypot(q.dx, q.dy); q.vx = -q.dx * 9; q.vy = -q.dy * 9; dsquash += clamp(d / 40, 0, 3); return d; },
    // Something hits it at (u, v): the skin dents and everything wobbles.
    knock(u, v, dx, dy, k = 1) { tugs.push({ ax: u, ay: v, dx: 0, dy: 0, vx: dx * 900 * k, vy: dy * 900 * k, r: 40, held: false }); dsquash += 3.4 * k; if (tugs.length > 9) tugs.splice(tugs.findIndex(o => !o.held), 1); },
    jelly(k) { dsquash += k; },
    laugh(sec = 0.9) { laughing = Math.max(laughing, sec); },
    chat(sec = 0.5) { chatter = Math.max(chatter, sec); },
    blink() { nextBlink = 0; },
    react(p) { p.react = 1; if (PART.get(p.id).kind === 'eyes') self.pop = 1.2; },
    // Sticks a part on. One of the same kind already in that spot is pushed off
    // and returned.
    stick(id, x, y) {
      const part = PART.get(id), old = self.parts.find(p => PART.get(p.id).kind === part.kind && Math.hypot(p.x - x, p.y - y) < 40 && (part.kind !== 'extra' || p.id === id || Math.hypot(p.x - x, p.y - y) < 14));
      if (old) self.parts.splice(self.parts.indexOf(old), 1);
      const p = { id, x, y, react: 1, grow: 0.4 };
      self.parts.push(p);
      if (self.parts.length > 16) self.parts.shift();
      return old || null;
    },
    remove(p) { const i = self.parts.indexOf(p); if (i >= 0) self.parts.splice(i, 1); },

    update(dt) {
      const { time } = world;
      for (let left = dt; left > 0; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120);
        dsquash += (-230 * squash - 9 * dsquash) * h; squash += dsquash * h;
        for (const q of tugs) {
          if (q.held) { const k = 1 - Math.exp(-34 * h); q.dx += ((q.tx || 0) - q.dx) * k; q.dy += ((q.ty || 0) - q.dy) * k; continue; }
          q.vx += (-430 * q.dx - 9 * q.vx) * h; q.vy += (-430 * q.dy - 9 * q.vy) * h;
          q.dx += q.vx * h; q.dy += q.vy * h;
        }
      }
      tugs = tugs.filter(q => q.held || Math.abs(q.dx) + Math.abs(q.dy) > 0.4 || Math.abs(q.vx) + Math.abs(q.vy) > 8);
      for (const p of self.parts) { p.react = Math.max(0, p.react - dt * 1.7); p.grow = Math.min(1, p.grow + dt * 7); }
      // The eyes follow a finger, or wander about.
      if (time > wanderAt) { wanderAt = time + rand(0.6, 2); wander = [rand(-0.8, 0.8), rand(-0.5, 0.7)]; }
      let [x, y] = wander;
      if (self.look) { const [u, v] = self.toFace(...self.look), d = Math.hypot(u - CX, v - 92) || 1, k = Math.min(1, d / 40); x = (u - CX) / d * k; y = (v - 92) / d * k; }
      const e = 1 - Math.exp(-12 * dt);
      lookX += (x - lookX) * e; lookY += (y - lookY) * e;
      nextBlink -= dt;
      if (nextBlink < -0.13) nextBlink = rand(1.6, 4.4);
      shut = nextBlink < 0 ? 1 : 0;
      laughing = Math.max(0, laughing - dt); chatter = Math.max(0, chatter - dt);
      if (laughing > 0) dsquash += Math.sin(time * 34) * 90 * dt;
      const want = Math.max(self.wide, laughing > 0 ? 0.62 + 0.38 * Math.abs(Math.sin(time * 15)) : 0, chatter > 0 ? Math.abs(Math.sin(time * 19)) * 0.8 : 0, Math.min(1, self.pulled / 80));
      self.open += (want - self.open) * (1 - Math.exp(-22 * dt));
      self.pop = Math.max(0, self.pop - dt * 1.5);
      const lean = tugs.reduce((m, q) => q.held ? [m[0] + q.dx, m[1] + q.dy] : m, [0, 0]);
      self.ox += (lean[0] * self.s * 0.22 - self.ox) * (1 - Math.exp(-14 * dt)); self.oy += (lean[1] * self.s * 0.12 - self.oy) * (1 - Math.exp(-14 * dt));
      self.dizzy = Math.max(0, self.dizzy - dt);
    },

    draw(g) {
      const { head } = self, bent = tugs.length || self.bulge > 0.01 ? bend : null, [kx, ky] = self.scales();
      g.save();
      if (self.alpha < 1) g.globalAlpha *= self.alpha;
      g.translate(self.x + self.ox, self.y + self.oy); g.rotate(self.rot); g.scale(kx, ky); g.translate(-CX, -CY);
      const p = createPen(g, bent), s = feel(null);
      if (self.limbs > 0.02) limbs(p, head);
      for (const q of self.parts) if (PART.get(q.id).behind) part(p, q);
      if (head.behind) head.behind(p, s);
      p.path(head.outline, skin(g, head), INK, 5);
      if (self.red > 0.02) p.path(head.outline, '#f0392c', null, 0, self.red * 0.55);
      p.g.save(); p.lay(head.outline); p.g.clip();
      p.stroke('M34 96 C40 66 62 48 84 45', '#ffffff', 9, 0.5); p.ell(33, 112, 4.6, 6, '#ffffff', null, 0, 0.5);
      p.g.restore();
      if (head.front) head.front(p, s);
      for (const q of self.parts) if (PART.get(q.id).low) part(p, q);
      if (self.holes) for (const kind of self.holes.kinds) hole(p, kind, self.holes.now === kind || self.holes.now === 'all');
      // A mouth can open as wide as it likes: the nose stays in front of it.
      for (const mouth of [true, false]) for (const q of self.parts) { const def = PART.get(q.id); if (!def.low && !def.behind && (def.kind === 'mouth') === mouth) part(p, q); }
      if (self.dizzy > 0) for (let i = 0; i < 5; i++) { const a = world.time * 5 + i * 1.257, y = 8 + Math.sin(a) * 9; p.push(100 + Math.cos(a) * 74, y, a, 0.62); p.path('M0 -18 L5 -6 L18 -5 L8 3 L11 16 L0 9 L-11 16 L-8 3 L-18 -5 L-5 -6 Z', '#ffd54a'); p.pop(); }
      g.restore();
    },
  };

  // Pulled skin: everything ahead of the finger is pushed along, everything
  // behind it stretches.
  function bend(p) {
    const x = p[0], y = p[1];
    if (self.bulge > 0.01) { const ex = (x - CX) / 78, ey = (y - 142) / 52, k = self.bulge * Math.exp(-((Math.abs(ex) - 0.8) ** 2) * 3 - ey * ey) * 26; p[0] += Math.sign(ex) * k * Math.min(1, Math.abs(ex) * 2); p[1] += ey * k * 0.4; }
    for (const q of tugs) {
      const d = Math.hypot(q.dx, q.dy);
      if (d < 0.05) continue;
      const ex = x - q.ax, ey = y - q.ay, along = (ex * q.dx + ey * q.dy) / d, side = (ex * q.dy - ey * q.dx) / d;
      const r = q.r, a = along > 0 ? along * 0.35 / r : along / (r * (1 + d / (r * 2.4))), b = side / (r * (1 + d / 420));
      const w = Math.exp(-(a * a + b * b) * 0.5);
      p[0] += q.dx * w; p[1] += q.dy * w;
    }
  }
  function feel(p) {
    return feeling({ look: self.dizzy > 0 ? [Math.cos(world.time * 9), Math.sin(world.time * 9)] : [lookX, lookY], blink: shut && self.pop < 0.1 ? 1 : laughing > 0.25 && self.pop < 0.1 ? 0.72 : 0, open: self.open, round: self.wide > 1.05, pop: Math.min(1, self.pop), react: p ? p.react : 0, t: world.time, skin: self.head.skin, shade: self.head.shade, hat: self.has('hat') });
  }
  function part(pen, q) { if (q.gone) return; const def = PART.get(q.id), k = (0.3 + 0.7 * q.grow + Math.sin(q.grow * 3.14) * 0.35) * (q.big || 1); pen.push(q.x, q.y, q.rot || 0, k); def.draw(pen, feel(q)); pen.pop(); }
  function skin(g, head) {
    let kept = skins.get(g);
    if (!kept || kept.id !== head.id) {
      const f = g.createRadialGradient(72, 74, 10, 100, 112, 112);
      f.addColorStop(0, lighter(head.skin)); f.addColorStop(0.45, head.skin); f.addColorStop(0.78, head.skin); f.addColorStop(1, head.shade);
      kept = { id: head.id, f }; skins.set(g, kept);
    }
    return kept.f;
  }
  // The dashed places where something is still missing.
  const HOLES = { eyes: p => { p.ell(74, 92, 17, 17, 'rgba(255, 255, 255, 0.35)', 'rgba(58, 51, 87, 0.65)', 3); p.ell(126, 92, 17, 17, 'rgba(255, 255, 255, 0.35)', 'rgba(58, 51, 87, 0.65)', 3); }, nose: p => p.ell(100, 121, 13, 11, 'rgba(255, 255, 255, 0.35)', 'rgba(58, 51, 87, 0.65)', 3), mouth: p => p.path('M68 148 Q100 138 132 148 Q126 176 100 176 Q74 176 68 148 Z', 'rgba(255, 255, 255, 0.35)', 'rgba(58, 51, 87, 0.65)', 3) };
  function hole(p, kind, now) {
    if (!HOLES[kind] || self.has(kind)) return;
    const { g } = p;
    g.save(); g.setLineDash([7, 8]); g.lineDashOffset = now ? -world.time * 22 : 0; g.globalAlpha *= now ? 0.75 + 0.25 * Math.sin(world.time * 6) : 0.4;
    HOLES[kind](p);
    g.restore();
  }
  // Rubber legs in big shoes and arms in white gloves. `arms` is 0 hanging and
  // 1 thrown up in the air; `step` runs while it walks or dances.
  function limbs(p, head) {
    const k = self.limbs, hop = Math.sin(self.step) * 9 * k, up = self.arms, wave = Math.sin(world.time * 11) * 7 * up;
    for (const q of [-1, 1]) {
      const lift = Math.max(0, q * hop) * 1.5, fx = 100 + q * 32, fy = 200 + 34 * k - lift;
      const leg = `M${100 + q * 26} 180 Q${100 + q * (30 + lift * 0.6)} ${206 - lift * 0.4} ${fx} ${fy}`;
      p.stroke(leg, INK, 15); p.stroke(leg, head.shade, 8);
      p.path(`M${fx - 11} ${fy - 6} C${fx - 12} ${fy - 14} ${fx + 12} ${fy - 14} ${fx + 11} ${fy - 6} C${fx + 11 + (q > 0 ? 15 : 3)} ${fy - 4} ${fx + 11 + (q > 0 ? 15 : 3)} ${fy + 10} ${fx + 11 + (q > 0 ? 12 : 0)} ${fy + 10} H${fx - 11 - (q < 0 ? 12 : 0)} C${fx - 11 - (q < 0 ? 15 : 3)} ${fy + 10} ${fx - 11 - (q < 0 ? 15 : 3)} ${fy - 4} ${fx - 11} ${fy - 6} Z`, '#f0453a', INK, 4);
      p.stroke(`M${fx - 14} ${fy + 5} H${fx + 14}`, '#ffffff', 3);
      const hx = 100 + q * (98 + up * 2) * (0.88 + 0.12 * k) + q * wave * 0.4, hy = 176 - up * 118 + wave * (1 - up * 0.3) + Math.sin(world.time * 2 + q) * 2.5 * (1 - up);
      const arm = `M${100 + q * 72} 146 Q${100 + q * (108 - up * 2)} ${150 - up * 6} ${hx} ${hy}`;
      p.stroke(arm, INK, 14); p.stroke(arm, head.shade, 7);
      const dir = up > 0.5 ? -1 : 1;
      for (const [a, b] of [[-9, 11], [0, 15], [9, 11]]) p.ell(hx + a * 0.9, hy + b * dir, 5.4, 8, '#ffffff', INK, 3.4);
      p.ell(hx, hy + 3 * dir, 12, 11, '#ffffff', INK, 3.6);
      p.ell(hx, hy + 5 * dir, 9, 8, '#ffffff', null, 0);
    }
  }
  return self;
}

// A picture of a face without its arms and legs, `px` high, for a frame.
export const WIDE = 0.82;
export function portrait(world, saved, px) {
  const c = document.createElement('canvas'), face = createFace(world, saved), k = px / 264;
  c.width = Math.max(8, Math.round(px * WIDE)); c.height = Math.max(8, Math.round(px));
  Object.assign(face, { limbs: 0, x: c.width / 2, y: 170 * k, s: k, look: null });
  face.draw(c.getContext('2d'));
  return c;
}
