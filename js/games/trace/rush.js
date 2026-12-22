// The slide is whole and everybody wants a go: one after another they shoot
// along the same lines the finger drew, in the same order, leap from stroke to
// stroke and fly off the end. A finger on the slide is a dam: they pile up
// behind it until it lets go.

import { pick, randFloat as rand } from '../../engine/rand.js';
import { nearest } from './path.js';
import { drawRider } from './rider.js';

export function createRush(world, api) {
  const { L, water, audio } = world, { u, w, h } = L, { slide } = api, last = slide.strokes.length - 1;
  const LONG = 10;   // after so many seconds nobody new comes and nothing holds them back
  const base = Math.max(250, Math.min(620, slide.total / 1.5)), runners = [], most = world.quiet ? 6 : 9;
  let t = 0, next = 0.05, sent = 0, extra = 0, dam = null, tide = 0, combo = 0, idle = 0;
  audio.toot(); audio.whoosh(); slide.kick(1); slide.flow = 2;

  function send(boost = 1) {
    const r = api.guest(L.rider * rand(0.78, 0.95));
    if (!r) return;
    runners.push({ r, i: 0, len: 0, v: base * boost, state: 'slide', t: 0 }); sent++;
  }
  function burst() {
    if (!dam) return;
    const p = slide.at(dam.i, dam.len), n = runners.filter(q => q.held).length;
    runners.forEach(q => { if (q.held) { q.held = false; q.v = base * rand(1.7, 2.2); } });
    slide.bulges = []; slide.kick(1.3);
    if (n) { audio.boom(); audio.turbo(); world.shake(10 + n * 3); water.spray(p.x, p.y, 0, -700 * u, 26, 3, 6); world.sparks.smoke(p.x, p.y, 5, { size: 30 * u, ttl: 0.7 }); water.soak(2 + n); }
    dam = null;
  }
  function block(f) {
    if (t > LONG) return false;
    let best = null;
    slide.strokes.forEach((s, i) => { const [len, d] = nearest(s, f.x, f.y); if (d < slide.wide * 1.1 && (!best || d < best.d)) best = { i, len, d }; });
    if (best && (!dam || dam.f === f)) { dam = { ...best, f, t: dam ? dam.t : 0 }; return true; }
    if (dam && dam.f === f) burst();
    return false;
  }
  const self = {
    done: false, runners,
    // True if the finger is on the slide; anywhere else is the park's business.
    down(f) { idle = 0; if (block(f)) { audio.squeak(); return true; } if (t < LONG && extra++ < 9) { send(1.35); audio.spring(extra % 5); } return false; },
    move(f) { if (dam && dam.f === f) block(f); },
    up(f) { if (dam && dam.f === f) burst(); },
    help() {},
    look: () => ({ state: 'rush', sent, runners: runners.length, dam: !!dam }),
    update(dt) {
      t += dt; idle += dt;
      if (sent < most + extra && t < LONG - 1 && !dam && (next -= dt) <= 0) { next = rand(0.3, 0.5); send(rand(0.9, 1.15)); }
      if (dam && t > LONG) burst();
      if (dam) {
        dam.t += dt; const p = slide.at(dam.i, dam.len), held = runners.filter(q => q.held).length;
        slide.bulges = [{ i: dam.i, len: Math.max(0, dam.len - 14), r: Math.min(1, dam.t * 0.8) * slide.wide * 0.5 + Math.sin(world.time * 40) * 1.5 * u }];
        world.pulse('leak', 0.05, () => { const a = rand(0, 6.283); water.spray(p.x, p.y, Math.cos(a) * 430 * u, Math.sin(a) * 430 * u - 120 * u, 2, 0.3, 4); });
        world.pulse('strain', 0.22, () => { audio.strain(Math.min(12, dam.t * 5)); audio.hose(); });
        world.shake(held + dam.t * 3);
        if (dam.t > 2.4) burst();
      }
      // The one in front first, so that nobody runs into anybody.
      let queue = 0;
      runners.sort((a, b) => b.i - a.i || b.len - a.len);
      for (const q of runners) {
        const { r } = q; q.t += dt;
        if (q.state === 'slide') {
          const s = slide.strokes[q.i];
          let to = q.len + q.v * dt;
          if (dam && (q.i < dam.i || (q.i === dam.i && q.len <= dam.len))) { const stop = q.i === dam.i ? dam.len - 26 - queue * 20 : 1e9; if (to > stop) { to = Math.max(q.len - 200 * dt, Math.min(q.len, stop)); q.held = true; queue++; } }
          q.v += (base - q.v) * dt * 0.9; q.len = Math.max(0, to);
          const p = slide.at(q.i, Math.min(q.len, s.total)); r.x = p.x; r.y = p.y - slide.wide * 0.12;
          const a = Math.atan2(Math.sin(p.a), Math.cos(p.a)); r.rot += ((Math.cos(a) < 0 ? -1 : 1) * Math.sin(a) * 0.55 + Math.sin(world.time * 22 + r.phase) * 0.06 - r.rot) * (1 - Math.exp(-14 * dt)); r.flip = Math.cos(a) > 0;
          if (q.held) r.rot += Math.sin(world.time * 40 + r.phase) * 0.12;
          world.pulse(`r${r.phase}`, 0.07, () => water.spray(p.x, p.y, -Math.cos(p.a) * 260 * u, -Math.sin(p.a) * 260 * u - 150 * u, 2, 0.6, 3.6));
          if (q.len >= s.total) {
            if (q.i < last) { const a1 = slide.at(q.i + 1, 0); Object.assign(q, { state: 'jump', t: 0, x: r.x, y: r.y, to: a1, dur: 0.24 + Math.hypot(a1.x - r.x, a1.y - r.y) / (1500 * u) }); if (combo++ % 2) audio.boing(); } else { q.state = 'out'; api.shoot(r, p.a, Math.random() < 0.34 && !world.quiet); }
          }
        } else if (q.state === 'jump') {
          const k = Math.min(1, q.t / q.dur), top = 70 * u + Math.abs(q.to.y - q.y) * 0.25;
          r.x = q.x + (q.to.x - q.x) * k; r.y = q.y + (q.to.y - slide.wide * 0.12 - q.y) * k - Math.sin(k * Math.PI) * top; r.rot = k * 6.283 * (r.flip ? 1 : -1);
          if (k >= 1) { q.state = 'slide'; q.i++; q.len = 0; q.held = false; r.rot = 0; water.spray(q.to.x, q.to.y, 0, -330 * u, 5, 0.9, 4); }
        }
      }
      for (let i = runners.length; i--;) if (runners[i].state === 'out') runners.splice(i, 1);
      if (t > 1.6 && Math.floor(t * 1.4) !== tide) { tide = Math.floor(t * 1.4); if (t < 7) slide.kick(0.35); }
      if ((sent >= most || t > LONG) && !runners.length && t > 2.5 && (idle > 0.5 || t > LONG)) { self.done = true; slide.flow = 1; slide.bulges = []; }
    },
    draw(g) { for (const q of [...runners].sort((a, b) => a.r.y - b.r.y)) drawRider(g, q.r, u); },
  };
  api.cheer(pick([0, 1]));
  return self;
}
