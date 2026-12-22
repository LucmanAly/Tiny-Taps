// The pool and everything wet. The surface is a row of columns that pull at one
// another, so a splash runs across the screen as a wave and a finger can lift
// it. Drops fly and fall back in, crowns shoot up, and what hits the glass
// runs down it.

import { randFloat as rand } from '../../engine/rand.js';

const N = 72;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createWater(world) {
  let high = new Float32Array(N + 1), speed = new Float32Array(N + 1), drops = [], crowns = [], glass = [], level = 0, want = 0, pace = 3, rest = 0, park = null, solid = 0;
  const col = x => clamp(x / world.w, 0, 1) * N;

  const self = {
    get level() { return level; },
    get park() { return park; },
    set(next, y) { park = next; level = want = y; high.fill(0); speed.fill(0); drops = []; crowns = []; glass = []; },
    // Moves the whole surface to `y`; `k` is how fast. `opaque` hides what is under it.
    rise(y, k = 3, opaque = false) { want = y; pace = k; solid = opaque ? 1 : 0; },
    at(x) { const c = col(x), i = Math.min(N - 1, Math.floor(c)); return level + high[i] + (high[i + 1] - high[i]) * (c - i); },
    slope(x) { const d = world.w / N * 2; return (self.at(x + d) - self.at(x - d)) / (2 * d); },
    // Pushes the surface down at x (or up, if below 0), so that a wave runs off.
    hit(x, power, wide = 40 * world.L.u) {
      const c = col(x), s = wide / world.w * N;
      for (let i = 0; i <= N; i++) speed[i] += power * Math.exp(-(((i - c) / s) ** 2));
    },
    // A finger lifts the water near x to `y`.
    lift(x, y, wide, dt) {
      const c = col(x), s = wide / world.w * N, up = y - level, k = 1 - Math.exp(-11 * dt);
      for (let i = 0; i <= N; i++) { const f = Math.exp(-(((i - c) / s) ** 2)) * k; high[i] += (up - high[i]) * f; speed[i] *= 1 - f * 0.8; }
    },
    spray(x, y, vx, vy, n, wide = 0.4, r = 5) {
      const most = world.quiet ? 70 : 230;
      for (let i = 0; i < (world.quiet ? Math.ceil(n * 0.4) : n) && drops.length < most; i++) { const k = rand(0.5, 1.15), a = rand(-wide, wide); drops.push({ x, y, vx: (vx * Math.cos(a) - vy * Math.sin(a)) * k, vy: (vx * Math.sin(a) + vy * Math.cos(a)) * k, r: r * world.L.u * rand(0.55, 1.35), c: Math.floor(rand(0, 3)), age: 0 }); }
    },
    // Something falls in. `power` 1 is an animal, 3 is an elephant.
    splash(x, power = 1, sound = true) {
      const { u, h } = world.L, y = self.at(x);
      self.hit(x, 620 * u * power, (30 + 22 * power) * u);
      self.spray(x, y, 0, -Math.min(h * 1.5, 640 * u * (0.7 + power * 0.42)), Math.round(12 + 12 * power), 0.62, 4 + power * 1.6);
      crowns.push({ x, t: 0, s: (46 + 34 * power) * u, up: (70 + 92 * power) * u });
      if (!sound) return;
      const { audio } = world;
      if (park.plop === 'splat') { audio.splat(); audio.glug(); } else audio.splash();
      if (power > 1.6) audio.boom();
    },
    // A splat on the inside of the screen.
    wet(x, y, r) { if (glass.length < (world.quiet ? 8 : 26)) glass.push({ x, y, r, t: 0, run: rand(0.4, 1.3), seed: rand(0, 9) }); },
    soak(n) { for (let i = 0; i < n; i++) self.wet(rand(0, world.w), rand(0, world.h * 0.8), rand(14, 44) * world.L.u); },

    update(dt) {
      if (!park) return;
      level += (want - level) * (1 - Math.exp(-pace * dt));
      // Small steps, also when the device is slow: with big ones the wave blows up.
      const steps = Math.max(3, Math.ceil(dt / 0.007)), d = dt / steps, stiff = 5200 * (1 - park.thick * 0.45), damp = 1.1 + park.thick * 1.5;
      for (let s = 0; s < steps; s++) {
        for (let i = 0; i <= N; i++) { const l = high[Math.max(0, i - 1)], r = high[Math.min(N, i + 1)]; speed[i] += (stiff * (l + r - 2 * high[i]) - 16 * high[i] - damp * speed[i]) * d; }
        for (let i = 0; i <= N; i++) high[i] = clamp(high[i] + speed[i] * d, -world.h * 0.5, world.h * 0.3);
      }
      const { u } = world.L, fall = (1500 - park.thick * 200) * u;
      for (const p of drops) {
        p.age += dt; p.vy += fall * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.vy > 0 && p.y > self.at(p.x)) { p.dead = true; if (p.r > 5 * u) self.hit(p.x, 26 * u, 12 * u); }
      }
      drops = drops.filter(p => !p.dead && p.age < 3 && p.y < world.h + 40);
      for (const c of crowns) c.t += dt / 0.62;
      crowns = crowns.filter(c => c.t < 1);
      for (const b of glass) { b.t += dt; b.y += b.run * dt * (24 + b.t * 80) * u; }
      glass = glass.filter(b => b.t < 1.9);
      rest += dt;
    },

    top(g, lift, y1) {
      const { w } = world;
      g.beginPath(); g.moveTo(-20, y1); g.lineTo(-20, level + high[0] + lift);
      for (let i = 0; i <= N; i++) g.lineTo(i / N * w, level + high[i] + lift + Math.sin(i * 0.55 + rest * 2.2) * 1.8 * world.L.u);
      g.lineTo(w + 20, level + high[N] + lift); g.lineTo(w + 20, y1); g.closePath();
    },
    // The far side of the pool, behind everybody who swims.
    drawBack(g) {
      const { h, u } = world.L; g.fillStyle = park.deep; self.top(g, -13 * u, h + 20); g.fill();
      g.strokeStyle = park.light; g.globalAlpha = 0.75; g.lineWidth = 3 * u; g.stroke(); g.globalAlpha = 1;
    },
    // The near side: see-through, with foam along its edge.
    drawFront(g) {
      const { w, h, u } = world.L, over = level < h * 0.35, fill = g.createLinearGradient(0, level, 0, Math.max(level + 60, h));
      fill.addColorStop(0, park.light); fill.addColorStop(0.3, park.mid); fill.addColorStop(1, park.deep);
      g.save(); g.globalAlpha = solid ? 1 : over ? 0.62 : 0.8; g.fillStyle = fill; self.top(g, 12 * u, h + 20); g.fill(); g.restore();
      g.strokeStyle = park.foam; g.lineWidth = 6 * u; g.lineJoin = 'round'; g.beginPath();
      for (let i = 0; i <= N; i++) g.lineTo(i / N * w, level + high[i] + 12 * u + Math.sin(i * 0.55 + rest * 2.2) * 1.8 * u);
      g.stroke();
      g.strokeStyle = park.foam; g.globalAlpha = 0.34; g.lineWidth = 3.4 * u; g.lineCap = 'round';
      for (let r = 0; r < 3; r++) { g.beginPath(); for (let k = 0; k < 5; k++) { const x = ((k / 5 + r * 0.13 + rest * (0.012 + r * 0.006)) % 1) * (w + 90) - 45, y = self.at(x) + (40 + r * 34) * u; g.moveTo(x - 17 * u, y); g.quadraticCurveTo(x, y - 7 * u, x + 17 * u, y); } g.stroke(); }
      g.globalAlpha = 1;
    },
    drawCrowns(g) {
      const { u } = world.L;
      for (const c of crowns) {
        // Five fat tongues of water, each with a round tip.
        const e = Math.sin(Math.min(1, c.t * 1.02) * Math.PI) ** 0.8, y = self.at(c.x) + 34 * u, W = c.s * (0.8 + c.t * 0.75), fat = W * 0.3, foot = x => self.at(x) + 11 * u;
        const tips = [0.5, 0.86, 1, 0.8, 0.55].map((k, i) => ({ x0: c.x + (i - 2) * W * 0.36, x: c.x + (i - 2) * W * (0.42 + 0.34 * e), y: y - 20 * u - c.up * e * k, r: fat * (0.62 - 0.16 * e) }));
        const shape = grow => { g.beginPath(); for (const p of tips) { const r = p.r + grow, b = fat + grow; g.moveTo(p.x0 - b, foot(p.x0 - b)); g.quadraticCurveTo(p.x0 - b * 0.5, (y + p.y) / 2, p.x - r, p.y); g.arc(p.x, p.y, r, Math.PI, 0); g.quadraticCurveTo(p.x0 + b * 0.5, (y + p.y) / 2, p.x0 + b, foot(p.x0 + b)); g.closePath(); } g.fill(); };
        const fill = g.createLinearGradient(0, y - c.up * e, 0, y); fill.addColorStop(0, park.light); fill.addColorStop(0.75, park.mid);
        g.fillStyle = park.foam; shape(3.5 * u); g.fillStyle = fill; shape(0);
      }
    },
    drawDrops(g) {
      for (let c = 0; c < 3; c++) {
        g.fillStyle = park.drop[c]; g.beginPath();
        for (const p of drops) if (p.c === c) { g.moveTo(p.x + p.r, p.y); g.arc(p.x, p.y, p.r, 0, 6.3); }
        g.fill();
      }
    },
    drawGlass(g) {
      const { u } = world.L;
      for (const b of glass) {
        const k = Math.min(1, b.t * 14), gone = clamp((1.9 - b.t) * 1.6, 0, 1), r = b.r * (0.5 + 0.5 * k);
        g.save(); g.globalAlpha = 0.82 * gone; g.translate(b.x, b.y);
        g.fillStyle = park.mid; g.beginPath();
        for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = r * (0.78 + 0.34 * Math.sin(b.seed + i * 2.4)); g.moveTo(Math.cos(a) * r * 0.6 + q * 0.45, Math.sin(a) * r * 0.6); g.arc(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, q * 0.45, 0, 6.3); }
        g.moveTo(r * 0.8, 0); g.arc(0, 0, r * 0.8, 0, 6.3); g.rect(-r * 0.16, 0, r * 0.32, r * (0.9 + b.t * b.run)); g.moveTo(r * 0.24, r * (0.9 + b.t * b.run)); g.arc(0, r * (0.9 + b.t * b.run), r * 0.24, 0, 6.3);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-r * 0.3, -r * 0.34, r * 0.24, r * 0.13, -0.6, 0, 6.3); g.fill();
        g.restore();
      }
      g.lineWidth = u;
    },
    look: () => ({ level, drops: drops.length, waves: Math.max(...high.map(Math.abs)) }),
  };
  return self;
}
