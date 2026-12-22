// Whoever is in the water: animals in swim rings, and how anything floats,
// flies through the air and falls in.

import { put } from '../../engine/cutouts.js';
import { randFloat as rand } from '../../engine/rand.js';
import { INK } from './slide.js';

export const G = 1750;            // how hard everything falls, on a phone
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createRider(who, pic, color, s) {
  return { who, pic, color, s, x: 0, y: 0, vx: 0, vy: 0, rot: 0, spin: 0, sq: 0, vsq: 0, sink: s * 0.02, flip: Math.random() < 0.5, air: false, weight: 1, phase: rand(0, 6) };
}

function ring(g, s, color, u, front) {
  const rx = s * 0.41, ry = s * 0.14, th = s * 0.17, a = front ? -0.06 : Math.PI, b = front ? Math.PI + 0.06 : Math.PI * 2;
  const arc = (x, y) => { g.beginPath(); g.ellipse(0, 0, rx, ry, 0, x, y); g.stroke(); };
  g.lineCap = 'butt';
  g.strokeStyle = INK; g.lineWidth = th + 6 * u; arc(a, b);
  g.strokeStyle = color; g.lineWidth = th; arc(a, b);
  g.strokeStyle = '#ffffff'; for (const m of front ? [0.5, 1.57, 2.64] : [4.0, 5.42]) arc(m - 0.17, m + 0.17);
  if (front) { g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = th * 0.16; g.beginPath(); g.ellipse(0, -th * 0.2, rx, ry, 0, 1.9, 2.5); g.stroke(); }
}
// (x, y) is the middle of the ring. `bare` leaves the ring out.
export function drawRider(g, r, u, { alpha = 1, bare = false, s = r.s, x = r.x, y = r.y } = {}) {
  if (!r.pic) return;
  const art = s > 150 && r.pic.big ? r.pic.big : r.pic.little;
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(r.rot); g.scale(1 + r.sq, 1 - r.sq);
  if (bare) put(g, art, r.pic.box, 0, 0, s, { flip: r.flip });
  else {
    ring(g, s, r.color, u, false);
    g.save(); g.beginPath(); g.moveTo(-s, -s * 2); g.lineTo(s, -s * 2); g.lineTo(s, 0); g.lineTo(s * 0.41, 0); g.ellipse(0, 0, s * 0.41, s * 0.14, 0, 0, Math.PI); g.lineTo(-s, 0); g.closePath(); g.clip();
    put(g, art, r.pic.box, 0, s * 0.26, s, { flip: r.flip, foot: true }); g.restore();
    ring(g, s, r.color, u, true);
  }
  g.restore();
}

// Throws `o` so that it comes down in the pool at `to`.
export function toss(world, o, to, up = 620) {
  const { u } = world.L, g = G * u, vy = -up * u, drop = Math.max(0, world.water.level - o.y), t = (-vy + Math.sqrt(vy * vy + 2 * g * drop)) / g;
  Object.assign(o, { air: true, vx: (to - o.x) / t, vy, spin: (Math.random() < 0.5 ? -1 : 1) * Math.round(rand(1, 2.4)) * 6.283 / t });
}

// One moment of something that floats, or is on its way down. True when it has
// just fallen in.
export function swim(world, o, dt) {
  const { water, w, L: { u } } = world, y = water.at(o.x) + o.sink;
  o.vsq += (-170 * o.sq - 12 * o.vsq) * dt; o.sq = clamp(o.sq + o.vsq * dt, -0.35, 0.35);
  if (o.air) {
    o.vy += G * u * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.spin * dt;
    if (o.x < o.s * 0.3 && o.vx < 0 || o.x > w - o.s * 0.3 && o.vx > 0) o.vx *= -0.7;
    if (o.vy < 0 || o.y < y) return false;
    o.air = false; o.rot = o.toy ? Math.sin(o.rot) * 0.4 : Math.atan2(Math.sin(o.rot), Math.cos(o.rot)) * 0.4; o.vy = Math.min(o.vy * 0.5, 420 * u); o.vsq = 4; o.y = y;
    return true;
  }
  const lean = water.slope(o.x);
  o.vy += ((y - o.y) * 95 - 7 * o.vy) * dt; o.y += o.vy * dt;
  // A wave that drops away under somebody leaves them in the air.
  if (y - o.y > 34 * u && o.vy < -260 * u) { o.air = true; o.spin = rand(-4, 4); }
  o.vx = (o.vx + lean * 1500 * u * dt) * Math.exp(-0.9 * dt); o.x += o.vx * dt;
  const edge = Math.min(o.s * 0.42, w * 0.3);
  if (o.x < edge) { o.x = edge; o.vx = Math.abs(o.vx) * 0.6; } if (o.x > w - edge) { o.x = w - edge; o.vx = -Math.abs(o.vx) * 0.6; }
  o.rot += (clamp(Math.atan(lean), -0.7, 0.7) + Math.sin(world.time * 1.7 + o.phase) * 0.05 - o.rot) * (1 - Math.exp(-7 * dt));
  return false;
}
// Swimmers make room for one another.
export function spread(list, dt) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j], gap = (a.s + b.s) * 0.36, d = b.x - a.x;
    if (a.air || b.air || Math.abs(d) > gap || Math.abs(a.y - b.y) > gap) continue;
    const push = (gap - Math.abs(d)) * 5 * dt * (d < 0 ? -1 : 1), k = a.weight / (a.weight + b.weight);
    a.vx -= push * (1 - k) * 22; b.vx += push * k * 22;
  }
}
