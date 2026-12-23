// It is a kite, with a tail of bows in its own colors. A finger pulls it through
// the sky; every star is a note, and a cloud that is hit rains paint.

import { randFloat as rand, pick } from '../../../engine/rand.js';
import { drawCut } from '../cutout.js';

const INK = '#3a3357', ENOUGH = 13, LONG = 16, TAIL = 10;

export function createKite(world, me) {
  const { audio, fx, L } = world, { u } = L, { cut } = me, s = Math.min(world.small * 0.62, L.floor * 0.46);
  const p = { ...me.at, vx: 0, vy: 0, rot: 0 }, tail = Array.from({ length: TAIL }, () => ({ x: p.x, y: p.y }));
  let state = 'rise', t = 0, run = 0, items = [], got = 0, spin = 0, next = 0, sky = 0;
  const enter = n => { state = n; t = 0; };
  function add() {
    const star = Math.random() < 0.7; next = rand(0.22, 0.5);
    items.push({ star, x: rand(0.1, 0.9) * world.w, y: -60 * u, vy: (star ? rand(150, 230) : rand(90, 130)) * u, r: (star ? 25 : 46) * u, a: rand(0, 6), hit: 0, col: pick(me.colors) });
  }
  function gust() { spin = spin || 6.283; audio.whoosh(); p.vy -= 420 * u; p.vx += rand(-260, 260) * u; }
  const self = {
    done: false, exit: null,
    down(f) { if (state !== 'fly') return false; if (Math.hypot(f.x - p.x, f.y - p.y) < s * 0.5) { me.call(0.8); fx.hearts(p.x, p.y, 3); } gust(); return true; },
    move() {}, up() {},
    help() { if (state === 'fly') gust(); },
    update(dt) {
      t += dt; const f = world.finger();
      if (state === 'rise') {
        const k = Math.min(1, t / 1), e = k * k * (3 - 2 * k); p.s = me.at.s + (s - me.at.s) * e; p.y = me.at.y + (L.floor * 0.5 - me.at.y) * e - Math.sin(k * 3.14) * 40 * u; sky = e; me.view(e * world.h * 0.34);
        if (t < 0.05) audio.whoosh(); if (k === 1) { enter('fly'); me.call(0.9); }
      } else if (state === 'fly') {
        run += dt; const to = f ? { x: f.x, y: f.y - s * 0.12 } : { x: world.w * (0.5 + 0.26 * Math.sin(run * 0.9)), y: L.floor * (0.5 + 0.12 * Math.sin(run * 1.7)) };
        p.vx += ((to.x - p.x) * 46 - p.vx * 9) * dt; p.vy += ((to.y - p.y) * 46 - p.vy * 9) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        next -= dt; if (next < 0) add();
        for (const o of items) {
          o.y += o.vy * dt; o.a += dt * 2; if (o.hit) { o.hit += dt; continue; }
          if (Math.hypot(o.x - p.x, o.y - p.y) < o.r + s * 0.34) {
            o.hit = 0.01; got++; world.sing(1); fx.stars(o.x, o.y, 5, 40 * u);
            if (o.star) audio.sparkle(); else { audio.splash(); audio.rumble(); for (let i = 0; i < 5; i++) world.after(i * 90, () => world.spray(o.x + rand(-40, 40) * u, o.y, me.colors, 7, 0.45)); world.splat(o.x, Math.min(L.floor, o.y + 90 * u), o.col, 24 * u); }
          }
        }
        items = items.filter(o => o.y < world.h + 80 * u && o.hit < 0.5);
        if (got >= ENOUGH || run > LONG) { enter('gust'); audio.plummet(1.2); audio.whoosh(); me.call(1, 1.2); spin = 12.566; }
      } else if (state === 'gust') {
        const k = Math.min(1, t / 1.7); p.x += (world.w * (0.5 + 0.38 * Math.sin(k * 9.4)) - p.x) * dt * 7; p.y += (L.floor * (0.5 - 0.3 * Math.sin(k * 6.28)) - p.y) * dt * 7; items.forEach(o => { o.y += dt * 900 * u; }); p.vx = Math.cos(k * 9.4) * 500 * u;
        world.pulse('trail', 0.05, () => world.spray(p.x, p.y, me.colors, 3, 0.7)); sky = 1 - k * k; me.view(sky * world.h * 0.34);
        if (k === 1) { audio.tada(); fx.stars(p.x, p.y, 12, s * 0.5); self.done = true; self.exit = { x: p.x, y: p.y, s: p.s, rot: 0 }; }
      }
      if (spin > 0) { const d = Math.min(spin, dt * 13); spin -= d; }
      p.rot += (Math.max(-0.5, Math.min(0.5, p.vx / (900 * u))) + Math.sin(world.time * 5) * 0.07 - p.rot) * (1 - Math.exp(-9 * dt));
      let a = { x: p.x - Math.sin(p.rot + spin) * s * 0.4, y: p.y + Math.cos(p.rot + spin) * s * cut.fy * 0.48 }; const gap = 25 * u;
      tail.forEach((o, i) => { o.x += Math.sin(world.time * 6 + i) * 26 * u * dt; o.y += 130 * u * dt; const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy) || 1; if (d > gap || i === 0) { o.x = a.x + dx / d * gap; o.y = a.y + dy / d * gap; } a = o; });
    },
    draw(g) {
      for (const o of items) {
        const k = o.hit ? 1 + o.hit * 1.6 : 1; g.save(); g.translate(o.x, o.y); g.globalAlpha = o.hit ? Math.max(0, 1 - o.hit * 2) : 1; g.scale(k, k); g.strokeStyle = INK; g.lineWidth = 3 * u; g.lineJoin = 'round';
        if (o.star) { g.rotate(Math.sin(o.a) * 0.4); g.fillStyle = '#ffe14a'; g.beginPath(); for (let j = 0; j < 10; j++) { const b = j / 10 * 6.283 - 1.57, r = j % 2 ? o.r * 0.48 : o.r; g.lineTo(Math.cos(b) * r, Math.sin(b) * r); } g.closePath(); g.stroke(); g.fill(); g.fillStyle = INK; for (const q of [-1, 1]) { g.beginPath(); g.arc(q * o.r * 0.2, -o.r * 0.04, o.r * 0.09, 0, 6.3); g.fill(); } } else { g.fillStyle = '#ffffff'; for (const pass of [0, 1]) { g.beginPath(); for (const [x, y, r] of [[-0.62, 0.1, 0.42], [-0.14, -0.22, 0.56], [0.44, -0.04, 0.48], [0.8, 0.2, 0.3], [0, 0.24, 0.42]]) { g.moveTo((x + r) * o.r, y * o.r); g.arc(x * o.r, y * o.r, r * o.r, 0, 6.3); } if (pass) g.fill(); else g.stroke(); } g.fillStyle = INK; for (const q of [-1, 1]) { g.beginPath(); g.arc(q * o.r * 0.2, 0, o.r * 0.07, 0, 6.3); g.fill(); } g.lineWidth = 2.4 * u; g.beginPath(); g.arc(0, o.r * 0.1, o.r * 0.13, 0.2, 2.9); g.stroke(); }
        g.restore();
      }
      if (state !== 'rise' || t > 0.3) {
        g.save(); g.strokeStyle = '#ffffff'; g.lineWidth = 3 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo(p.x + (world.w / 2 - p.x) * 0.3 + 50 * u, (p.y + L.floor) / 2 + 60 * u, world.w / 2, L.floor + 10 * u); g.stroke();
        g.strokeStyle = INK; g.lineWidth = 3.4 * u; g.beginPath(); g.moveTo(p.x - Math.sin(p.rot + spin) * s * 0.4, p.y + Math.cos(p.rot + spin) * s * cut.fy * 0.46); tail.forEach(o => g.lineTo(o.x, o.y)); g.stroke();
        tail.forEach((o, i) => { if (i % 2) return; const n = tail[i + 1] || o, a = Math.atan2(n.y - o.y, n.x - o.x) + 1.571, r = (17 - i * 0.6) * u; g.save(); g.translate(o.x, o.y); g.rotate(a); g.fillStyle = me.colors[(i / 2) % me.colors.length | 0]; g.lineWidth = 2.4 * u; g.beginPath(); g.moveTo(0, 0); g.lineTo(-r, -r * 0.62); g.lineTo(-r, r * 0.62); g.closePath(); g.moveTo(0, 0); g.lineTo(r, -r * 0.62); g.lineTo(r, r * 0.62); g.closePath(); g.fill(); g.stroke(); g.restore(); });
        g.restore();
      }
      drawCut(g, cut, p.x, p.y, p.s * 1.04, { rot: p.rot + spin, wave: world.quiet ? 0 : 7 * u, phase: world.time * 9 });
    },
    look: () => ({ state, x: p.x, y: p.y, count: got, busy: state === 'fly' }),
    stop() { me.view(0); },
  };
  return self;
}
