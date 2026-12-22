// A record as big as the stage, with the band standing on it. A finger spins it,
// and the whole song goes with the finger: faster and higher, slower and lower,
// even backwards. Spun fast enough, everybody flies off.

import { randFloat as rand, pick } from '../../../engine/rand.js';
import { drawDancer, drawTumbling } from '../dancer.js';
import { INK, RAINBOW } from '../instruments.js';

const EASY = 1.5, FLAT = 0.44;

export function record(world, api) {
  const { L, band, lights, sparks, fx, audio } = world, { w, h, u, tall } = L, cx = w / 2, cy = tall ? h * 0.6 : h * 0.6, R = Math.min(w * (tall ? 0.49 : 0.36), h * 0.62);
  const n = api.members.length, s = Math.min(L.small * 0.41, h * (tall ? 0.24 : 0.42));
  const riders = api.members.map((o, i) => { Object.assign(o, { rot: 0, move: pick(['bang', 'sway', 'bounce', 'twist']) }); return { o, a: i / n * 6.283 + 0.6, out: 0, fly: null }; });
  let state = 'play', t = 0, a = 0, v = EASY, turned = 0, heat = 0, wild = 0, drop = 1, vdrop = 0;
  band.vinyl = true; band.part('claps', 0.8);

  // The angle of a finger around the middle, as seen on the lying record.
  const angle = (x, y) => Math.atan2((y - cy) / FLAT, x - cx);
  function scratch(speed) { world.pulse('scratch', 0.09, () => audio.scratch(speed)); }
  function ending() {
    if (state !== 'play') return;
    state = 'mad'; t = 0; audio.turbo();
  }
  function bang() {
    state = 'bang'; t = 0; band.halt(); audio.scratch(-9); audio.boom(); world.shake(22); lights.flash(1.3); world.crowd.cheer(1.4); audio.crash();
    riders.forEach((r, i) => { r.fly = { t: -i * 0.09, x: 0, y: 0, spin: pick([-1, 1]) * 14, at: [w * (n === 1 ? 0.5 : 0.2 + 0.6 * i / (n - 1)), h * rand(0.3, 0.62)], hit: false }; api.shout(r.o, 1.2); });
    for (let i = 0; i < 3; i++) world.after(500 + i * 140, () => { sparks.burst(w * (0.25 + 0.25 * i), h * 0.3, pick(['star', 'heart', 'rings']), L.small * 0.34, 4 * u); api.celebrate.burst(w * (0.25 + 0.25 * i), h * 0.4, { count: 16, sound: false }); });
  }

  const self = {
    done: false, calm: true,
    down(f) {
      if (state !== 'play') { fx.stars(f.x, f.y, 6, 30); return; }
      f.a = angle(f.x, f.y); f.v = 0; f.when = world.time; f.moved = 0; f.near = Math.hypot(f.x - cx, (f.y - cy) / FLAT) < R * 0.2;
      // A tap gives it a push.
      v = Math.max(v, 0) + 2.6; heat = Math.min(1, heat + 0.1); scratch(5); lights.ring(f.x, f.y, '#ffffff', 90 * u); lights.note(f.x, f.y, pick(RAINBOW), 46 * u); fx.burst(f.x, f.y, pick(RAINBOW), 26 * u, 8); lights.thump(0.7);
      riders.forEach(r => { if (!r.o.hop) r.o.vhop = 420 * u; });
    },
    move(f) {
      if (state !== 'play' || f.a === undefined) return;
      const b = angle(f.x, f.y); let d = b - f.a; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832;
      f.a = b; d = Math.max(-0.7, Math.min(0.7, d)); f.moved += Math.abs(d); f.v += d;
      a += d; turned += Math.abs(d);
      if (Math.abs(d) > 0.05) { world.pulse('dust', 0.06, () => { lights.note(f.x, f.y, pick(RAINBOW), 36 * u); fx.burst(f.x, f.y, pick(RAINBOW), 14 * u, 4); }); if (d < -0.02) scratch(-6); }
    },
    up() {},
    help() { v += 2; lights.ring(cx, cy, '#ffffff', R); audio.pluck(2); },
    look: () => ({ state, turned, rate: band.rate, middle: [cx, cy], r: R, flat: FLAT }),
    update(dt) {
      t += dt;
      const f = world.finger(), holding = state === 'play' && f && f.a !== undefined && f.moved > 0.12;
      if (holding) { const now = f.v / Math.max(dt, 0.008); f.v = 0; v += (now - v) * (1 - Math.exp(-11 * dt)); } else { v += (EASY - v) * (1 - Math.exp(-0.75 * dt)); a += v * dt; if (state === 'play') turned += Math.abs(v - EASY) * dt * 0.35; }
      if (state === 'mad') { v = EASY + t * 13; a += v * dt * 0.6; world.shake(4 + t * 8); lights.thump(0.6); if (t > 1.5) bang(); }
      if (state === 'bang') { v *= Math.exp(-5 * dt); if (t > 1.7) self.done = true; } else band.rate = state === 'mad' ? 1 + t * 1.1 : Math.max(-1.5, Math.min(2.5, v / EASY));
      if (band.rate < 0.02 && band.rate > -0.02) band.rate = 0.02;
      heat += (Math.min(1, Math.max(0, (Math.abs(v) - 2) / 7)) - heat) * (1 - Math.exp(-3 * dt)); wild = heat > 0.55 ? wild + dt : Math.max(0, wild - dt * 0.5);
      if (heat > 0.5 && state === 'play') { world.shake(heat * 7); world.pulse('speed', 0.12, () => { const q = rand(0, 6.28); sparks.smoke(cx + Math.cos(q) * R, cy + Math.sin(q) * R * FLAT, 1, { spread: 0.2, size: 15 * u, ttl: 0.5, tint: 'dust' }); }); }
      if (state === 'play' && (wild > 3.4 || turned > 70 || t > 19)) ending();
      vdrop += (150 * (0 - drop) - 13 * vdrop) * dt; drop += vdrop * dt;
      for (const r of riders) {
        r.out += ((state === 'mad' ? 0.5 + t * 0.3 : heat * 0.42) - r.out) * (1 - Math.exp(-4 * dt));
        if (r.fly) { r.fly.t += dt; if (r.fly.t > 0.42 && !r.fly.hit) { r.fly.hit = true; audio.splat(); audio.squeak(); world.shake(9); fx.stars(r.fly.at[0], r.fly.at[1], 9, L.small * 0.2); } }
      }
    },
    draw(g) {
      const y0 = cy - drop * h * 0.9, ry = R * FLAT, thick = 20 * u, tilt = Math.sin(a) * heat * 0.03;
      const seen = riders.map(r => { const q = r.a + a, d = R * (0.58 + r.out * 0.34); return { r, x: cx + Math.cos(q) * d, y: y0 + Math.sin(q) * d * FLAT, back: Math.sin(q) < 0, c: Math.cos(q) }; }).sort((p, q) => p.y - q.y);
      g.save(); g.translate(cx, y0); g.rotate(tilt); g.lineJoin = 'round';
      g.fillStyle = 'rgba(10, 4, 30, .35)'; g.beginPath(); g.ellipse(0, thick * 2.2, R * 1.04, ry * 1.08, 0, 0, 7); g.fill();
      g.fillStyle = '#17122c'; g.strokeStyle = INK; g.lineWidth = 4 * u; g.beginPath(); g.ellipse(0, thick, R, ry, 0, 0, Math.PI); g.lineTo(-R, 0); g.lineTo(R, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#2a2244'; g.beginPath(); g.ellipse(0, 0, R, ry, 0, 0, 7); g.fill(); g.stroke();
      g.scale(1, FLAT); g.rotate(a);
      // Shining slices, so that it can be seen to turn.
      for (let i = 0; i < 8; i++) { g.globalAlpha = 0.5 + heat * 0.4; g.fillStyle = RAINBOW[i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * 0.95, i * 0.7854, i * 0.7854 + 0.34); g.fill(); }
      g.globalAlpha = 1; g.strokeStyle = 'rgba(16, 10, 40, .55)'; g.lineWidth = 2.6 * u; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(0, 0, R * (0.45 + i * 0.09), 0, 7); g.stroke(); }
      g.fillStyle = world.colors[0]; g.strokeStyle = INK; g.lineWidth = 4 * u; g.beginPath(); g.arc(0, 0, R * 0.36, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff6d8'; g.beginPath(); for (let i = 0; i < 10; i++) { const q = i / 10 * 6.283, d = R * (i % 2 ? 0.13 : 0.28); g.lineTo(Math.cos(q) * d, Math.sin(q) * d); } g.closePath(); g.fill(); g.lineWidth = 3 * u; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, R * 0.035, 0, 7); g.fill();
      g.restore();
      for (const { r, x, y, c } of seen) {
        if (r.fly && r.fly.t > 0) continue;
        const { o } = r; Object.assign(o, { x, y: y + 6 * u, s: s * (0.86 + 0.14 * (y - y0 + ry) / (2 * ry)), rot: c * r.out * 0.7 + Math.sin(world.time * 30) * heat * 0.05, flip: o.toy !== 'mic' && o.toy !== 'trumpet' && c < -0.2 });
        drawDancer(g, o, world.tools, { beat: world.beat, power: 0.5 + heat * 0.6 });
      }
    },
    over(g) {
      for (const r of riders) if (r.fly && r.fly.t > 0) {
        const { fly: f, o } = r, k = Math.min(1, f.t / 0.42), big = L.giant * 0.7, q = o.s + (big - o.s) * k * k, slide = f.hit ? (f.t - 0.42) ** 2 * h * 0.5 : 0, flat = f.hit ? 0.24 * Math.exp(-(f.t - 0.42) * 3) : 0;
        drawTumbling(g, { ...o, flip: false }, o.x + (f.at[0] - o.x) * k, o.y - o.s * 0.4 + (f.at[1] - o.y + o.s * 0.4) * k - Math.sin(k * Math.PI) * h * 0.2 + slide, (1 - k) * f.spin, world.tools, { s: q, sx: 1 + flat, sy: 1 - flat * 0.8, beat: world.beat, power: 0.2 });
      }
    },
    stop() { band.vinyl = false; band.rate = 1; },
  };
  return self;
}
