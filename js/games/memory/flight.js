// Everybody has found everybody, so the blanket shows what it can do: it
// throws the whole picnic into the air, higher every time, until they bump
// into the moon. Then they fall all the way back, into the cake.

import { pick, randFloat as rand } from '../../engine/rand.js';
import { RAINBOW } from '../../engine/sparks.js';
import { stand } from './boxes.js';
import { MOON } from './sky.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createFlight(world, boxes, sky, { cake, splat }) {
  const { audio, fx, sparks, L } = world, { h, u } = L;
  const jumps = world.quiet ? [0.1, 0.14, 0.18] : [0.5, 1.15, 2.05], moonward = !world.quiet;
  const middle = L.top + (L.bottom - L.top) * 0.55;
  // They all come to the middle of the blanket as they jump.
  const riders = boxes.list.map((b, i) => ({
    who: b.who, art: b.art, size: b.size, x: b.x, y: boxes.foot(b), i, lag: rand(0, 0.1), mul: rand(0.86, 1.08), rot: 0, turns: 1, extra: 0, want: 0, up: 0,
    slot: L.mid + ((i + 0.5) / boxes.list.length - 0.5) * L.w * 0.74, low: middle + (i % 3 - 1) * (L.bottom - L.top) * 0.16, vy: 0,
  }));
  const tight = Math.min(1, Math.sqrt(4 / riders.length) * 1.1);
  let phase = 'jump', n = 0, t = 0, taps = 0, H = jumps[0] * h, T = 0.95, cam = 0, step = 0, passed = 0, done = false, bonked = false, onCake = false;
  // At the top the moon fills the upper part of the screen and they all touch it.
  const peak = MOON * h - L.top + sky.moon.r * 1.15, top = peak + middle - sky.moon.r * 2.15 - L.s * 0.7;
  const long = () => 0.62 + Math.sqrt(H / h) * 0.86;
  const gone = new Set();

  function launch() {
    T = long();
    for (const r of riders) { r.turns = world.quiet ? 0 : pick([1, -1, 1, 2, -1]) * (n ? 1 : pick([0, 1])); r.lag = rand(0, 0.1); world.cloth.poke(r.x, (18 + n * 13) * u / Math.sqrt(riders.length) * 1.7, 0.1); }
    audio.trampoline(n * 2 + Math.min(taps, 5) * 0.5);
    audio.giggle();
    world.shake(6 + n * 4);
    fx.stars(L.mid, middle, 10, L.w * 0.35);
    world.feast(L.mid, middle, 5 + n * 3);
  }
  function hitMoon() {
    bonked = true;
    sky.moon.squash = 1; sky.moon.mood = 'laugh';
    world.shake(22);
    audio.boom(); audio.boing(); audio.giggle(); audio.shimmer(880);
    const y = sky.moon.y(cam) + sky.moon.r;
    fx.burst(L.w / 2, y, '#ffe36a', L.small * 0.2, 18);
    world.after(170, () => { sparks.burst(L.w * 0.16, h * 0.5, 'star', L.small * 0.24); sparks.burst(L.w * 0.84, h * 0.46, 'heart', L.small * 0.22); });
    fx.stars(L.w / 2, y, 16, L.w * 0.4);
    world.feast(L.w / 2, y, 14, cam, 6);         // cheese, of course
  }

  launch();
  return {
    get cam() { return cam; },
    get cake() { return onCake || !moonward; },
    look: () => ({ phase, n, up: Math.round(cam), taps, bonked }),
    // A tap in the air: a somersault, a treat, and more power for the next jump.
    tap(x, y) {
      taps++;
      audio.bell(step++ % 14);
      for (const r of riders) if (!world.quiet) r.want += Math.PI * 2 * (r.i % 2 ? 1 : -1);
      if (cam > h * 0.5 || taps % 3 === 0) sparks.burst(x, y, pick(['star', 'heart', 'rings', 'circle']), L.small * 0.2);
      fx.stars(x, y, 6, 34 * u);
      world.feast(x, y, 2, cam);
    },
    update(dt) {
      t += dt;
      let height = 0;
      if (phase === 'jump') {
        const s = clamp(t / T, 0, 1);
        height = 4 * H * s * (1 - s);
        for (const r of riders) {
          const q = clamp((t - r.lag) / T, 0, 1), was = r.up;
          r.up = 4 * H * r.mul * q * (1 - q);
          r.vy = (r.up - was) / Math.max(dt, 0.001);
          r.x += (r.slot - r.x) * (1 - Math.exp(-3 * dt)); r.y += (r.low - r.y) * (1 - Math.exp(-3 * dt));
          r.rot = q * r.turns * Math.PI * 2;
          r.sq = q <= 0 || q >= 1 ? 0.2 : 0;
        }
        if (t >= T + 0.1) {
          n++; t = 0;
          if (n < jumps.length) { H = jumps[n] * h * (1 + Math.min(taps, 6) * 0.06); launch(); }
          else if (moonward) { phase = 'moon'; T = 1.9; launch(); T = 1.9; audio.whoosh(); sky.moon.mood = 'smile'; }
          else { phase = 'fall'; T = 0.1; }
        }
      } else if (phase === 'moon') {
        const s = clamp(t / T, 0, 1);
        height = top * (1 - (1 - s) ** 1.8);
        for (const r of riders) {
          const was = r.up;
          r.up = height; r.vy = (r.up - was) / Math.max(dt, 0.001);
          r.x += (L.mid + (r.slot - L.mid) * tight * 0.8 - r.x) * (1 - Math.exp(-3 * dt)); r.y += (middle + (r.i % 3 - 1) * L.s * 0.25 - r.y) * (1 - Math.exp(-3 * dt));
          r.rot = s * r.turns * Math.PI * 4; r.sq = 0;
          if (bonked) { r.rot += Math.sin(t * 16 + r.i) * 0.3; }
        }
        if (s > 0.94 && !bonked) hitMoon();
        if (t > T + 0.75) { phase = 'fall'; t = 0; T = 1.5; H = top; onCake = true; audio.plummet(1.5); world.after(300, () => audio.giggle()); }
      } else {
        const s = clamp(t / T, 0, 1);
        height = moonward ? H * (1 - s ** 1.9) : 0;
        for (const r of riders) {
          r.up = height; r.vy = -h * 3 * s;
          r.x += (L.mid + (r.slot - L.mid) * 0.5 - r.x) * (1 - Math.exp(-2.4 * dt));
          r.rot += (moonward ? 9 : 0) * dt * (r.i % 2 ? 1 : -1);
        }
        if (s >= 1 && !done) { done = true; splat(); }
      }
      for (const r of riders) { r.extra += (r.want - r.extra) * (1 - Math.exp(-7 * dt)); }
      cam = phase === 'jump' ? cam + (Math.max(0, height - h * 0.2) - cam) * (1 - Math.exp(-14 * dt)) : height / top * peak;
      // Through the clouds and the rainbow.
      const at = cam / h;
      sky.clouds.forEach((c, i) => {
        if (Math.abs(sky.at(c.up, cam) - (middle - height + cam - L.s * 0.4)) < h * 0.04 && !gone.has(i + phase + n)) {
          gone.add(i + phase + n);
          c.hit = 0.8; c.mood = 'laugh';
          fx.crumbs(c.x * L.w, sky.at(c.up, cam), '#ffffff', 8);
          if (i % 2) audio.puff(i);
        }
      });
      if (phase !== 'fall' && at > 1.15 && !passed) { passed = 1; audio.shimmer(660); audio.sparkle(); fx.stars(L.w / 2, h * 0.4, 14, L.w * 0.4); }
    },
    draw(g) {
      if (done) return;
      for (const r of riders) {
        const x = r.x, y = r.y - r.up + cam, fast = clamp(Math.abs(r.vy) / h / 3, 0, 1);
        // A streamer of color behind whoever is fast.
        if (fast > 0.12 && !world.quiet) {
          const len = Math.sign(r.vy) * fast * h * 0.34, fill = g.createLinearGradient(0, y - r.size * 0.4, 0, y - r.size * 0.4 + len), color = RAINBOW[r.i % 6];
          fill.addColorStop(0, color); fill.addColorStop(1, color + '00');
          g.fillStyle = fill; g.globalAlpha = 0.8;
          g.beginPath(); g.moveTo(x - r.size * 0.22, y - r.size * 0.45); g.lineTo(x + r.size * 0.22, y - r.size * 0.45); g.lineTo(x + r.size * 0.1 + Math.sin(world.time * 20 + r.i) * 5, y - r.size * 0.45 + len); g.lineTo(x - r.size * 0.1 + Math.sin(world.time * 20 + r.i) * 5, y - r.size * 0.45 + len); g.fill();
          g.globalAlpha = 1;
        }
        stand(g, r.art, x, y, r.size, { rot: r.rot + r.extra, sx: (r.i % 2 ? 1 : -1) * (1 + (r.sq || 0)), sy: 1 - (r.sq || 0) + fast * 0.16, pivot: 0.5 });
      }
    },
  };
}
