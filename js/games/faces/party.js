// The end of the show: the animals want a silly face too. They come up on the
// stage and the three faces spit funny glasses, noses and hats at them, one for
// every touch. When all of them look silly there is a photograph.

import { put } from '../../engine/cutouts.js';
import { pick, randFloat as rand } from '../../engine/rand.js';
import { drawSteps } from './art.js';
import { outfit } from './cast.js';
import { dress } from './crowd.js';
import { createFace } from './face.js';
import { drawPart, feeling, PART } from './parts.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createParty(world, fans, saved, api) {
  const { L, audio, fx, sparks } = world, { w, h, u, small, tall, pad } = L;
  // On steps: two, one and two on a tall screen; two and three on a wide one.
  const top = L.frames[0].y + L.frames[0].s / 2, low = tall ? L.floor + 6 * u : h - pad.bottom - 58 * u, s = Math.min(w * (tall ? 0.56 : 0.25), (low - top) * (tall ? 0.4 : 0.6)), rise = tall ? (low - top - s) / 2 : s * 0.6;
  const steps = tall ? [low - rise * 2, low - rise] : [low - rise], side = tall ? clamp(s * 0.5 / w, 0.24, 0.3) : 0;
  const spots = tall ? [[side, steps[0]], [1 - side, steps[0]], [side, low], [1 - side, low], [0.5, steps[1]]] : [[0.32, steps[0]], [0.68, steps[0]], [0.14, low], [0.86, low], [0.5, low + 6 * u]];
  const guests = fans.map((o, i) => { const [a, foot] = spots[i]; return { fan: o.fan, pic: o.pic, x: a * w, foot, flip: a < 0.4, worn: [], todo: outfit(), hop: 0, vhop: 0, in: 0, wait: i * 0.14, rock: 0, turn: 0 }; });
  const faces = saved.map((f, i) => { const face = createFace(world, f), k = tall ? Math.min(w / 3 / 178, (h - low) / 168) : 0.5 * u; Object.assign(face, { x: w * [0.18, 0.5, 0.82][i], y: h - pad.bottom - (tall ? 66 : 38) * k, s: k, limbs: 0, up: 0 }); return face; });
  let state = 'dress', t = 0, idle = 0, fly = [], flash = 0, next = 0;

  function spit(guest) {
    const id = guest.todo.shift();
    if (!id) return false;
    const face = faces[next++ % faces.length], [x0, y0] = face.toScreen(100, 150);
    face.wide = 1.5; face.jelly(6); audio.puff(next); audio.pop();
    world.after(180, () => { face.wide = 0; });
    fly.push({ id, guest, x0, y0, t: 0, x: x0, y: y0, rot: 0 });
    return true;
  }
  const head = o => [o.x + (o.flip ? -1 : 1) * (o.fan.eyes[0] - (o.pic.box.l + o.pic.box.r) / 2) * s, o.foot - (o.pic.box.b - o.fan.eyes[1]) * s - o.hop];

  return {
    get done() { return state === 'photo' && t > 3.4; },
    get state() { return state; },
    get guests() { return guests; },
    // Any touch helps: the animal under the finger, or the nearest one left.
    down(x, y) {
      idle = 0;
      if (state === 'photo') { audio.pop(); fx.burst(x, y, '#ffd54a', 26 * u, 9); guests.forEach(o => { if (Math.hypot(o.x - x, o.foot - s / 2 - y) < s * 0.6 && !o.hop) o.vhop = 700 * u; }); return; }
      const near = o => { const [a, b] = head(o); return Math.min(Math.hypot(a - x, b - y), Math.hypot(o.x - x, o.foot - s * 0.45 - y)); };
      const under = guests.slice().sort((a, b) => near(a) - near(b)), hit = under[0];
      if (near(hit) < s * 0.5 && !hit.todo.length) { hit.vhop = hit.hop ? hit.vhop : 620 * u; hit.worn.forEach(q => { q.react = 1; }); api.call(hit.fan); fx.hearts(x, y, 4); return; }
      const goal = under.find(o => o.todo.length);
      if (goal) spit(goal); else audio.giggle();
      fx.stars(x, y, 5, 24);
    },
    help() { const o = guests.find(q => q.todo.length); if (o) { o.vhop = 480 * u; api.call(o.fan); } },
    update(dt) {
      t += dt; idle += dt; flash = Math.max(0, flash - dt * 2.2);
      if (idle > 3.4 && state === 'dress') { idle = 2.2; const o = guests.find(q => q.todo.length); if (o) spit(o); }
      for (const o of guests) {
        o.wait -= dt;
        if (o.wait < 0 && o.in < 1) { if (!o.in) audio.spring(guests.indexOf(o) * 2); o.in = Math.min(1, o.in + dt * 2.6); }
        if (o.hop > 0 || o.vhop > 0) { o.vhop -= 2300 * u * dt; o.hop += o.vhop * dt; if (o.hop <= 0) o.hop = o.vhop = 0; }
        else if (state === 'photo' && t < 3) o.vhop = rand(420, 760) * u;
        o.rock = Math.max(0, o.rock - dt * 1.5);
        for (const q of o.worn) { q.react = Math.max(0, q.react - dt * 1.2); q.grow = Math.min(1, q.grow + dt * 7); }
      }
      for (const f of faces) { f.up = Math.min(1, f.up + dt * 2); f.look = fly.length ? [fly[0].x, fly[0].y] : null; f.rot = Math.sin(world.time * 3 + f.x) * 0.08; f.update(dt); }
      for (const f of fly) {
        f.t += dt; const k = Math.min(1, f.t / 0.34), [x, y] = head(f.guest); f.x = f.x0 + (x - f.x0) * k; f.y = f.y0 + (y - f.y0) * k - Math.sin(k * 3.1416) * 60 * u; f.rot = k * 9.42;
        if (k < 1) continue;
        const o = f.guest; o.worn.push({ id: f.id, react: 1, grow: 0.3 }); o.rock = 1; o.vhop = 420 * u;
        audio.slap(); world.shake(7); fx.burst(x, y, '#ffffff', 34 * u, 10);
        if (!o.todo.length) { api.call(o.fan); fx.hearts(x, y, 6); pick(faces).laugh(0.8); } else audio.giggle();
      }
      fly = fly.filter(f => f.t < 0.34);
      if (state === 'dress' && !fly.length && guests.every(o => !o.todo.length)) {
        state = 'photo'; t = 0; faces.forEach(f => { f.laugh(2.6); f.pop = 1; });
        api.laugh(pick(faces)); api.photo();
        for (let i = 0; i < 7; i++) world.after(i * 330, () => sparks.firework(w * rand(0.2, 0.8), h, w * rand(0.12, 0.88), h * rand(0.12, 0.45), pick(['star', 'heart', 'rings', 'ball']), small * rand(0.24, 0.36)));
        world.after(900, () => { audio.shutter(); if (!world.quiet) flash = 0.85; });
      }
    },
    draw(g) {
      steps.forEach((y, i) => drawSteps(g, L, world.show, y, low - 4 * u, steps.length - 1 - i));
      for (const o of guests.slice().sort((a, b) => a.foot - b.foot)) {
        if (o.in <= 0) continue;
        const k = o.in, y = o.foot - o.hop + (1 - k) ** 2 * h * 0.7, q = o.rock * Math.sin(world.time * 30) * 0.08, sq = o.hop ? 1.03 : 1 + Math.sin(world.time * 5 + o.x) * 0.014;
        g.save(); g.translate(o.x, y); g.rotate(q); g.scale(2 - sq, sq);
        g.fillStyle = 'rgba(40, 20, 60, 0.2)'; g.beginPath(); g.ellipse(0, o.hop, s * 0.36, s * 0.05, 0, 0, 7); g.fill();
        const top = -(o.pic.box.b - o.pic.box.t) * s;
        dress(g, o.fan, o.pic.box, o.worn, 0, top, s, o.flip, world.time, true);
        put(g, o.pic.big, o.pic.box, 0, 0, s, { flip: o.flip, foot: true });
        dress(g, o.fan, o.pic.box, o.worn, 0, top, s, o.flip, world.time);
        g.restore();
      }
      for (const f of faces) { const y = f.y; f.y = y + (1 - clamp(f.up, 0, 1)) * 160 * u; f.draw(g); f.y = y; }
      for (const f of fly) drawPart(g, PART.get(f.id), f.x, f.y, 84 * u, feeling({ t: world.time }), f.rot);
    },
    over(g) { if (flash > 0) { g.fillStyle = `rgba(255, 255, 255, ${flash})`; g.fillRect(0, 0, w, h); } },
    look: () => ({ state, left: guests.filter(o => o.todo.length).map(o => [Math.round(o.x), Math.round(o.foot - s * 0.5)]) }),
  };
}
