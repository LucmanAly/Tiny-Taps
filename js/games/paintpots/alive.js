// What somebody does who has just been painted and is alive: shake like a wet
// dog, bounce off every wall, paint a rainbow with their tummy, or swell up
// until there are nine of them. Every one of these plays along with a finger.

import { cycler, randFloat as rand } from '../../engine/rand.js';
import { RAINBOW } from '../../engine/sparks.js';
import { BRIGHT } from './cast.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
export const nextAct = cycler(['shake', 'bounce', 'pump', 'rainbow']);

// Draws a model turning around its own middle.
function around(g, model, x, y, s, rot, sx = 1, sy = 1) {
  const { box } = model.cast, high = (box.b - box.t) * s;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
  model.draw(g, { x: 0, foot: high / 2, s, rot: 0 });
  g.restore();
}

export function createAct(kind, world, model, call) {
  const { L, audio, paints: paint, fx, sparks } = world, act = ACTS[kind](world, model, { L, audio, paint, fx, sparks, call });
  let t = 0;
  return { kind, get done() { return act.done(t); }, get at() { return act.at(); }, update(dt) { t += dt; act.update(dt, t); }, draw: g => act.draw(g, t), tap: (x, y) => act.tap(x, y, t) };
}

const ACTS = {
  shake(world, model, { L, audio, paint, call }) {
    const from = { x: model.x + model.sway, foot: model.foot, s: model.s }, s = L.tall ? L.w * 1.3 : L.h * 1.25, goal = { x: L.w / 2, foot: L.h * 0.5 + model.high / from.s * s / 2 };
    let until = 2.7, started = false;
    return {
      done: t => t > until + 0.75,
      at: () => [model.x, model.foot, model.s],
      tap(x, y, t) { until = Math.min(5, Math.max(until, t + 0.7)); paint.fling(x, y, world.small * 0.14, paint.any(), true); audio.splat(); },
      update(dt, t) {
        const k = ease(clamp(t / 0.45, 0, 1)), off = ease(clamp((t - until) / 0.6, 0, 1));
        model.x = mix(from.x, goal.x, k); model.sway = 0;
        model.s = mix(mix(from.s, s, k), from.s * 0.8, off); model.foot = mix(mix(from.foot, goal.foot, k), goal.foot * 0.94, off);
        if (t > 0.55 && t < until) {
          if (!started) { started = true; call(); }
          world.shake(7);
          world.pulse('drops', world.quiet ? 0.26 : 0.1, () => { const id = Math.random() < 0.6 ? model.id : paint.any(); if (Math.random() < 0.55) paint.fling(rand(0.05, 0.95) * L.w, rand(0.05, 0.9) * L.h, world.small * rand(0.08, 0.19), id, Math.random() < 0.3); else paint.splat(rand(0, 1) * L.w, rand(0.05, 0.95) * L.h, world.small * rand(0.08, 0.16), id); });
          world.pulse('flap', 0.13, () => audio.splat());
        }
      },
      draw(g, t) {
        const on = t > 0.55 && t < until ? Math.min(1, (t - 0.55) * 5) : 0, q = Math.sin(t * (world.quiet ? 14 : 34)) * on;
        model.draw(g, { rot: q * 0.15, sx: 1 - Math.abs(q) * 0.07 });
      },
    };
  },

  bounce(world, model, { L, audio, paint, fx, call }) {
    const s = world.small * (L.tall ? 0.66 : 0.62), r = s * 0.33, floor = L.h - L.pad.bottom - r, from = { s: model.s };
    let [x, y] = model.middle, vx = 0, vy = 0, rot = 0, squash = 0, hits = 0, first = true;
    const hit = (px, py) => {
      hits++; squash = 1;
      paint.splat(px, py, world.small * rand(0.13, 0.2), BRIGHT[hits % BRIGHT.length], { face: hits % 3 === 0 });
      audio.trampoline(hits % 12); audio.splat(); world.shake(9);
      fx.stars(clamp(px, 10, L.w - 10), clamp(py, 10, L.h - 10), 5, 40);
      if (hits % 4 === 1) call();
    };
    return {
      done: t => t > 5.4,
      at: () => [x, y + model.high / 2, model.s],
      tap(px, py) { const d = Math.hypot(px - x, py - y) || 1, v = 1350 * L.u; vx = (px - x) / d * v; vy = (py - y) / d * v; first = false; squash = 1; audio.spring(hits % 9); },
      update(dt, t) {
        model.s = mix(from.s, s, ease(clamp(t / 0.35, 0, 1)));
        if (t < 0.35) { squash = -t; return; }
        if (first) { first = false; vx = (Math.random() < 0.5 ? -1 : 1) * 620 * L.u; vy = -1250 * L.u; audio.spring(3); }
        vy += 1500 * L.u * dt; x += vx * dt; y += vy * dt; rot += vx * dt / r * 0.7;
        squash *= Math.exp(-7 * dt);
        if (x < r) { x = r; vx = Math.max(420 * L.u, Math.abs(vx) * 0.96); hit(0, y); }
        if (x > L.w - r) { x = L.w - r; vx = -Math.max(420 * L.u, Math.abs(vx) * 0.96); hit(L.w, y); }
        if (y > floor) { y = floor; vy = -Math.max(1100 * L.u, Math.abs(vy) * 0.9) * (L.tall ? 1 : 0.78); hit(x, floor + r * 0.8); }
        if (y < r + L.pad.top) { y = r + L.pad.top; vy = Math.abs(vy) * 0.7; hit(x, L.pad.top); }
      },
      draw(g) { const q = Math.sin(squash * 9) * 0.22 * squash; around(g, model, x, y, model.s, rot, 1 + q, 1 - q); },
    };
  },

  // Swells with every tap, and then there are nine, in every color there is.
  pump(world, model, { L, audio, paint, fx, sparks, call }) {
    const from = model.s, crowd = [], [cx, cy0] = model.middle, { cast } = model;
    let k = 0, step = 0, burst = 0, jelly = 0, cy = cy0;
    const colors = BRIGHT.slice(0, 7);
    return {
      done: t => burst > 0 && t - burst > 3.1,
      at: () => [cx, cy + model.high / 2, model.s],
      tap(x, y, t) {
        if (!burst) { k = Math.min(1, k + 0.15); jelly = 1; audio.strain(step++ * 2); paint.fling(x, y, world.small * 0.07, model.id); return; }
        const c = crowd.slice().reverse().find(o => Math.hypot(o.x - x, o.y - o.s * 0.4 - y) < o.s * 0.6);
        if (c) { c.vy = -1050 * L.u; c.vr = rand(-9, 9); audio.spring(Math.floor(rand(0, 9))); fx.stars(x, y, 6, 36); } else { paint.splat(x, y, world.small * 0.13, paint.any(), { face: true }); audio.splat(); }
      },
      update(dt, t) {
        jelly *= Math.exp(-4 * dt);
        if (!burst) {
          k = Math.min(1, k + dt * 0.2);
          if (step < 7 && t > step * 0.5) { cast.little(colors[step]); step++; audio.strain(step * 2); jelly = 0.7; }
          model.s = from * (1 + ease(k) * 0.85); cy = mix(cy0, L.h * 0.5, ease(k));
          if (k > 0.55) world.shake(4 * k);
          if (k >= 1) {
            burst = t;
            audio.boom(); audio.raspberry(0.6); audio.splat(); world.shake(24); call();
            sparks.burst(cx, cy, 'star', world.small * 0.5);
            for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; crowd.push({ id: colors[i % 7], x: cx, y: cy, vx: Math.cos(a) * 520 * L.u, vy: (Math.sin(a) - 0.7) * 760 * L.u, rot: 0, vr: rand(-7, 7), s: world.small * rand(0.3, 0.4), hops: 0 }); paint.splat(cx + Math.cos(a) * world.small * 0.42, cy + Math.sin(a) * world.small * 0.42, world.small * rand(0.12, 0.2), colors[i % 7]); }
          }
          return;
        }
        const gone = t - burst > 2.4;
        for (const c of crowd) {
          c.vy += 1700 * L.u * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
          const floor = L.h - L.pad.bottom - 8 * L.u;
          if (c.x < c.s * 0.3 && c.vx < 0 && !gone) c.vx *= -1;
          if (c.x > L.w - c.s * 0.3 && c.vx > 0 && !gone) c.vx *= -1;
          if (c.y > floor && c.vy > 0) { c.y = floor; c.vy = -rand(480, 820) * L.u; c.rot = 0; c.vr = 0; c.vx = Math.abs(c.vx) > 60 * L.u ? Math.sign(c.vx) * rand(180, 330) * L.u * (gone ? 2.4 : 1) : rand(-300, 300); world.pulse('hop', 0.1, () => audio.puff(Math.floor(rand(0, 14)))); }
        }
        // The real one is back in the middle, dizzy and proud.
        const b = clamp((t - burst) / 0.5, 0, 1);
        model.s = from * 0.8 * (b < 1 ? b * (1.6 - 0.6 * b) : 1); cy = L.h * 0.5;
      },
      draw(g, t) {
        const w = Math.sin(t * 24) * jelly * 0.05;
        if (burst) for (const c of crowd) { const art = cast.little(c.id), { box } = cast; g.save(); g.translate(c.x, c.y); g.rotate(c.rot); g.scale(c.vx > 0 ? -1 : 1, 1); g.drawImage(art, -(box.l + box.r) / 2 * c.s, -box.b * c.s, c.s, c.s); g.restore(); }
        around(g, model, cx, cy, model.s, burst ? Math.sin(t * 6) * 0.08 : 0, 1 + w, 1 - w);
      },
    };
  },

  // Slides over the wall on its tummy and leaves a rainbow behind.
  rainbow(world, model, { L, audio, paint, fx, sparks, call }) {
    const s = world.small * (L.tall ? 0.5 : 0.48), cx = L.w / 2, cy = L.h * (L.tall ? 0.74 : 0.93), rx = L.w / 2 - s * (L.tall ? 0.3 : 0.52), ry = Math.min(L.h * (L.tall ? 0.46 : 0.6), rx * 1.35), wide = Math.min(rx * 0.62, ry * 0.5) / 6, start = { x: model.x + model.sway, foot: model.foot, s: model.s };
    const at = (a, d) => [cx - Math.cos(a) * (rx - d), cy - Math.sin(a) * (ry - d)];
    let a = 0, last = 0, jump = 0, vj = 0, spin = 0, landed = 0, x = start.x, foot = start.foot, rot = 0, flip = true;
    return {
      done: t => landed > 0 && t - landed > 1.9,
      at: () => [x, foot, model.s],
      tap(px, py) { if (jump <= 0) { vj = 700 * L.u; spin = 6.283; audio.spring(5); } fx.stars(px, py, 8, 44); sparks.firework(px, L.h, px, py, 'heart', world.small * 0.2); },
      update(dt, t) {
        spin = Math.max(0, spin - dt * 11); if (jump > 0 || vj > 0) { vj -= 2000 * L.u * dt; jump = Math.max(0, jump + vj * dt); if (!jump) vj = 0; }
        if (t < 0.5) { const k = ease(t / 0.5), [gx, gy] = at(0, 0); model.s = mix(start.s, s, k); x = mix(start.x, gx, k); foot = mix(start.foot, gy, k) - Math.sin(k * Math.PI) * L.h * 0.1; return; }
        if (!landed) {
          if (!last) { audio.slurp(0.5); call(); }
          a = Math.min(Math.PI, a + dt * (1.15 + Math.abs(Math.cos(a)) * 0.45));
          for (let q = last; q < a; q += 0.045) RAINBOW.forEach((c, i) => paint.band(...at(q - 0.012, (i + 0.5) * wide), ...at(Math.min(a, q + 0.05), (i + 0.5) * wide), wide * 1.05, c));
          last = a;
          [x, foot] = at(a, -s * 0.04);
          rot = Math.atan2(at(a + 0.02, 0)[1] - at(a - 0.02, 0)[1], at(a + 0.02, 0)[0] - at(a - 0.02, 0)[0]);
          world.pulse('slide', 0.15, () => { audio.bell(Math.round(a / Math.PI * 9)); fx.burst(x, foot, RAINBOW[Math.floor(rand(0, 6))], 16, 6); });
          if (a >= Math.PI) { landed = t; rot = 0; world.shake(12); audio.tada(); vj = 760 * L.u; for (let i = 0; i < 3; i++) world.after(i * 330, () => sparks.firework(L.w * (0.2 + i * 0.3), L.h, L.w * (0.2 + i * 0.3), L.h * rand(0.2, 0.4), ['heart', 'star', 'rings'][i], world.small * 0.3)); }
        } else { x += (cx - x) * Math.min(1, dt * 3); foot += (cy - foot) * Math.min(1, dt * 3); if (!jump && t - landed < 1.5) { vj = 520 * L.u; audio.spring(Math.floor(rand(0, 7))); flip = !flip; } }
      },
      draw(g) { const high = model.high; g.save(); g.translate(x, foot); g.rotate(rot); around(g, model, 0, -high / 2 - jump, model.s, spin, flip ? -1 : 1, 1); g.restore(); },
    };
  },
};
