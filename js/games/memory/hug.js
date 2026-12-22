// Two of a kind have found each other: they leap out of their boxes, grow as
// big as the screen, bump bellies, whirl around each other and hop back.

import { randFloat as rand } from '../../engine/rand.js';
import { cutout, stand } from './boxes.js';

const ease = k => k * k * (3 - 2 * k);
const LEAP = 0.42, WHIRL = 1.15, BACK = 0.42;

export function createHug(world, boxes, a, b, { step, back }) {
  const { audio, fx, sparks, L } = world, [l, r] = a.x <= b.x ? [a, b] : [b, a];
  const big = Math.min(L.w * 0.56, L.h * 0.56), cx = L.w / 2, floor = L.h * (L.tall ? 0.6 : 0.88);
  const from = [l, r].map(o => boxes.middle(o));
  const size = [l, r].map(o => big * (l.small === r.small ? 1 : o.small ? 0.6 : 1.12));
  const art = [l, r].map(o => o.art);
  // Sharp ones for up close, as soon as they are painted; a shadow turns real.
  [l, r].forEach((o, i) => cutout(o.who, size[i], world.dpr).then(c => { if (c) art[i] = c; }));
  let t = 0, bumped = false, over = false;
  const notes = [0, 0, 0];

  return {
    a, b,
    get over() { return over; },
    // Tickled while they whirl.
    touched(x, y) { return t > LEAP * 0.7 && t < LEAP + WHIRL && Math.abs(x - cx) < big * 0.75 && Math.abs(y - (floor - big * 0.5)) < big * 0.65; },
    update(dt) {
      t += dt;
      if (!bumped && t >= LEAP) {
        bumped = true;
        const y = floor - big * 0.5;
        world.shake(15 + step * 2);
        audio.boom(); audio.chime(); audio.giggle();
        fx.burst(cx, y, '#ff6f8f', big * 0.42, 16);
        fx.hearts(cx, y, 10 + step * 2);
        sparks.burst(cx, y, step % 2 ? 'star' : 'heart', big * (0.62 + step * 0.06));
        world.feast(cx, y, 7 + step * 4);
        world.cloth.poke(cx, 26 * L.u);
      }
      const w = t - LEAP;
      if (w > 0 && w < WHIRL) { const n = Math.floor(w / 0.2); if (!notes[n]) { notes[n] = 1; audio.bell(n + step); } }
      if (t >= LEAP + WHIRL + BACK && !over) { over = true; back(); }
    },
    draw(g) {
      const spots = [l, r].map((o, i) => {
        const side = i ? 1 : -1, near = big * 0.33;
        if (t < LEAP) {
          const k = ease(Math.min(1, t / LEAP)), to = { x: cx + side * near, y: floor - size[i] * 0.5 };
          return { x: from[i].x + (to.x - from[i].x) * k, y: from[i].y + (to.y - from[i].y) * k - Math.sin(k * Math.PI) * L.h * 0.16, s: o.size + (size[i] - o.size) * k, rot: side * (1 - k) * 0.5, z: 0, flip: i ? 1 : -1, sq: 0 };
        }
        const w = t - LEAP;
        if (w < WHIRL) {
          const a = (i ? 0 : Math.PI) + (world.quiet ? 0 : ease(w / WHIRL) * Math.PI * 4), depth = Math.sin(a);
          return { x: cx + Math.cos(a) * near, y: floor - size[i] * 0.5 - Math.abs(Math.sin(w * 9)) * big * 0.06, s: size[i] * (1 + depth * 0.14), rot: Math.sin(w * 9 + i) * 0.08, z: depth, flip: Math.cos(a) > 0 ? 1 : -1, sq: Math.exp(-w * 7) * Math.cos(w * 26) * 0.3 };
        }
        const k = ease(Math.min(1, (w - WHIRL) / BACK)), home = { x: o.x, y: boxes.foot(o) - o.size * 0.5 };
        return { x: cx + side * near + (home.x - cx - side * near) * k, y: floor - size[i] * 0.5 + (home.y - floor + size[i] * 0.5) * k - Math.sin(k * Math.PI) * L.h * 0.14, s: size[i] + (o.size - size[i]) * k, rot: side * Math.sin(k * Math.PI) * 0.4, z: 0, flip: i ? 1 : k > 0.7 ? 1 : -1, sq: 0 };
      });
      const shine = t > LEAP ? Math.min(1, (t - LEAP) * 6) * Math.min(1, Math.max(0, (LEAP + WHIRL + 0.1 - t) * 6)) : 0;
      if (shine > 0) {
        // Rays behind the happy pair.
        g.save(); g.translate(cx, floor - big * 0.5); g.rotate(world.time * (world.quiet ? 0 : 0.9)); g.globalAlpha = shine;
        const glow = g.createRadialGradient(0, 0, big * 0.1, 0, 0, big * 1.15);
        glow.addColorStop(0, '#fffbe0'); glow.addColorStop(0.45, '#ffeb8fdd'); glow.addColorStop(1, '#ffe27000');
        g.fillStyle = glow;
        g.beginPath();
        for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283, R = big * (i % 2 ? 1.15 : 0.95); g.moveTo(0, 0); g.lineTo(Math.cos(q - 0.15) * R, Math.sin(q - 0.15) * R); g.lineTo(Math.cos(q + 0.15) * R, Math.sin(q + 0.15) * R); g.closePath(); }
        g.fill(); g.restore();
      }
      for (const i of spots[0].z <= spots[1].z ? [0, 1] : [1, 0]) {
        const p = spots[i];
        stand(g, art[i], p.x, p.y + p.s * 0.5, p.s, { rot: p.rot, sx: p.flip * (1 - p.sq), sy: 1 + p.sq, pivot: 0.5 });
      }
    },
    tickle(x, y) { fx.hearts(x, y, 5); world.feast(x, y, 3); audio.squeak(); audio.bell(Math.floor(rand(0, 9))); },
  };
}
