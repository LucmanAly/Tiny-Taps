// It turns into a giant stamp: wherever a finger lands, it thunders down and
// leaves its own picture in another color. Then every print jumps up alive.

import { randFloat as rand } from '../../../engine/rand.js';
import { drawCut, tinted } from '../cutout.js';

const ENOUGH = 14, LONG = 13;

export function createStamp(world, me) {
  const { audio, fx, L } = world, { u } = L, { cut } = me, s = Math.min(world.small * 0.6, L.floor * 0.42);
  let state = 'up', t = 0, run = 0, arts = [cut.little], prints = [], queue = [], hit = null, alive = true, far = 0, loose = 0;
  const p = { ...me.at, rot: 0 };
  tinted(cut, 6).then(list => { if (alive) arts = list; });
  const enter = n => { state = n; t = 0; };
  const want = (x, y) => { if (queue.length < 5) queue.push({ x: Math.max(s * 0.3, Math.min(world.w - s * 0.3, x)), y: Math.max(L.page.y0, Math.min(L.floor - s * 0.25, y)) }); };
  function land(q) {
    const o = { x: q.x, y: q.y, rot: rand(-0.45, 0.45), k: 0, i: prints.length % arts.length, vx: 0, vy: 0, vr: 0, up: false };
    prints.push(o); audio.thud(); audio.slap(); world.sing(2); world.shake(8); world.spray(q.x, q.y, `hsl(${o.i * 60 + 340}, 90%, 60%)`, 12, 1.2); 
    if (prints.length % 3 === 1) me.call(0.8, 0.8 + prints.length * 0.05);
    if (prints.length >= ENOUGH) finale();
  }
  function finale() { queue = []; hit = null; enter('pause'); audio.shimmer(600); }
  const self = {
    done: false, exit: null,
    down(f) { if (state === 'stamp') { far = 0; want(f.x, f.y); audio.pop(); return true; } if (state === 'party') { const o = prints.filter(q => Math.hypot(q.x - f.x, q.y - f.y) < s * 0.5).pop(); if (o) { o.vy = -900 * u; o.vr = 9; fx.stars(o.x, o.y, 6, 40 * u); } audio.boing(); me.call(0.7, 1.2); return true; } return false; },
    move(f) { if (state !== 'stamp') return; far += Math.hypot(f.dx, f.dy); if (far > s * 0.5) { far = 0; want(f.x, f.y); } },
    up() {},
    help() { if (state === 'stamp') want(rand(0.2, 0.8) * world.w, rand(0.3, 0.9) * L.floor); },
    update(dt) {
      t += dt;
      for (const o of prints) if (!o.up) o.k = Math.min(1, o.k + dt * 6);
      if (state === 'up') { const k = Math.min(1, t / 0.6), e = k * k * (3 - 2 * k); p.s = me.at.s + (s - me.at.s) * e; p.y = me.at.y + (-s * 0.1 + L.page.y0 + s * 0.4 - me.at.y) * e; if (k === 1) { enter('stamp'); want(world.w * 0.3, L.floor * 0.62); } return; }
      if (state === 'stamp') {
        run += dt; if (run > LONG) { finale(); return; }
        if (!hit && queue.length) { const to = queue.shift(); hit = { t: 0, x0: p.x, y0: p.y, to }; }
        if (hit) {
          hit.t += dt / (queue.length > 1 ? 0.15 : 0.22); const k = Math.min(1, hit.t), { to } = hit; p.x = hit.x0 + (to.x - hit.x0) * k; p.y = hit.y0 + (to.y - hit.y0) * k - Math.sin(k * 3.14) * 130 * u; p.s = s * (1 + Math.sin(k * 3.14) * 0.5);
          if (k === 1) { land(to); if (hit) p.rot = prints[prints.length - 1].rot; hit = null; }
        } else { p.rot *= Math.exp(-6 * dt); p.y += (L.page.y0 + s * 0.45 + Math.sin(world.time * 4) * 14 * u - p.y) * dt * 1.6; }
      } else if (state === 'pause' && t > 0.55) {
        enter('party'); audio.boom(); audio.tada(); world.shake(16); for (const q of ['crash', 'kick']) world.band.play(q);
        prints.forEach((o, i) => { o.up = true; o.vy = -rand(700, 1150) * u; o.vx = rand(-180, 180) * u; o.vr = rand(-6, 6); world.after(i * 80, () => audio.spring(i)); });
      } else if (state === 'party') {
        loose = 0;
        for (const o of prints) {
          o.vy += 1700 * u * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
          if (t < 2.4 && o.y > L.floor - s * 0.3 && o.vy > 0) { o.vy = -rand(620, 1000) * u; o.vr *= -0.8; world.pulse('hop', 0.09, () => { audio.boing(); }); world.pulse('beat', 0.24, () => world.band.play('kick')); }
          if (o.x < s * 0.2 || o.x > world.w - s * 0.2) { o.vx *= -1; o.x = Math.max(s * 0.2, Math.min(world.w - s * 0.2, o.x)); }
          if (o.y < world.h + s) loose++;
        }
        p.x += (world.w / 2 - p.x) * dt * 3; p.y += (L.floor * 0.45 - Math.abs(Math.sin(t * 6)) * 60 * u - p.y) * dt * 7; p.rot = Math.sin(t * 9) * 0.2; p.s += (s * 1.5 - p.s) * dt * 3;
        if (t > 1.2 && t < 2.2) world.pulse('call', 0.5, () => me.call(0.8, 1.1));
        if (!loose || t > 5) { self.done = true; self.exit = { x: p.x, y: p.y, s: p.s, rot: p.rot }; }
      }
    },
    draw(g) {
      for (const o of prints) if (state !== 'party') drawCut(g, cut, o.x, o.y, s, { rot: o.rot, art: arts[o.i % arts.length], alpha: 0.95, sx: 1 + (1 - o.k) * 0.3, sy: 1 - (1 - o.k) * 0.2 });
      if (state === 'party') for (const o of prints) if (o.y < world.h + s) drawCut(g, cut, o.x, o.y, s, { rot: o.rot, art: arts[o.i % arts.length], lift: 8 * u });
      drawCut(g, cut, p.x, p.y, p.s * 1.04, { rot: p.rot, lift: (hit ? 26 : 12) * u, wave: state === 'stamp' && !hit ? 5 * u : 0, phase: world.time * 7 });
    },
    look: () => ({ state, x: p.x, y: p.y, count: prints.length, busy: state === 'stamp' }),
    stop() { alive = false; arts.slice(1).forEach(a => { if (a.close) a.close(); }); },
  };
  return self;
}
