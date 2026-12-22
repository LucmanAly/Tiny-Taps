// What several jobs share: sums, a rainbow, somebody standing about, and
// clumps, bricks and crumbs that fly.
//
// A job is { friends(level, L) or cast(level), star(level), art(L, place,
// level), create(world, kit) }. create() returns the running job: `park` is
// where its vehicle stops and `focus` the round part of the scene the telephone
// bubble shows. draw(g, rig) paints it, with no rig while it is only a picture
// in the bubble, and nothing may sound or fly before start(rig). `targets()`
// is what a finger could still touch, for the hint and the browser tests;
// `ending` is set when the child is done, `done` when the show after it is.

import { put } from '../../../engine/cutouts.js';

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const ease = k => k * k * (3 - 2 * k);
export const rand = (a, b) => a + Math.random() * (b - a);
// How high something at x may be, so that it never lies under the round
// buttons in the corners.
export function roof(L, x, r) {
  const button = 38 + L.small * 0.066;
  return x < L.pad.left + button + r || x > L.w - L.pad.right - button - r ? L.pad.top + button + r : 0;
}
// The hill up to another place, seen while the vehicle is still coming.
export function hill(g, L, top, soil, grass) {
  const x0 = -L.w * 0.45, y0 = L.h + 40, edge = () => { g.moveTo(x0, y0); g.bezierCurveTo(x0 * 0.5, y0, x0 * 0.55, top, 4, top); };
  g.fillStyle = soil; g.beginPath(); edge(); g.lineTo(4, y0); g.fill();
  g.strokeStyle = grass; g.lineWidth = 14 * L.u; g.beginPath(); edge(); g.stroke();
}
// 0 before `a`, 1 after `b`, smooth between.
export const step = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));

const BOW = ['#ff5f6d', '#ff9f3c', '#ffd93c', '#5ecb6b', '#45a9f5', '#a875ec'];
export { BOW };
export function rainbow(g, x, y, r, wide, k, alpha = 1) {
  if (k <= 0 || alpha <= 0) return;
  g.save();
  g.globalAlpha *= alpha; g.lineWidth = wide + 1; g.lineCap = 'butt';
  BOW.forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(x, y, r - i * wide, Math.PI, Math.PI * (1 + Math.min(1, k))); g.stroke(); });
  g.restore();
}

// A fountain from (x0, y0) up to (x1, y1), strong enough to carry something.
export function fountain(g, x0, y0, x1, y1, wide, time, u) {
  const wob = n => Math.sin(time * 22 + n) * wide * 0.12;
  g.lineCap = 'round';
  for (const [c, w] of [['#7cc9f7', 1], ['#b9e6ff', 0.66], ['#ffffff', 0.24]]) { g.strokeStyle = c; g.lineWidth = wide * w; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x0 + x1) / 2 + wob(0) * 2, (y0 + y1) / 2, x0 + wob(2), y0); g.stroke(); }
  g.fillStyle = '#dff3ff';
  for (const [x, y] of [[x0, y0], [x1, y1]]) for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(x + (i - 3) * wide * 0.36 + wob(i), y + Math.abs(i - 3) * 3 * u, wide * (0.25 + 0.09 * Math.sin(time * 20 + i * 2)), 0, 7); g.fill(); }
}

// Somebody standing on (x, y) who hops and waves for help.
export function someone(pic, x, y, s) { return { pic, x, y, s, sway: Math.random() * 6, hop: 0, vhop: 0, flip: Math.random() < 0.5, gone: false }; }
export function moveSomeone(o, dt, world, eager = 1) {
  if (o.hop > 0 || o.vhop > 0) { o.vhop -= 1500 * dt; o.hop = Math.max(0, o.hop + o.vhop * dt); if (!o.hop) o.vhop = 0; }
  else if (Math.random() < dt * 1.1 * eager) o.vhop = rand(200, 330) * world.L.u;
}
export function drawSomeone(g, o, world, more = {}) { put(g, o.pic.little, o.pic.box, o.x, o.y - o.hop, o.s, { foot: true, flip: o.flip, rot: Math.sin(world.time * 5 + o.sway) * 0.07, ...more }); }

// Pieces under gravity. `paint(g, p)` draws one at the origin.
export function pieces() {
  let list = [];
  return {
    get many() { return list.length; },
    add(p) { if (list.length < 90) list.push({ vx: 0, vy: 0, rot: 0, vrot: rand(-7, 7), age: 0, ttl: 2, ...p }); },
    update(dt, floor, pull = 1500) {
      for (const p of list) {
        p.age += dt; p.vy += pull * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
        if (p.y > floor - p.r && p.vy > 0) { p.y = floor - p.r; p.vy *= -0.42; p.vx *= 0.7; p.vrot *= 0.5; }
      }
      list = list.filter(p => p.age < p.ttl);
    },
    draw(g, paint) { for (const p of list) { g.save(); g.globalAlpha *= clamp((p.ttl - p.age) * 3, 0, 1); g.translate(p.x, p.y); g.rotate(p.rot); paint(g, p); g.restore(); } },
  };
}
export const clump = (g, p) => { g.fillStyle = p.color; g.beginPath(); g.ellipse(0, 0, p.r, p.r * 0.78, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255, 230, 190, 0.35)'; g.beginPath(); g.ellipse(-p.r * 0.25, -p.r * 0.3, p.r * 0.4, p.r * 0.2, -0.4, 0, 7); g.fill(); };
