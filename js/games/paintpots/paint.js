// Wet paint. Splats, strokes and drips are painted for good onto one picture of
// the wall, so a studio gets messier and messier; paint that hits the glass of
// the screen slides down in front of everything and is gone.

import { drawFace } from '../../engine/face.js';
import { randFloat as rand, pick } from '../../engine/rand.js';
import { COLORS } from './cast.js';

const SIZE = 220, KINDS = 5;

// The outline of a splat about one unit across: a wobbly puddle that shoots out
// long and short tongues all round, and loose drops flying ahead of them.
function outline(seed) {
  let s = seed * 7919 + 13;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 5; i++) r();
  const n = 11 + Math.floor(r() * 4), rim = [], loose = [];
  for (let i = 0; i < n; i++) {
    const a = (i + (r() - 0.5) * 0.7) / n * 6.283, long = r() < 0.4, d = long ? 0.7 + r() * 0.2 : 0.5 + r() * 0.12, wide = (long ? 0.07 : 0.13) + r() * 0.05;
    rim.push({ a, d, wide, dip: 0.36 + r() * 0.08 });
    if (long || r() < 0.3) loose.push({ a: a + (r() - 0.5) * 0.14, d: Math.min(0.97, d + 0.09 + r() * 0.1), w: 0.022 + r() * 0.04 });
  }
  return { rim, loose };
}
const SHAPES = Array.from({ length: KINDS }, (_, i) => outline(i + 1));

// Every tongue leaves the puddle in a hollow curve and has a round tip.
function shape(q, { rim, loose }, grow) {
  const at = (a, d) => [Math.cos(a) * (d + grow), Math.sin(a) * (d + grow)], n = rim.length;
  q.beginPath();
  rim.forEach((p, i) => {
    const o = rim[(i + 1) % n], gap = o.a + (i === n - 1 ? 6.283 : 0), half = (p.a + gap) / 2, side = p.wide / p.d, next = o.wide / o.d;
    if (!i) q.moveTo(...at(p.a - side, p.d - 0.05));
    q.quadraticCurveTo(...at(p.a - side * 0.6, p.d + 0.05), ...at(p.a, p.d + 0.05));
    q.quadraticCurveTo(...at(p.a + side * 0.6, p.d + 0.05), ...at(p.a + side, p.d - 0.05));
    q.bezierCurveTo(...at(p.a + side * 0.9, p.dip + 0.08), ...at(half - 0.05, p.dip), ...at(half, p.dip));
    q.bezierCurveTo(...at(half + 0.05, p.dip), ...at(gap - next * 0.9, p.dip + 0.08), ...at(gap - next, o.d - 0.05));
  });
  q.closePath();
  q.moveTo(0.43 + grow, 0); q.arc(0, 0, 0.43 + grow, 0, 7);
  for (const { a, d, w } of loose) { const [x, y] = [Math.cos(a) * d, Math.sin(a) * d]; q.moveTo(x + w + grow, y); q.arc(x, y, w + grow, 0, 7); }
  q.fill('nonzero');
}

export function createPaint(world) {
  const kept = new Map(), wall = document.createElement('canvas'), q = wall.getContext('2d');
  let drips = [], glass = [], eyes = [];

  function sprite(id, kind) {
    const key = `${id}${kind}`;
    if (!kept.has(key)) {
      const c = document.createElement('canvas'), p = c.getContext('2d'), { color, dark } = COLORS[id];
      c.width = c.height = SIZE;
      p.translate(SIZE / 2, SIZE / 2); p.scale(SIZE / 2.12, SIZE / 2.12);
      p.fillStyle = dark; shape(p, SHAPES[kind], 0.022);
      p.fillStyle = color; p.translate(-0.012, -0.018); shape(p, SHAPES[kind], 0);
      // Wet: a bright edge at the top left.
      p.strokeStyle = 'rgba(255, 255, 255, 0.62)'; p.lineWidth = 0.055; p.lineCap = 'round';
      p.beginPath(); p.arc(0, 0, 0.32, 3.35, 4.5); p.stroke();
      p.beginPath(); p.arc(0, 0, 0.32, 4.78, 4.86); p.stroke();
      kept.set(key, c);
    }
    return kept.get(key);
  }
  function stamp(to, id, kind, x, y, r, rot) {
    to.save(); to.translate(x, y); to.rotate(rot); to.drawImage(sprite(id, kind), -r * 1.06, -r * 1.06, r * 2.12, r * 2.12); to.restore();
  }

  const self = {
    // A clean wall: `room` is the picture of the studio.
    clean(room) {
      const { w, h, dpr } = world;
      wall.width = Math.floor(w * dpr); wall.height = Math.floor(h * dpr);
      q.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (room) q.drawImage(room.canvas, 0, 0, w, h);
      drips = []; eyes = []; glass = [];
      self.mess = 0;
    },
    mess: 0,
    splat(x, y, r, id, { drip = true, face = false } = {}) {
      stamp(q, id, Math.floor(rand(0, KINDS)), x, y, r, rand(0, 6.28));
      self.mess++;
      eyes = eyes.filter(e => Math.hypot(e.x - x, e.y - y) > r * 0.75);
      if (face && eyes.length < 7) eyes.push({ x, y, r: r * 0.36, blink: rand(1, 5), dark: id === 'white' });
      if (drip) for (let i = 0; i < 2 && drips.length < 26; i++) if (Math.random() < 0.7) drips.push({ x: x + rand(-0.4, 0.4) * r, y: y + r * 0.3, wide: r * rand(0.045, 0.09), left: r * rand(0.6, 2.2), speed: r * rand(0.8, 2.2), run: 0, id });
    },
    // A stroke with a brush, straight onto the wall.
    stroke(x0, y0, x1, y1, r, id) {
      const { color, dark } = COLORS[id];
      // Bristles: a row of streaks side by side, across the way it goes.
      const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a), line = (off, wide, c, alpha) => { q.globalAlpha = alpha; q.strokeStyle = c; q.lineWidth = r * wide; q.beginPath(); q.moveTo(x0 + nx * off * r, y0 + ny * off * r); q.lineTo(x1 + nx * off * r + 0.1, y1 + ny * off * r); q.stroke(); };
      q.lineCap = 'round';
      line(0, 1.5, color, 1);
      for (let i = 0; i < 7; i++) { const off = (i - 3) * 0.3; line(off, 0.24 + (i * 5 % 3) * 0.05, color, 1); if (i % 3 === 1) line(off, 0.07, '#ffffff', 0.3); else if (i % 3 === 2) line(off, 0.08, dark, 0.35); }
      q.globalAlpha = 1;
      self.mess += 0.2;
      if (Math.random() < 0.1 && drips.length < 26) drips.push({ x: x1 + rand(-0.7, 0.7) * r, y: y1 + r * 0.6, wide: r * rand(0.07, 0.13), left: r * rand(0.8, 2), speed: r * rand(0.9, 2), run: 0, id });
    },
    // One plain band of color, for a rainbow.
    band(x0, y0, x1, y1, wide, color) { q.lineCap = 'butt'; q.strokeStyle = color; q.lineWidth = wide; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x1, y1); q.stroke(); },
    // Smack onto the glass, right in front of the child's nose.
    fling(x, y, r, id, face = false) { if (glass.length < 22) glass.push({ x, y, r, id, kind: Math.floor(rand(0, KINDS)), rot: rand(0, 6.28), age: 0, ttl: rand(1.7, 2.7), slide: rand(0.35, 0.9), face }); },
    // Touching a splat that has a face.
    tickle(x, y) {
      const e = eyes.find(o => Math.hypot(o.x - x, o.y - y) < o.r * 2);
      if (e) e.laugh = 0.9;
      return !!e;
    },
    clearGlass() { glass = []; },
    update(dt) {
      for (const d of drips) {
        const go = Math.min(d.left, d.speed * dt * Math.min(1, 0.25 + d.left / (d.speed + 1)));
        q.strokeStyle = COLORS[d.id].dark; q.lineWidth = d.wide * 2.5; q.lineCap = 'round';
        q.beginPath(); q.moveTo(d.x + d.wide * 0.2, d.y); q.lineTo(d.x + d.wide * 0.2, d.y + go); q.stroke();
        q.strokeStyle = COLORS[d.id].color; q.lineWidth = d.wide * 2;
        q.beginPath(); q.moveTo(d.x, d.y - Math.min(d.run, d.wide * 2.5)); q.lineTo(d.x, d.y + go); q.stroke();
        d.y += go; d.left -= go; d.run += go;
      }
      drips = drips.filter(d => d.left > 0.6);
      for (const s of glass) { s.age += dt; s.y += s.r * s.slide * dt * Math.min(1, s.age * 1.4); }
      glass = glass.filter(s => s.age < s.ttl);
      for (const e of eyes) { e.blink -= dt; if (e.blink < -0.14) e.blink = rand(1.5, 5); if (e.laugh > 0) e.laugh -= dt; }
    },
    drawWall(g) {
      g.drawImage(wall, 0, 0, world.w, world.h);
      const f = world.finger();
      for (const e of eyes) drawFace(g, e.x, e.y, e.r, { mood: e.laugh > 0 ? 'laugh' : 'smile', blink: e.blink < 0, look: f ? world.toward(e, f) : [0, 0] });
    },
    drawGlass(g) {
      for (const s of glass) {
        const inn = Math.min(1, s.age / 0.07), k = 0.55 + 0.45 * inn, r = s.r * k * (1 + 0.14 * Math.exp(-s.age * 9) * Math.sin(s.age * 40));
        g.globalAlpha = Math.min(1, (s.ttl - s.age) * 2.4);
        // What it leaves behind while it slides down.
        if (s.age > 0.4) { g.fillStyle = COLORS[s.id].color; g.globalAlpha *= 0.9; const long = s.r * s.slide * (s.age - 0.4) * 0.8; for (const [dx, w] of [[-0.26, 0.1], [0.12, 0.14], [0.36, 0.07]]) { g.beginPath(); g.roundRect ? g.roundRect(s.x + (dx - w) * s.r, s.y - long, w * 2 * s.r, long, w * s.r) : g.rect(s.x + (dx - w) * s.r, s.y - long, w * 2 * s.r, long); g.fill(); } }
        stamp(g, s.id, s.kind, s.x, s.y, r, s.rot);
        if (s.face) drawFace(g, s.x, s.y, r * 0.36, { mood: s.age < 0.3 ? 'dizzy' : 'laugh' });
      }
      g.globalAlpha = 1;
    },
    stampOn: stamp,
    any: () => pick(['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink']),
  };
  return self;
}
