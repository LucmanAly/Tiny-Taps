// A tuba as big as the screen, with somebody sitting in it. As long as a finger
// is held the cheeks and the tuba swell and the whole song goes dull; let go, and
// out it all comes. The last one to fly is whoever was blowing.

import { randFloat as rand, pick } from '../../../engine/rand.js';
import { drawDancer, drawTumbling } from '../dancer.js';
import { INK, RAINBOW } from '../instruments.js';

const FULL = 1.25;

export function blow(world, api) {
  const { L, band, lights, sparks, fx, audio } = world, { w, h, u, tall } = L;
  const star = api.star, load = api.members.filter(o => o !== star), foot = L.showFloor - 4 * u, S = Math.min(L.giant * 1.02, w * 0.84, h * (tall ? 0.42 : 0.74)), K = S / 200 * (tall ? 1.12 : 1.05), tx = w * (tall ? 0.66 : 0.57), ty = foot - 50 * K;
  Object.assign(star, { empty: true, move: 'bounce', rot: 0, spin: 0, x: tx - S * 0.46, y: foot, s: S * 0.92 });
  let state = 'load', t = 0, air = 0, held = 0, back = 0, shots = 0, rider = null, tone = 0, blast = 0, toots = 0, pump = 0;
  const flown = [];
  const mouthOf = () => [tx + 23 * K, ty - 122 * K * (1 + air * 0.16 + blast * 0.12)];

  function next() {
    const o = load.shift();
    if (!o) { state = 'last'; t = 0; return; }
    rider = { o, up: 0, vup: 0 }; Object.assign(o, { empty: true, move: 'wave', rot: 0, s: S * 0.5 });
    state = 'aim'; t = 0; audio.spring(2);
  }
  function fire() {
    // Three quick breaths are as good as one long one.
    if (air / 0.9 < 0.3 && pump >= 2) air = 0.8;
    const power = Math.min(1, air / 0.9), [x, y] = mouthOf();
    held = 0; tone = 0; back = 0.12; band.muffle(false);
    if (power < 0.3) {
      // Only a toot: whoever sits there hops, and falls back in.
      pump++; toots++; band.play('tuba', 43 + (toots % 3) * 4, { vol: 1.2, len: 0.2 }); audio.toot(); if (rider) rider.vup = 5; blast = 0.4; air = 0; lights.note(x, y, pick(RAINBOW), 46 * u); fx.burst(x, y, '#fff3b8', 26 * u, 8);
      sparks.smoke(x, y, 3, { spread: 0.1, up: 0.5, size: 26 * u, ttl: 0.6 });
      return;
    }
    blast = 1; air = 0; pump = 0; shots++;
    band.play('tuba', 31, { vol: 1.7, len: 0.9, slide: -7 }); band.play('trumpet', 67, { vol: 1.2, len: 0.5, slide: 9 }); band.play('crash', null, { vol: 1.5 }); audio.boom(); audio.foghorn();
    world.shake(16 + power * 8); lights.flash(0.9); lights.thump(1.4); lights.ring(x, y, '#ffffff', L.small * 0.9); world.after(110, () => lights.ring(x, y, pick(RAINBOW), L.small * 1.2));
    world.crowd.cheer(1.2); world.crowd.blow(pick([-1, 1]));
    sparks.smoke(x, y, 14, { spread: 0.5, up: 1.2, size: 44 * u, ttl: 1.2 });
    for (let i = 0; i < 9; i++) lights.note(x, y, RAINBOW[i % 8], 54 * u, { vx: rand(-1, 1) * w * 1.1, vy: -rand(0.5, 1.5) * h * 0.9 });
    api.celebrate.burst(x, y, { count: 24, sound: false });
    if (state === 'last') { launch(); return; }
    const { o } = rider;
    flown.push({ o, x, y: y + 20, vx: rand(-0.12, 0.12) * w, vy: -h * (1.9 + power), rot: 0, spin: pick([-1, 1]) * 13, t: 0, state: 'up', at: [w * rand(0.28, 0.72), h * rand(0.34, 0.52)] });
    api.shout(o, 1.2); rider = null; state = 'gap'; t = 0;
  }
  // The blower itself is blown away, tuba and all, all around the screen.
  function launch() { state = 'rocket'; t = 0; audio.raspberry(1.5, 0.2); api.shout(star, 1.3); }

  const self = {
    done: false, alone: false,
    down() { if (state === 'aim' || state === 'last' || state === 'load') { held++; tone = 0; if (state !== 'load') band.muffle(true); } else fx.stars(rand(0, w), rand(0, h * 0.5), 3, 30); },
    move() {},
    up() { if (held) { held--; if (!held && (state === 'aim' || state === 'last')) fire(); else if (!held) { air = 0; band.muffle(false); } } },
    help() { if (state === 'aim' || state === 'last') { air = Math.max(air, 0.2); blast = 0.3; const [x, y] = mouthOf(); lights.ring(x, y, '#ffffff', 120 * u); audio.puff(3); if (rider) rider.vup = 4; } },
    look: () => ({ state, shots, left: load.length, at: [tx, ty], air }),
    update(dt) {
      t += dt; back = Math.max(0, back - dt); blast = Math.max(0, blast - dt * 2.2);
      if (state === 'load' && t > 0.35) next();
      if (state === 'gap' && t > 0.55) next();
      if ((state === 'aim' || state === 'last') && t > 6) { air = 0.9; fire(); }
      if (held && (state === 'aim' || state === 'last')) {
        air += dt * (state === 'last' ? 0.75 : 1); t = Math.min(t, 4);
        world.pulse('swell', 0.11, () => { band.play('tuba', 36 + tone, { vol: 0.7 + air * 0.7, len: 0.16 }); tone = Math.min(26, tone + 2); star.pulse = 0.5; }); world.shake(air * 6); lights.thump(air * 0.5);
        if (air > (state === 'last' ? 1.7 : FULL)) fire();
      } else if (!held) air = Math.max(pump * 0.17, air - dt * 2);
      if (rider) { rider.vup += (90 * (1 - rider.up) - 9 * rider.vup) * dt; rider.up += rider.vup * dt; }
      for (const f of flown) {
        f.t += dt;
        if (f.state === 'up') { f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.spin * dt; if (f.t < 0.5) sparks.smoke(f.x, f.y, 1, { spread: 0.05, size: 16 * u, ttl: 0.5 }); if (f.y < -S || f.t > 0.75) { f.state = 'come'; f.t = 0; audio.plummet(0.4); } } else if (f.state === 'come' && f.t > 0.42) {
          // Splat, right against the glass.
          f.state = 'glass'; f.t = 0; f.sq = 1; audio.splat(); audio.squeak(); world.shake(12); band.play('kick'); lights.ring(f.at[0], f.at[1], '#ffffff', L.small * 0.5); fx.stars(f.at[0], f.at[1], 12, L.small * 0.3);
        } else if (f.state === 'glass' && f.t > 0.95) { f.state = 'slide'; f.t = 0; audio.unstick(); }
      }
      if (state === 'rocket') {
        const [x, y] = [star.x, star.y]; world.pulse('fart', 0.07, () => sparks.smoke(x, y - S * 0.2, 2, { spread: 0.2, size: 24 * u, ttl: 0.7 }));
        if (t > 1.75) { state = 'end'; t = 0; world.shake(20); lights.flash(1.1); audio.crash(); band.play('crash', null, { vol: 1.5 }); for (let i = 0; i < 3; i++) sparks.burst(w * (0.25 + 0.25 * i), h * 0.35, pick(['star', 'ball', 'heart']), L.small * 0.35, 4 * u); }
      }
      if (state === 'end' && t > 0.9) self.done = true;
    },
    draw(g) {
      const { tools } = world, big = 1 + air * 0.2 + blast * 0.14, wob = Math.sin(world.time * 60) * air * 0.022;
      if (state === 'end') return;
      const p = state === 'rocket' ? Math.min(1, t / 1.75) : 0;
      g.save();
      if (p) {
        // Around the screen like a balloon with a hole in it.
        const a = p * 15, r = 1 - p * 0.35; g.translate(w / 2 + Math.cos(a) * w * 0.34 * r, h * 0.46 + Math.sin(a * 1.3) * h * 0.28 * r); g.rotate(a * 1.5); g.scale(0.62 - p * 0.3, 0.62 - p * 0.3); g.translate(-tx, -(ty - 20 * K));
      }
      Object.assign(star, { sq: -air * 0.12 + blast * 0.1, x: tx - S * 0.46 + wob * 60 });
      star.big = 1 + air * 0.1; drawDancer(g, star, tools, { beat: world.beat, power: held ? 0 : 0.5 });
      // Two cheeks full of air, and the pipe from the lips to the tuba.
      const { mouth, fur } = star.who, box = star.pic.box, mx = star.x + (mouth[0] - (box.l + box.r) / 2) * star.s * star.big * (1 - star.sq * 0.8), my = star.y - (box.b - mouth[1]) * star.s * star.big * (1 + star.sq), c = Math.min(1.1, air) * star.s * 0.085;
      if (c > 2) for (const d of [-1, 1]) { g.fillStyle = fur; g.strokeStyle = INK; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(mx + d * c * 0.95 + 4 * u, my + c * 0.45, c * 1.05, c, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = `rgba(255, 90, 110, ${0.25 + air * 0.4})`; g.beginPath(); g.arc(mx + d * c * 0.95 + 4 * u, my + c * 0.55, c * 0.6, 0, 7); g.fill(); }
      g.lineCap = 'round'; for (const [col, k] of [[INK, 13], ['#ffc93a', 8]]) { g.strokeStyle = col; g.lineWidth = k * K; g.beginPath(); g.moveTo(mx, my); g.quadraticCurveTo(mx - 6 * K, ty + 24 * K, tx - 38 * K, ty + 12 * K); g.stroke(); }
      const tuba = tools.tuba; g.save(); g.translate(tx, ty + 50 * K); g.rotate(wob * 2); g.scale(K * (2 - big * 0.98 + air * 0.24), K * big); g.translate(0, -50); if (tuba) g.drawImage(tuba.canvas, tuba.vb[0], tuba.vb[1], tuba.vb[2], tuba.vb[3]); g.restore();
      for (const [a, b] of [[-22, -14], [34, 6]]) { g.fillStyle = fur; g.strokeStyle = INK; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(tx + a * K, ty + b * K, 15 * K, 13 * K, 0, 0, 7); g.fill(); g.stroke(); }
      if (rider && !p) {
        const [x, y] = mouthOf(), rx = 40 * K, ry = 10 * K, { o } = rider;
        g.save(); g.beginPath(); g.moveTo(-w, -h * 2); g.lineTo(-w, y); g.lineTo(x - rx, y); g.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); g.lineTo(w * 2, y); g.lineTo(w * 2, -h * 2); g.clip();
        Object.assign(o, { x: x + wob * 80, y: y + o.s * (0.98 - 0.56 * rider.up) + air * 16 * u, sq: -air * 0.1, hop: 0 }); drawDancer(g, o, tools, { beat: world.beat, power: 0.4 }); g.restore();
      }
      g.restore();
    },
    over(g) {
      for (const f of flown) {
        const { o } = f, big = L.giant * 1.08;
        if (f.state === 'up') { drawTumbling(g, { ...o, sq: 0 }, f.x, f.y, f.rot, world.tools, { beat: world.beat * 2, power: 0.6 }); continue; }
        if (f.state === 'gone') continue;
        const k = Math.min(1, f.t / 0.42), s = f.state === 'come' ? big * (0.1 + 0.9 * k * k) : big, down = f.state === 'slide' ? f.t * f.t * h * 1.6 + f.t * 40 : f.state === 'glass' ? f.t * 22 * u : 0, y = f.state === 'come' ? -s + (f.at[1] + s) * k : f.at[1] + down;
        if (y > h + s) { f.state = 'gone'; continue; }
        const flat = f.state === 'come' ? 0 : 0.24 * Math.exp(-f.t * (f.state === 'glass' ? 2.4 : 9)) * (1 + 0.3 * Math.sin(f.t * 30));
        drawTumbling(g, { ...o, sq: 0 }, f.at[0], y, f.state === 'come' ? (1 - k) * 7 : Math.sin(f.t * 3) * 0.07, world.tools, { s, sx: 1 + flat, sy: 1 - flat * 0.8, beat: world.beat, power: 0.15 });
      }
    },
    stop() { band.muffle(false); star.big = 1; },
  };
  return self;
}
