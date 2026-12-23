// A giant rubber band. A finger pulls it, lets go, and somebody is shot right at the
// glass, where they stay stuck. When the glass is full they all slide down squeaking.
// A tap shoots straight to where it was.

import { pick, randFloat as rand } from '../../../engine/rand.js';
import { crew, fall, fling, release } from './crew.js';

export function createSling(world, me) {
  const { audio, fx, sparks, L } = world, { u } = L, { life, cuts, things } = me, people = crew(world, life, cuts, me.owned, { few: 9, many: 12 });
  const seat = { x: world.w / 2, y: L.floor - 66 * u }, arm = Math.min(world.w * 0.36, 210 * u), band = { x: seat.x, y: seat.y, vx: 0, vy: 0 }, stuck = [], line = people.slice();
  let state = 'load', t = 0, idle = 0, up = null, pull = null, shots = 0, tight = 0;
  people.forEach(b => { b.st = 'wait'; });
  const big = b => Math.min(L.giant * 0.62, world.small * 0.56) / b.s;
  function load() { up = line.shift() || null; if (!up) { state = 'slide'; t = 0; audio.squeak(); world.sing(3); return; } state = 'load'; t = 0; up.st = 'jump'; up.from = [up.x, up.y]; audio.spring(shots % 6); cuts.ahead(up.id); if (line[0]) cuts.ahead(line[0].id); }
  function shoot(tx, ty) {
    const b = up; up = null; state = 'fly'; t = 0; shots++; b.st = 'fly'; b.from = [b.x, b.y, b.k]; b.to = [Math.max(world.w * 0.16, Math.min(world.w * 0.84, tx)), Math.max(L.top + world.small * 0.2, Math.min(L.floor * 0.8, ty))]; b.ft = 0; b.spin = pick([-1, 1]) * 6.283 * 2;
    band.vx = (seat.x - band.x) * 26; band.vy = (seat.y - band.y) * 26; pull = null; audio.twang(); audio.whoosh(); life.call(b.id, 1, 1.25); world.sing(1); world.shake(5);
  }
  function hit(b) {
    b.st = 'stuck'; [b.x, b.y] = b.to; b.rot = rand(-0.5, 0.5); b.vsq = 0; b.sq = -0.34; b.k = big(b); stuck.push(b);
    world.shake(15); audio.slap(); audio.splat(); world.smack(b.x, b.y, b.s * b.k * 0.55); world.sing(3); fx.stars(b.x, b.y, 10, b.s * b.k * 0.5); life.quake(0.5); things.tap(b.x, b.y);
    stuck.forEach(q => { if (q !== b) q.vsq = 5; });
  }
  const self = {
    done: false,
    down(f) {
      idle = 0; f.pull = false;
      if (state === 'ready' && up) { pull = f; f.from = [f.x, f.y]; audio.strain(1); return true; }
      const b = [...stuck].reverse().find(q => Math.hypot(q.x - f.x, q.y - f.y) < q.s * q.k * 0.42);
      if (b) { b.vsq = 9; life.call(b.id, 0.9); audio.squeak(); world.sing(1); if (state === 'slide') b.vy += 160 * u; return true; }
      return false;
    },
    move(f) { idle = 0; if (f === pull) { f.pull = f.pull || Math.hypot(f.x - f.from[0], f.y - f.from[1]) > 14 * u; } },
    up(f) {
      if (f !== pull || !up) return;
      if (!f.pull) { band.x = seat.x; band.y = seat.y + 50 * u; shoot(f.x, f.y < seat.y - 40 * u ? f.y : L.floor * 0.4); return; }
      shoot(seat.x + (seat.x - band.x) * 3.4, seat.y - 130 * u + (seat.y - band.y) * 3.6);
    },
    help() { if (state === 'ready' && up && !pull) { band.y = seat.y + 70 * u; shoot(rand(0.2, 0.8) * world.w, rand(0.3, 0.7) * L.floor); } },
    update(dt) {
      t += dt; idle += dt; const held = pull && world.finger() ? pull : null;
      if (pull && !world.finger()) pull = null;
      if (state === 'load') {
        if (!up) { load(); return; }
        const k = Math.min(1, t / 0.32), [x, y] = up.from; up.x = x + (seat.x - x) * k; up.y = y + (seat.y - y) * k - Math.sin(k * 3.14) * 130 * u; up.k += (1.15 - up.k) * k; up.rot = k * 6.283; if (k === 1) { state = 'ready'; t = 0; up.rot = 0; up.vsq = -7; band.vy = 420 * u; audio.boing(); }
      } else if (state === 'ready') {
        tight = held && held.pull ? tight + dt : 0;
        if (held && held.pull) { const dx = held.x - held.from[0], dy = held.y - held.from[1], d = Math.hypot(dx, dy) || 1, m = 128 * u * (1 - Math.exp(-d / (120 * u))); band.x = seat.x + dx / d * m; band.y = seat.y + dy / d * m; band.vx = band.vy = 0; up.rot = Math.sin(world.time * 40) * 0.05 * (m / (128 * u)); world.pulse('strain', 0.28, () => audio.strain(Math.round(m / (22 * u)))); if (tight > 3.2) { shoot(seat.x + (seat.x - band.x) * 3.4, seat.y - 130 * u + (seat.y - band.y) * 3.6); } }
        if (up) { up.x = band.x; up.y = band.y - up.s * 0.2; if ((idle > 2.4 && !held) || (t > (shots ? 1.7 : 3) && !(held && held.pull))) { idle = 0.6; pull = null; self.help(); } }
      }
      if (!(held && held.pull)) { band.vx += ((seat.x - band.x) * 420 - 9 * band.vx) * dt; band.vy += ((seat.y - band.y) * 420 - 9 * band.vy) * dt; band.x += band.vx * dt; band.y += band.vy * dt; }
      for (const b of people) {
        if (b.st === 'wait') { b.x += (b.hx - b.x) * dt * 4; b.y += (b.hy - b.y) * dt * 4; b.k += (1 - b.k) * dt * 5; if (b.h <= 0) world.pulse(`cheer${b.seed}`, 0.9 + b.seed * 0.1, () => { b.vh = 260 * u; }); b.rot = Math.sin(world.time * 6 + b.seed) * 0.07; }
        if (b.st === 'fly') { b.ft += dt; const k = Math.min(1, b.ft / 0.38), e = k * k; b.x = b.from[0] + (b.to[0] - b.from[0]) * k; b.y = b.from[1] + (b.to[1] - b.from[1]) * k - Math.sin(k * 3.14) * 60 * u; b.k = b.from[2] + (big(b) - b.from[2]) * e; b.rot = b.spin * k; world.pulse('puff', 0.03, () => sparks.smoke(b.x, b.y, 1, { size: 14 * u, spread: 0.1, ttl: 0.4 })); if (k === 1) { hit(b); if (state === 'fly') { state = 'load'; t = 0; up = null; load(); } } }
      }
      // All the way down the glass, slower and faster, with a squeak.
      if (state === 'slide') {
        if (t < 0.7) { for (const b of stuck) b.rot += Math.sin(world.time * 50 + b.seed) * 0.02; world.shake(3); }
        else for (const b of stuck) { if (b.st !== 'drop') { b.st = 'drop'; fling(b, rand(-20, 20) * u, rand(0, 60) * u, rand(-0.5, 0.5)); } fall(b, dt, (260 + 420 * Math.max(0, Math.sin(world.time * 5 + b.seed))) * u * Math.min(3, t)); b.sq = 0.1; world.pulse('slidey', 0.17, () => audio.squeak()); }
        if (t > 1 && stuck.every(b => b.y > L.floor + b.s) || t > 4) { state = 'end'; t = 0; audio.crash(); audio.tada(); world.shake(20); stuck.forEach(b => { b.y = L.floor + b.s * 0.5; b.k = 1; fling(b, rand(-300, 300) * u, -rand(900, 1500) * u, rand(-9, 9)); }); world.sing(4); }
      }
      if (state === 'end') { for (const b of stuck) fall(b, dt, 1700 * u); if (t > 1) self.done = true; }
    },
    draw(g) {
      for (const b of people) if (b.st === 'wait') life.draw(g, b);
      for (const b of stuck) life.draw(g, b);
      // The band stands in front of them.
      const top = seat.y - 24 * u, rope = (w, c, d) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(seat.x - arm, top + d); g.lineTo(band.x - 24 * u, band.y + 12 * u + d); g.quadraticCurveTo(band.x, band.y + 24 * u + d, band.x + 24 * u, band.y + 12 * u + d); g.lineTo(seat.x + arm, top + d); g.stroke(); };
      if (state !== 'end') { rope(13 * u, '#7a1f4d', 0); rope(8 * u, '#ff5f8a', 0); }
      if (up) life.draw(g, up);
      if (state !== 'end') { rope(13 * u, '#7a1f4d', 16 * u); rope(8 * u, '#ff7ba2', 16 * u); for (const d of [-1, 1]) { g.fillStyle = '#d99a4a'; g.strokeStyle = '#6b4a3a'; g.lineWidth = 3 * u; g.beginPath(); g.roundRect(seat.x + d * arm - 12 * u, top - 28 * u, 24 * u, 130 * u, 9 * u); g.fill(); g.stroke(); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(seat.x + d * arm, top - 30 * u, 16 * u, 0, 6.3); g.fill(); g.stroke(); } }
      for (const b of people) if (b.st === 'fly') life.draw(g, b);
    },
    look: () => ({ state, x: seat.x, y: seat.y, left: line.length, shots, busy: state !== 'end' }),
    stop() { release(world, life, people); },
  };
  load();
  return self;
}
