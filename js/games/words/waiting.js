// Words waiting over the fair, each hanging from three balloons. The one that
// was asked for comes to life (acts.js); any other one says who it is and
// leaves in a silly way.

import { pick, randFloat as rand } from '../../engine/rand.js';
import { BALLOONS } from './art.js';
import { put } from '../../engine/cutouts.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createWaiting(world, art, pics, places) {
  const { audio, fx } = world;
  const list = pics.map((pic, i) => ({
    i, pic, card: pic.card, home: places[i], s: places[i].s, x: places[i].x + rand(-40, 40), y: world.h + places[i].s * (0.8 + i * 0.5), vx: 0, vy: 0, rot: 0, vrot: rand(-1, 1), t: rand(0, 6), wait: i * 0.13,
    state: 'up', how: '', clock: 0, colors: [0, 1, 2].map(() => Math.floor(rand(0, BALLOONS.length))), pull: 0, big: 1, line: 0,
  }));

  const self = {
    list,
    ready: () => list.every(o => o.state !== 'up' || Math.abs(o.y - o.home.y) < o.s * 0.3),
    at(x, y) {
      let best = null, least = 1;
      for (const o of list) {
        if (o.state !== 'up') continue;
        // Small fingers aim at where a rising word just was: that counts too.
        const bx = o.vx * 0.25, by = o.vy * 0.25, k = clamp(((o.x - x) * bx + (o.y - y) * by) / (bx * bx + by * by || 1), 0, 1), px = x - o.x + bx * k, py = y - o.y + by * k;
        const d = Math.min(Math.hypot(px, py) / (o.s * 0.62), Math.hypot(px, py + o.s * 0.66) / (o.s * 0.42));
        if (d < least) { least = d; best = o; }
      }
      return best;
    },
    // The right one: its balloons burst one after the other.
    pop(o) {
      o.state = 'gone';
      [0, 1, 2].forEach(i => world.after(i * 70, () => { const [x, y] = knot(o, i); audio.pop(); fx.burst(x, y, BALLOONS[o.colors[i]], o.s * 0.2, 10); }));
    },
    // Everybody else gets out of the way, head over heels.
    scatter(from) { for (const o of list) if (o.state === 'up') { o.state = 'off'; o.vx = Math.sign(o.x - from.x || rand(-1, 1)) * world.w * rand(1, 1.6); o.vy = -world.h * rand(0.2, 0.7); o.vrot = rand(-9, 9); } },
    // Not the one: a balloon lets go, it drops like a yo-yo, or it takes off.
    silly(o, how = pick(['pfft', 'yoyo', 'whirl'])) { o.state = 'silly'; o.how = how; o.clock = 0; o.x0 = o.x; o.y0 = o.y; o.hits = 0; if (how === 'pfft') { audio.raspberry(1.3, 0.16); } else if (how === 'yoyo') audio.plummet(0.35); else audio.chopChop(); },
    wiggle(o) { o.vrot += 7; o.line = 1; },
    update(dt) {
      for (const o of list) {
        o.t += dt;
        if (o.state === 'gone') continue;
        if ((o.wait -= dt) > 0) continue;
        o.line = Math.max(0, o.line - dt * 0.8);
        if (o.state === 'up') {
          const hx = o.home.x + Math.sin(o.t * 0.9) * o.s * 0.05, hy = o.home.y + Math.sin(o.t * 1.5) * o.s * 0.05;
          o.vx += ((hx - o.x) * 22 - o.vx * 5) * dt; o.vy += ((hy - o.y) * 22 - o.vy * 5.6) * dt;
          o.vrot += (-o.rot * 40 - o.vrot * 3.2) * dt;
          o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vrot * dt;
        } else if (o.state === 'off') {
          o.vy += world.h * 0.3 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vrot * dt;
          if (o.x < -o.s || o.x > world.w + o.s || o.y < -o.s * 1.4) o.state = 'gone';
        } else fool(o, dt);
      }
    },
    draw(g) {
      for (const o of list) {
        if (o.state === 'gone') continue;
        const s = o.s * o.big, flat = o.how === 'pfft' ? Math.max(0.18, 1 - o.clock / 1.3) : 1;
        g.save();
        g.translate(o.x, o.y); g.rotate(o.rot * 0.6 + (o.state === 'off' ? o.rot : 0));
        g.lineWidth = Math.max(1.6, s * 0.012); g.strokeStyle = 'rgba(80, 60, 90, 0.75)';
        for (const i of [0, 2, 1]) {
          const [bx, by, turn] = SPOT[i], x = bx * s + Math.sin(o.t * 1.7 + i) * s * 0.012, y = (by - o.pull) * s;
          g.beginPath(); g.moveTo(x, y + s * 0.18); g.quadraticCurveTo(x * 0.4, -s * 0.42, 0, -s * 0.3); g.stroke();
          const a = art[o.colors[i]];
          if (a) { g.save(); g.translate(x, y); g.rotate(turn); const q = s * 0.46 * (i === 1 ? flat : 1) / 84; g.scale(q, q); g.drawImage(a.canvas, ...a.vb); g.restore(); }
        }
        if (o.line) { g.globalAlpha = Math.min(1, o.line * 1.6) * 0.7; g.fillStyle = '#fff6b8'; g.beginPath(); g.arc(0, 0, s * (0.55 + 0.06 * Math.sin(o.t * 10)), 0, 7); g.fill(); g.globalAlpha = 1; }
        put(g, o.pic.big, o.pic.box, 0, 0, s, { rot: o.rot * 0.7, sx: 1 + o.pull * 0.1 });
        g.restore();
      }
    },
  };
  const SPOT = [[-0.21, -0.6, -0.24], [0, -0.68, 0], [0.21, -0.6, 0.24]];
  const knot = (o, i) => [o.x + SPOT[i][0] * o.s, o.y + SPOT[i][1] * o.s];

  function fool(o, dt) {
    const { w, h, small } = world, a = o.clock += dt;
    if (o.how === 'pfft') {
      // Around the whole screen, blowing raspberries, and out at the top.
      const k = a / 1.35, turn = k * 11 + o.i;
      if (k < 1) {
        const tx = w * (0.5 + 0.4 * Math.sin(turn * 0.9)), ty = h * (0.45 + 0.3 * Math.sin(turn * 1.35 + 1));
        o.x += (tx - o.x) * Math.min(1, dt * 7); o.y += (ty - o.y) * Math.min(1, dt * 7); o.rot += dt * 13; o.big = 1 - k * 0.35;
        if (Math.random() < 0.5) world.sparks.smoke(o.x, o.y - o.s * 0.3, 1, { spread: 0.1, size: small * 0.04, ttl: 0.5 });
      } else { o.vy = -h * 1.5; o.y += o.vy * dt; o.rot += dt * 9; }
    } else if (o.how === 'yoyo') {
      // Down on a rubber band, splat on the grass, and far too high up again.
      if (a < 0.38) { const k = a / 0.38; o.y = o.y0 + (world.L.rail - o.s * 0.4 - o.y0) * k * k; o.pull = k * (world.L.rail - o.y0) / o.s * 0.75; }
      else if (a < 0.62) { if (!o.hits) { o.hits = 1; audio.thud(); audio.giggle(); world.shake(12); fx.stars(o.x, world.L.rail, 12, 60); } o.pull += Math.sin(a * 40) * 0.01; o.vy = -h * 0.2; }
      else { if (o.hits === 1) { o.hits = 2; audio.trampoline(5); audio.whoosh(); } o.vy -= h * 6 * dt; o.y += o.vy * dt; o.pull = Math.max(0, o.pull - dt * 6); o.rot += dt * 8; }
    } else {
      // The balloons turn into a propeller.
      o.rot = Math.sin(a * 46) * 0.25; o.x = o.x0 + Math.sin(a * 6) * o.s * 0.3;
      o.y = o.y0 + (a < 0.45 ? a * o.s * 0.5 : -((a - 0.45) ** 2) * h * 1.5);
      o.big = 1 + Math.sin(a * 23) * 0.04;
      if (Math.random() < 0.2) fx.stars(o.x, o.y - o.s * 0.6, 1, 40);
    }
    if (a > 0.9 && (o.y < -o.s * 1.2 || a > 4)) o.state = 'gone';
    o.x = clamp(o.x, -o.s, w + o.s);
  }
  return self;
}
