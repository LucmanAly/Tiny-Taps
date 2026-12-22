// The landing party. Everybody counted aboard tumbles out again, dances with
// a space helmet on, and every touch of the sky lets off a firework, some of
// them the number itself.

import { rasterize } from '../../engine/storybook.js';
import { cycler, pick, randFloat as rand } from '../../engine/rand.js';
import { alienArt, surfaceArt } from './art.js';
import { groundAt, spots } from './layout.js';

const TUNE = [0, 2, 4, 5, 4, 2, 4, null, 1, 3, 5, 6, 5, 3, 5, null, 2, 4, 6, 7, 6, 4, 5, 4, 3, 1, 2, 3, 0, 4, 0, null];
const BEAT = 0.29;
const SHORTEST = 6.5, LONGEST = 20, QUIET_FOR = 3.2;   // seconds

export async function createParty(world, rocket, who, look, onEnd) {
  const { w, h, L, audio, fx, sparks } = world, n = rocket.p.n, y = L.surface;
  const box = L.tall ? { x0: w * 0.04, x1: w * 0.96, y0: y + h * 0.06, y1: h * 0.975 } : { x0: w * 0.4, x1: w * 0.98, y0: h * 0.4, y1: h * 0.95 };
  const ground = spots(n, box, world.small * (n === 1 ? 0.52 : n < 4 ? 0.42 : 0.32));
  if (!L.tall) {                      // beside the rocket, every foot on the round ground
    const ys = ground.spots.map(s => s.y), top = Math.min(...ys), span = Math.max(...ys) - top;
    for (const s of ground.spots) { const far = groundAt(L, s.x) + h * 0.05; s.y = far + (h * 0.955 - far) * (span ? (s.y - top) / span : 0.55); }
  }
  const craters = (L.tall ? [[0.13, 0.055], [0.88, 0.07], [0.5, 0.36]] : [[0.05, 0.3], [0.36, 0.3], [0.66, 0.39]]).slice(0, n > 12 ? 2 : 3)
    .map(([cx, cy]) => ({ x: w * cx, y: y + h * cy, r: world.small * 0.1 }));
  const [land, ...aliens] = await Promise.all([rasterize(surfaceArt(look, w, h, y, L.globe, craters), world.dpr), ...craters.map((_, i) => rasterize(alienArt(i), 1.6))]);
  const homes = craters.map((c, i) => ({ ...c, art: aliens[i], up: 0, want: 0, timer: 1.5 + i * 1.3, hop: 0 }));
  const gap = Math.max(0.17, Math.min(0.48, 4 / n));
  const nextShape = cycler(['ball', 'rings', 'heart', 'star']);
  const crew = [];
  let t = 0, out = 0, nextOut = 0.45, beat = -1, idle = 0, fired = 0, over = false, danced = 0;

  function firework(x, sky) {
    fired++;
    const digits = fired % 3 === 1, most = Math.min(world.small * (n > 9 ? 0.34 : 0.4), h * 0.15);
    const size = digits ? most * (fired === 1 ? 1 : 0.62) : world.small * 0.28, room = digits ? size * (n > 9 ? 1.3 : 0.7) : 0;
    sparks.firework(rand(0.2, 0.8) * w, y, Math.max(room, Math.min(w - room, x)), sky, digits ? n : nextShape(), size);
  }

  const self = {
    land, craters,
    get out() { return out; },
    update(dt) {
      t += dt; idle += dt;
      // Out they come, counted once more: slowly if they are few.
      nextOut -= dt;
      if (out < n && nextOut < 0) {
        const from = rocket.seat(out), to = ground.spots[out];
        rocket.aboard[out] = null;
        crew.push({ x: from.x, y: from.y, x0: from.x, y0: from.y, to, t: 0, long: 0.85, spin: pick([-1, 1]), jump: 0, turn: 0, i: out });
        out++;
        nextOut = gap;
        audio.bell(out - 1);
        if (gap > 0.36 || out === n) world.say(out);
        if (out === n) { world.shout(n, w / 2, h * 0.5, world.small * 0.5); firework(w * 0.5, h * (L.tall ? 0.17 : 0.27)); danced = t; }
      }
      const now = Math.floor(t / BEAT);
      if (now !== beat) {
        beat = now;
        const step = TUNE[beat % TUNE.length];
        if (out === n && t - danced > 0.8) { if (step !== null) audio.bell(step); if (!(beat % 2)) audio.footstep(); }
        if (out === n && !world.quiet && beat % 10 === 9) firework(rand(0.15, 0.85) * w, rand(0.1, 0.34) * h);
      }
      for (const a of crew) {
        if (a.t < a.long) {
          a.t += dt;
          const k = Math.min(1, a.t / a.long);
          a.x = a.x0 + (a.to.x - a.x0) * k;
          a.y = a.y0 + (a.to.y - a.y0) * k - Math.sin(k * Math.PI) * h * 0.16;
          a.turn = a.spin * (1 - k) * 6.283;
          a.size = ground.size * (0.4 + 0.6 * k);
          if (k === 1) { a.turn = 0; audio.pop(); fx.crumbs(a.x, a.y, look.top, 4); }
          continue;
        }
        if (a.jump) {                 // a tap sends one up like on the moon
          a.jump += dt / 1.35;
          if (a.jump >= 1) { a.jump = 0; a.turn = 0; audio.thud(); fx.crumbs(a.to.x, a.to.y, look.top, 6); }
        }
        const lift = a.jump ? Math.sin(a.jump * Math.PI) * h * 0.36 : Math.abs(Math.sin((t / BEAT / 2 + a.i * 0.5) * Math.PI / 2)) * ground.size * 0.2;
        a.x = a.to.x; a.y = a.to.y - lift;
        if (a.jump) a.turn = a.jump * 12.566 * a.spin;
      }
      for (const c of homes) {
        c.timer -= dt;
        c.hop = Math.max(0, c.hop - dt * 1.6);
        if (c.timer < 0) { c.want = c.want ? 0 : 1; c.timer = c.want ? rand(1.6, 2.6) : rand(1, 2.4); if (c.want) audio.sprout(); }
        c.up += (c.want - c.up) * (1 - Math.exp(-9 * dt));
      }
      rocket.squash = Math.max(rocket.squash, beat % 2 ? 0 : 0.12);
      if (!over && out === n && t - danced > SHORTEST - 1 && (idle > QUIET_FOR || t > LONGEST + n * gap)) self.end();
    },
    end() { if (over) return; over = true; onEnd(); },
    touch(x, y0) {
      idle = 0;
      const who1 = [...crew].reverse().find(a => Math.abs(a.x - x) < ground.size * 0.52 && y0 > a.y - ground.size * 1.12 && y0 < a.y + ground.size * 0.15);
      if (who1) {
        if (!who1.jump && who1.t >= who1.long) { who1.jump = 0.001; audio.boing(); world.cry(who); fx.hearts(who1.x, who1.y - ground.size * 0.5, 3); }
        else fx.stars(x, y0, 4, 20);
        return;
      }
      const c = homes.find(o => Math.hypot(o.x - x, (o.y - o.r * 0.7) - y0) < o.r * 1.5);
      if (c) { c.want = 1; c.timer = 2.2; c.hop = 1; audio.giggle(); fx.stars(c.x, c.y - c.r, 6, c.r); return; }
      if (rocket.hit(x, y0, 8)) {
        // The rocket is ready for the next number once everybody has danced.
        rocket.squash = 1; audio.honk();
        if (out === n && t - danced > 4) self.end();
        return;
      }
      if (y0 > L.surface + h * 0.02) { audio.thud(); fx.crumbs(x, y0, look.spot, 8); fx.stars(x, y0, 3, 24); }
      firework(x, Math.min(y0, L.surface - h * 0.12));
    },
    drawBack(g) { if (land) g.drawImage(land.canvas, 0, 0, w, h); },
    drawFront(g) {
      for (const c of homes) {
        if (!c.art || c.up < 0.03) continue;
        const [vx, , vw, vh] = c.art.vb, k = c.r * 1.75 / vw, up = c.up + Math.sin(c.hop * Math.PI) * 0.5;
        g.save();
        g.beginPath(); g.rect(c.x - c.r * 2, c.y - h, c.r * 4, h); g.ellipse(c.x, c.y, c.r * 0.88, c.r * 0.27, 0, 0, 7); g.clip();
        g.translate(c.x, c.y + c.r * 0.14 + vh * k * (1 - up));
        g.rotate(Math.sin(t * 5 + c.x) * 0.09);
        g.drawImage(c.art.canvas, vx * k, -140 * k, vw * k, vh * k);
        g.restore();
      }
      for (const a of [...crew].sort((p, q) => p.to.y - q.to.y)) {
        g.save();
        g.translate(a.x, a.y - (a.size || ground.size) * 0.5);
        g.rotate(a.turn + (a.jump ? 0 : Math.sin(t / BEAT * Math.PI / 2 + a.i) * 0.07));
        world.astronaut(g, who, 0, (a.size || ground.size) * 0.5, a.size || ground.size);
        g.restore();
      }
    },
    look: () => ({ crew: crew.map(a => ({ x: a.x, y: a.y - ground.size * 0.5, landed: a.t >= a.long })) }),
  };
  return self;
}
