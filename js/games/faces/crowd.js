// The front row: animals who bring the funny parts. Each holds one up in a
// bubble; touched, it leaps and throws it at the face. What comes back lands on
// its own nose, and it keeps wearing it.

import { put } from '../../engine/cutouts.js';
import { randFloat as rand } from '../../engine/rand.js';
import { spotOn } from './cast.js';
import { seats } from './layout.js';
import { drawPart, feeling, PART } from './parts.js';
import { createPen, INK } from './pen.js';

// A silly part on an animal's own face, with its picture's middle at (x, y).
export function dress(g, fan, box, worn, x, y, s, flip, time, behind = false) {
  const cx = (box.l + box.r) / 2, cy = box.t;
  for (const o of worn) {
    const part = PART.get(o.id);
    if (!!part.behind !== behind) continue;
    const [a, b, k] = spotOn(fan, part);
    g.save();
    g.translate(x, y); if (flip) g.scale(-1, 1);
    g.translate((a - cx) * s, (b - cy) * s); g.rotate(fan.lean * 0.9); g.scale(k * s * (o.grow || 1), k * s * (o.grow || 1));
    part.draw(createPen(g), feeling({ t: time, react: o.react || 0, look: [Math.sin(time * 1.3) * 0.6, 0.2] }));
    g.restore();
  }
}

export function createCrowd(world) {
  let row = [], sway = 0;

  const self = {
    get row() { return row; },
    // New animals sit down; those who stay keep what they wear.
    seat(fans) {
      const places = seats(world.L, fans.length);
      row = fans.map((fan, i) => { const old = row.find(o => o.fan.id === fan.id); return Object.assign(old || { fan, up: 0, vup: 0, hop: 0, vhop: 0, worn: [], part: null, bubble: 0, rock: 0, call: 0 }, { place: places[i], flip: places[i].x < world.L.head.x + 1, want: 1, wait: i * 0.1 }); });
    },
    place() { const places = seats(world.L, row.length || 1); row.forEach((o, i) => { o.place = places[i]; o.flip = places[i].x < world.L.head.x + 1; }); },
    // Holds the parts up, one after the other.
    serve(parts) { row.forEach((o, i) => { o.part = parts[i] || null; o.right = false; o.bubble = 0; o.show = 0.12 + i * 0.13; }); },
    clear() { row.forEach(o => { o.part = null; }); },
    leave() { row.forEach((o, i) => { o.want = 0; o.wait = i * 0.08; o.part = null; }); },
    at(o) { const { place: p } = o; return [p.x, p.by - o.hop + self.bob(o)]; },
    bob: o => Math.sin(world.time * 2.6 + row.indexOf(o) * 1.4) * 4 * world.L.u,
    // The seat under a finger.
    find(x, y) { return row.find(o => o.up > 0.5 && Math.abs(x - o.place.x) < o.place.wide / 2 && y > o.place.by - o.place.r * 1.25) || null; },
    jump(o, k = 1) { if (o.hop < 4) o.vhop = 520 * world.L.u * k; },
    cheer(k = 1) { row.forEach((o, i) => world.after(i * 70 + rand(0, 60), () => self.jump(o, k * rand(0.7, 1.05)))); },
    rock(k) { sway = Math.max(sway, k); },
    wear(o, id) { const kind = PART.get(id).kind; o.worn = o.worn.filter(q => PART.get(q.id).kind !== kind); o.worn.push({ id, react: 1, grow: 0.3 }); if (o.worn.length > 3) o.worn.shift(); o.rock = 1; self.jump(o, 0.6); },
    update(dt) {
      sway = Math.max(0, sway - dt * 0.8);
      for (const o of row) {
        o.wait -= dt;
        if (o.wait <= 0) { o.vup += (120 * (o.want - o.up) - 13 * o.vup) * dt; o.up += o.vup * dt; }
        if (o.hop > 0 || o.vhop > 0) { o.vhop -= 2300 * world.L.u * dt; o.hop += o.vhop * dt; if (o.hop <= 0) { o.hop = o.vhop = 0; } }
        o.rock = Math.max(0, o.rock - dt * 1.4);
        if (o.part) { if (o.show > 0) { o.show -= dt; if (o.show <= 0) world.audio.pop(); } else o.bubble = Math.min(1, o.bubble + dt * 5); } else o.bubble = 0;
        for (const q of o.worn) { q.react = Math.max(0, q.react - dt * 1.2); q.grow = Math.min(1, (q.grow || 1) + dt * 6); }
      }
    },
    draw(g) {
      const { u } = world.L;
      for (const [i, o] of row.entries()) {
        const { place: p, pic, fan } = o;
        if (!pic || o.up < 0.02) continue;
        const y = p.y + (1 - o.up) * (world.h - p.y + 30 * u) - o.hop, tilt = Math.sin(world.time * 5 + i) * 0.09 * sway + Math.sin(world.time * 26) * 0.1 * o.rock;
        // The head sits in the middle of its seat.
        const s = p.s, side = o.flip ? -1 : 1, x = p.x - side * ((fan.eyes[0] + fan.top[0]) / 2 + 0.03 - (pic.box.l + pic.box.r) / 2) * s;
        g.save(); g.translate(p.x, world.h); g.rotate(tilt); g.translate(-p.x, -world.h);
        dress(g, fan, pic.box, o.worn, x, y, s, o.flip, world.time, true);
        put(g, pic.big, { ...pic.box, b: pic.box.t }, x, y, s, { flip: o.flip, foot: true });
        dress(g, fan, pic.box, o.worn, x, y, s, o.flip, world.time);
        g.restore();
      }
      for (const o of row) if (o.part && o.bubble > 0 && !o.held) bubble(g, o);
    },
  };
  function bubble(g, o) {
    const { u } = world.L, [x, y] = self.at(o), k = o.bubble < 1 ? Math.sin(o.bubble * 2.2) * 1.23 : 1, r = o.place.r * k * (o.hint ? 1 + 0.09 * Math.sin(world.time * 10) : 1);
    g.fillStyle = 'rgba(40, 20, 60, 0.22)'; g.beginPath(); g.arc(x + 2 * u, y + 5 * u, r, 0, 7); g.fill();
    g.fillStyle = '#fffdf6'; g.strokeStyle = INK; g.lineWidth = 3.4 * u; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = o.hint ? '#ff9f1c' : '#ffcf4a'; g.lineWidth = 4 * u; g.beginPath(); g.arc(x, y, r - 4.4 * u, 0, 7); g.stroke();
    if (r > 8) drawPart(g, o.part, x, y, r * (o.part.w > 110 ? 1.62 : 1.5), feeling({ t: world.time, look: [Math.sin(world.time * 2 + x) * 0.7, -0.5], react: o.rock }), Math.sin(world.time * 3 + x) * 0.07);
  }
  return self;
}
