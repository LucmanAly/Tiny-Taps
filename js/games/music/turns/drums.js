// Drums as big as trampolines, with somebody on each. A slap sends them up to
// the lamps, higher every time, until the drums cannot take it any more.

import { randFloat as rand, pick } from '../../../engine/rand.js';
import { drawDancer, drawTumbling } from '../dancer.js';
import { INK, RAINBOW } from '../instruments.js';

const ENOUGH = 18;

export function drums(world, api) {
  const { L, band, lights, sparks, fx, audio } = world, { w, h, u, tall } = L, n = api.members.length;
  const spots = tall
    ? { 3: [[0.27, 0.5, 0.23], [0.74, 0.54, 0.23], [0.5, 0.83, 0.33]], 4: [[0.27, 0.48, 0.23], [0.74, 0.5, 0.23], [0.27, 0.82, 0.25], [0.74, 0.84, 0.25]], 5: [[0.25, 0.42, 0.21], [0.75, 0.44, 0.21], [0.5, 0.63, 0.23], [0.25, 0.84, 0.24], [0.75, 0.86, 0.24]] }[n]
    : Array.from({ length: n }, (_, i) => [(i + 0.5) / n, i % 2 ? 0.66 : 0.76, 0.44 / n]);
  const all = api.members.map((o, i) => { const [x, y, r] = spots[i]; Object.assign(o, { empty: true, spin: 0, move: pick(['wave', 'bounce', 'twist']) }); return { o, x: x * w, y: y * h, r: Math.min(r * w, h * 0.2), z: 0, vz: 0, dip: 0, vdip: 0, heat: 0, color: RAINBOW[[0, 5, 2, 6, 3][i]], turns: 0, long: 1, air: 0 }; });
  let state = 'play', t = 0, hits = 0, burst = false;
  const G = 2600 * u;
  band.part('drums', 0); band.part('cymbals', 0);

  // The drum that was hit, or the nearest one: a slap is never for nothing.
  const nearest = (x, y) => all.reduce((a, b) => (Math.hypot(x - b.x, (y - b.y + Math.min(b.z, b.r)) * 1.1) / b.r < Math.hypot(x - a.x, (y - a.y + Math.min(a.z, a.r)) * 1.1) / a.r ? b : a));
  function hit(d, x) {
    hits++;
    d.heat = Math.min(1, d.heat + 0.22); d.vdip = 26; d.wait = 0;
    const room = Math.max(h * 0.24, d.y - L.top - d.r), high = room * (0.4 + 0.6 * d.heat) + (d.heat > 0.8 ? h * 0.1 : 0);
    d.vz = Math.sqrt(2 * G * high); d.z = Math.max(d.z, 1); d.crash = d.heat > 0.6;
    // Whole somersaults only, so that everybody comes down on their feet.
    d.air = 0; d.long = 2 * d.vz / G; d.turns = (d.heat > 0.75 ? 2 : d.heat > 0.4 ? 1 : 0) * (Math.sign(d.x - (x ?? d.x)) || pick([-1, 1]));
    band.play('tom', 40 + all.indexOf(d) * 4 + d.heat * 5, { vol: 1.5 }); band.play('kick', null, { vol: 0.9 }); band.play('snare', null, { when: band.wait(1) + 0.001, vol: 0.8 });
    lights.thump(1.2); world.shake(5 + d.heat * 8); lights.ring(d.x, d.y, d.color, d.r * 2.1); fx.burst(d.x, d.y, d.color, d.r * 0.5, 10);
    lights.note(d.x, d.y - 20, d.color, 44 * u); world.crowd.cheer(0.35 + d.heat * 0.5);
    if (hits >= ENOUGH && t > 4) roll();
  }
  function roll() { if (state !== 'play') return; state = 'roll'; t = 0; band.muffle(true); }
  function bang() {
    state = 'bang'; t = 0; burst = true; band.muffle(false);
    audio.boom(); band.play('crash', null, { vol: 1.6 }); lights.flash(1.3); world.shake(22); world.crowd.cheer(1.4);
    all.forEach((d, i) => { d.vz = h * 3.4; d.z = Math.max(1, d.z); d.air = 0; d.long = 2 * d.vz / G; d.turns = pick([-4, 4]); world.after(i * 90, () => { sparks.burst(d.x, d.y - d.r * 0.4, pick(['star', 'ball', 'heart']), d.r * 2.2, 4 * u); band.play('tom', 52 - i * 4, { vol: 1.5 }); api.celebrate.burst(d.x, d.y, { count: 14, sound: false }); }); });
  }

  const self = {
    done: false,
    down(f) { if (state === 'play') { const d = nearest(f.x, f.y); f.d = d; hit(d, f.x); } else fx.stars(f.x, f.y, 6, 30); },
    // Running over the drums with a finger rolls on them.
    move(f) { if (state !== 'play') return; const d = nearest(f.x, f.y); if (d !== f.d && Math.hypot(f.x - d.x, f.y - d.y) < d.r * 1.1) { f.d = d; hit(d, f.x); } },
    up() {},
    help() { const d = pick(all); d.vz = Math.max(d.vz, h * 0.7); d.z = Math.max(1, d.z); lights.ring(d.x, d.y, '#ffffff', d.r * 1.8); audio.pluck(3); },
    look: () => ({ state, hits, spots: all.map(d => [d.x, d.y]) }),
    update(dt) {
      t += dt;
      if (state === 'play' && t > 17) roll();
      if (state === 'roll') { world.pulse('roll', 0.055, () => { band.play('snare', null, { vol: 0.35 + t * 0.7 }); lights.thump(0.4 + t * 0.6); }); world.shake(3 + t * 9); if (t > 1) bang(); }
      if (state === 'bang' && t > 2.1) self.done = true;
      for (const d of all) {
        if (state !== 'roll') d.heat = Math.max(0, d.heat - dt * 0.09);
        d.vdip += (-420 * d.dip - 13 * d.vdip) * dt; d.dip += d.vdip * dt;
        if (d.z > 0 || d.vz > 0) {
          const before = d.vz; d.vz -= G * dt; d.z += d.vz * dt;
          if (d.crash && before > 0 && d.vz <= 0) { d.crash = false; band.play('crash', null, { vol: 0.8, len: 0.7 }); fx.stars(d.x, d.y - d.z - d.r, 10, 40 * u); api.shout(d.o); }
          if (d.z <= 0 && !burst) { d.z = 0; d.vdip = 9 + d.heat * 8; d.vz = (170 + d.heat * 260) * u; d.turns = 0; d.o.vsq = -3; band.play('tom', 38 + all.indexOf(d) * 4, { vol: 0.32 }); }
        } else if (state === 'play') d.vz = 200 * u;
        if (state === 'roll') { d.z = 0; d.vz = 0; d.o.sq = -0.12; }
        d.air = (d.air || 0) + dt;
        if (burst && d.z < 0 && d.vz < 0) { d.z = 0; d.vz = 0; d.turns = 0; if (!d.down) { d.down = true; audio.thud(); d.o.vsq = -6; } }
      }
    },
    draw(g) {
      const flying = [];
      for (const d of [...all].sort((a, b) => a.y - b.y)) {
        const ry = d.r * 0.36, deep = d.r * 0.62, dent = d.dip * d.r * 0.5, shake = state === 'roll' ? Math.sin(world.time * 90 + d.x) * (2 + t * 6) * u : 0, red = Math.round(d.heat * 90), k = burst ? Math.max(0, 1 - t * 2.4) : 1;
        if (k > 0) {
          g.save(); g.translate(d.x + shake, d.y); g.scale(1 + d.heat * 0.05 + (state === 'roll' ? t * 0.14 : 0), 1); g.globalAlpha = k; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 4 * u;
          g.fillStyle = d.color; g.beginPath(); g.moveTo(-d.r, 0); g.lineTo(-d.r * 0.9, deep); g.ellipse(0, deep, d.r * 0.9, ry * 0.9, 0, Math.PI, 0, true); g.lineTo(d.r, 0); g.closePath(); g.fill(); g.stroke();
          g.strokeStyle = '#fff6e8'; g.lineWidth = 3.4 * u; g.beginPath(); for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 - i / 8), up = i % 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d.r * (up ? 0.93 : 0.98), Math.sin(a) * ry * (up ? 0.9 : 1) + (up ? deep * 0.86 : 6 * u)); } g.stroke();
          g.fillStyle = `rgb(255, ${246 - red}, ${232 - red * 1.6})`; g.strokeStyle = INK; g.lineWidth = 4 * u; g.beginPath(); g.ellipse(0, 0, d.r, ry, 0, 0, 7); g.fill(); g.stroke();
          g.strokeStyle = '#ffd23f'; g.lineWidth = 5 * u; g.beginPath(); g.ellipse(0, 0, d.r * 0.94, ry * 0.92, 0, 0, 7); g.stroke();
          g.fillStyle = 'rgba(120, 60, 90, .2)'; g.beginPath(); g.ellipse(0, dent * 0.5, d.r * 0.5, ry * (0.42 + d.dip * 0.25), 0, 0, 7); g.fill();
          g.restore();
        }
        Object.assign(d.o, { x: d.x + shake, y: d.y + dent + ry * 0.35 - d.z, s: d.r * 1.72, hop: 0 });
        if (d.z > d.r * 0.5) flying.push(d); else drawDancer(g, d.o, world.tools, { beat: world.beat, power: 0.5 });
      }
      // Whoever is high up is in front of everybody else, turning about the middle.
      for (const d of flying) drawTumbling(g, d.o, d.o.x, d.o.y - d.o.s * 0.46, d.turns * 6.2832 * Math.min(1, d.air / d.long), world.tools, { beat: world.beat * 2, power: 0.7 });
    },
  };
  return self;
}
