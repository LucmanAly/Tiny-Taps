// The one who is painted: an animal of white plaster. Paint lands exactly where
// a finger sends it, and when hardly any white is left the rest fills itself in.

import { COLORS } from './cast.js';

const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const CELLS = 24;

// One picture turned into plaster, or into any other single color: its light
// and shade stay, and the brightest spots (eyes, teeth) remain nearly white.
function repaint(source, color, bright) {
  const c = document.createElement('canvas'), n = source.width;
  c.width = c.height = n;
  const p = c.getContext('2d'), data = source.getContext('2d').getImageData(0, 0, n, n), a = data.data;
  const top = rgb(color), low = top.map(v => v * 0.22), mid = 0.86;
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    const l = (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) / 255, v = l < bright ? Math.pow(l / bright, 0.8) * mid : mid + (l - bright) / (1.001 - bright) * (1 - mid);
    for (let j = 0; j < 3; j++) a[i + j] = v < mid ? low[j] + (top[j] - low[j]) * (v / mid) : top[j] + (255 - top[j]) * ((v - mid) / (1 - mid)) * 0.62;
  }
  p.putImageData(data, 0, 0);
  return c;
}

const PLASTER = '#f0ebf8';

// Loads somebody and turns them into plaster, `px` across.
export async function mould(card, px) {
  const img = new Image();
  img.src = card.art;
  try { await img.decode(); } catch (e) { return null; }
  const n = Math.max(64, Math.min(768, Math.round(px))), source = document.createElement('canvas');
  source.width = source.height = n;
  const p = source.getContext('2d', { willReadFrequently: true });
  p.imageSmoothingQuality = 'high';
  p.drawImage(img, 0, 0, n, n);
  const { data } = p.getImageData(0, 0, n, n), tones = new Array(256).fill(0), solid = new Uint8Array(CELLS * CELLS);
  let all = 0, l = n, t = n, r = 0, b = 0;
  for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) {
    const i = (y * n + x) * 4;
    if (data[i + 3] < 120) continue;
    all++; tones[Math.round(0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2])]++;
    l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
  }
  for (let cy = 0; cy < CELLS; cy++) for (let cx = 0; cx < CELLS; cx++) solid[cy * CELLS + cx] = data[(Math.floor((cy + 0.5) / CELLS * n) * n + Math.floor((cx + 0.5) / CELLS * n)) * 4 + 3] > 150 ? 1 : 0;
  // The tone most of the body has becomes the full color.
  let sum = 0, tone = 255;
  for (let i = 0; i < 256; i++) { sum += tones[i]; if (sum > all * 0.62) { tone = i; break; } }
  const bright = Math.min(0.95, Math.max(0.3, tone / 255)), done = new Map();
  const cast = { card, n, solid, many: solid.reduce((q, v) => q + v, 0), box: { l: l / n, t: t / n, r: (r + 1) / n, b: (b + 1) / n } };
  cast.white = repaint(source, PLASTER, bright);
  cast.in = id => { if (!done.has(id)) done.set(id, repaint(source, COLORS[id].color, bright)); return done.get(id); };
  // The same, small enough to make in a moment, for crowds and the big battle.
  const m = Math.min(n, 340), small = document.createElement('canvas'), tiny = new Map();
  small.width = small.height = m;
  small.getContext('2d', { willReadFrequently: true }).drawImage(source, 0, 0, m, m);
  cast.little = id => { if (!tiny.has(id)) tiny.set(id, repaint(small, COLORS[id].color, bright)); return tiny.get(id); };
  return cast;
}

export function createModel(world, cast) {
  const coat = document.createElement('canvas'), p = coat.getContext('2d'), wet = new Uint8Array(CELLS * CELLS);
  coat.width = coat.height = cast.n;
  let color = null, painted = 0, jelly = 0, tilt = 0, vtilt = 0, fill = null;
  const { box } = cast, mx = (box.l + box.r) / 2;

  const self = {
    cast, x: 0, foot: 0, s: 1, rot: 0, hop: 0, vhop: 0, sway: 0, alpha: 1,
    get id() { return color; },
    get left() { return cast.many - painted; },
    get share() { return painted / cast.many; },
    get high() { return (box.b - box.t) * self.s; },
    get middle() { return [self.x, self.foot - self.high / 2 - self.hop]; },
    dip(id) { color = id; painted = 0; wet.fill(0); p.clearRect(0, 0, cast.n, cast.n); fill = null; },
    // Every bit of paint flies off again.
    clean() { self.dip(null); },
    // From the screen to the picture, 0 to 1 each way.
    into(x, y) {
      const dx = x - self.x - self.sway, dy = y - (self.foot - self.hop), c = Math.cos(-self.rot), v = Math.sin(-self.rot);
      return [(dx * c - dy * v) / self.s + mx, (dx * v + dy * c) / self.s + box.b];
    },
    out(px, py) { return [self.x + self.sway + (px - mx) * self.s, self.foot - self.hop + (py - box.b) * self.s]; },
    covers(x, y, near = 0) {
      const [px, py] = self.into(x, y), k = near / self.s;
      if (px < box.l - k || px > box.r + k || py < box.t - k || py > box.b + k) return false;
      if (near) return true;
      return !!cast.solid[Math.floor(py * CELLS) * CELLS + Math.floor(px * CELLS)];
    },
    // Paint with radius r lands at (x, y). Returns how much of it hit white.
    dab(x, y, r, id = color) {
      if (id !== color) self.dip(id);
      const [px, py] = self.into(x, y), k = r / self.s, n = cast.n;
      if (px < box.l - k || px > box.r + k || py < box.t - k || py > box.b + k) return 0;
      p.save();
      p.beginPath();
      const turn = Math.random() * 6;
      for (let i = 0; i <= 14; i++) { const a = turn + i / 14 * 6.283, d = k * n * (i % 14 % 2 ? 1.12 : 0.94); p[i ? 'lineTo' : 'moveTo'](px * n + Math.cos(a) * d, py * n + Math.sin(a) * d); }
      p.clip();
      p.drawImage(cast.in(color), 0, 0);
      p.restore();
      let fresh = 0;
      const c0 = Math.max(0, Math.floor((px - k) * CELLS)), c1 = Math.min(CELLS - 1, Math.floor((px + k) * CELLS)), r0 = Math.max(0, Math.floor((py - k) * CELLS)), r1 = Math.min(CELLS - 1, Math.floor((py + k) * CELLS));
      for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
        const i = cy * CELLS + cx;
        if (!cast.solid[i] || wet[i] || Math.hypot((cx + 0.5) / CELLS - px, (cy + 0.5) / CELLS - py) > k * 1.02) continue;
        wet[i] = 1; fresh++;
      }
      painted += fresh;
      return fresh;
    },
    // Somewhere still white, for the hint: the spot with the most white around it.
    bare() {
      let best = null, most = 0;
      for (let cy = 0; cy < CELLS; cy++) for (let cx = 0; cx < CELLS; cx++) {
        const i = cy * CELLS + cx;
        if (!cast.solid[i] || wet[i]) continue;
        let near = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0 && x < CELLS && y < CELLS && cast.solid[y * CELLS + x] && !wet[y * CELLS + x]) near++; }
        if (near > most) { most = near; best = [(cx + 0.5) / CELLS, (cy + 0.5) / CELLS]; }
      }
      return best && self.out(...best);
    },
    finish() { fill = fill || { k: 0 }; },
    get full() { return !!fill && fill.k >= 1; },
    paintAll(id) { self.dip(id); p.drawImage(cast.in(id), 0, 0); painted = cast.many; fill = { k: 1 }; },
    poke(k = 1, side = 0) { jelly = Math.min(1.4, jelly + 0.4 * k); vtilt += side * k * 1.6; },
    jump(v = 1) { if (self.hop <= 0) self.vhop = 620 * v * world.L.u; },
    update(dt) {
      jelly *= Math.exp(-3.4 * dt);
      vtilt += (-90 * tilt - 7 * vtilt) * dt; tilt += vtilt * dt;
      if (self.hop > 0 || self.vhop > 0) {
        self.vhop -= 1900 * world.L.u * dt; self.hop += self.vhop * dt;
        if (self.hop <= 0) { self.hop = 0; self.vhop = 0; jelly = Math.min(1.4, jelly + 0.5); }
      }
      if (fill && fill.k < 1) {
        fill.k = Math.min(1, fill.k + dt * 2.6);
        const n = cast.n, y = (box.b - (box.b - box.t) * fill.k) * n;
        p.save(); p.beginPath(); p.rect(0, y, n, n - y); p.clip(); p.clearRect(0, y, n, n - y); p.drawImage(cast.in(color), 0, 0); p.restore();
        if (fill.k >= 1) painted = cast.many;
      }
    },
    draw(g, { x = self.x + self.sway, foot = self.foot - self.hop, s = self.s, rot = self.rot, sx = 1, sy = 1, flip = false } = {}) {
      const w = Math.sin(world.time * 19) * jelly * 0.09, { n } = cast;
      g.save();
      if (self.alpha < 1) g.globalAlpha *= self.alpha;
      g.translate(x, foot);
      g.rotate(rot + tilt * 0.12);
      g.scale((flip ? -1 : 1) * sx * (1 + w), sy * (1 - w));
      if (!self.full) g.drawImage(cast.white, 0, 0, n, n, -mx * s, -box.b * s, s, s);
      if (color) g.drawImage(coat, 0, 0, n, n, -mx * s, -box.b * s, s, s);
      g.restore();
    },
  };
  return self;
}
