// A sticky ball falls onto the page. It rolls wherever the finger goes and everybody
// it touches is stuck to it and rolls along, head over heels. With all of them on it
// swells up until it is as big as the screen, and bursts.

import { randFloat as rand } from '../../../engine/rand.js';
import { crew, fall, fling, release } from './crew.js';

const DOTS = ['#ffffff', '#ffd93a', '#8fe0ff', '#ff8fc0', '#b8f07a'];

export function createBall(world, me) {
  const { audio, fx, sparks, L } = world, { u } = L, { life, cuts, things } = me, people = crew(world, life, cuts, me.owned, { few: 11, many: 24 });
  const o = { x: world.w / 2, y: -90 * u, vx: 0, vy: 0, h: 0, r: 50 * u, sq: 0, vsq: 0 }, dots = [];
  for (let i = 0; i < 14; i++) { const z = 1 - (i + 0.5) / 7, a = i * 2.4, q = Math.sqrt(1 - z * z); dots.push({ v: [Math.cos(a) * q, Math.sin(a) * q, z], c: DOTS[i % 5] }); }
  let state = 'in', t = 0, idle = 0, still = 0, taps = 0, stuck = 0, drops = 0;
  people.forEach(b => { b.on = null; });
  const loose = () => people.filter(b => !b.on), size = () => Math.min(world.small * 0.21, (50 + stuck * 4) * u);
  // Turns everything on the ball the way it rolls.
  function roll(dx, dy) {
    const d = Math.hypot(dx, dy); if (d < 0.01) return;
    const a = d / o.r, ax = -dy / d, ay = dx / d, c = Math.cos(a), s = Math.sin(a);
    const turn = v => { const [x, y, z] = v, q = (ax * x + ay * y) * (1 - c); v[0] = x * c + ay * z * s + ax * q; v[1] = y * c - ax * z * s + ay * q; v[2] = z * c + (ax * y - ay * x) * s; };
    dots.forEach(p => turn(p.v)); people.forEach(b => b.on && turn(b.on));
  }
  function stick(b) {
    const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1; b.on = [dx / d * 0.95, dy / d * 0.95, 0.31]; stuck++;
    audio.slap(); audio.unstick(); life.call(b.id, 0.9, rand(1, 1.2)); world.sing(2); world.shake(6); o.vsq = -5; b.vsq = -8; fx.stars(b.x, b.y, 6, 40 * u);
    if (!loose().length) world.after(650, swell);
  }
  function swell() { if (state !== 'roll') return; state = 'swell'; t = 0; taps = 0; audio.strain(8); audio.rumble(); world.sing(3); }
  function burst() {
    if (state !== 'swell') return;
    state = 'burst'; t = 0; world.shake(26); audio.blast(); audio.bigBurp(0.8); audio.tada(); world.sing(4); world.flash();
    world.spray(o.x, o.y, DOTS, 60, 2.2, 200); sparks.smoke(o.x, o.y, 12, { size: 34 * u, spread: 0.9 });
    people.forEach((b, i) => { const v = b.on || [0, -1, 0], q = rand(500, 1050) * u; fling(b, v[0] * q + rand(-120, 120) * u, v[1] * q - rand(250, 600) * u, rand(-9, 9)); b.on = null; b.kk = i < 4 ? rand(2, 2.7) : rand(0.9, 1.3); b.x = o.x + v[0] * o.r; b.y = o.y + v[1] * o.r; if (i < 5) world.after(i * 90, () => life.call(b.id, 1, 1.2)); });
  }
  const self = {
    done: false,
    down(f) {
      idle = 0;
      if (state === 'swell') { taps++; o.vsq = 9; audio.squeak(); audio.boing(); world.shake(9); world.sing(1); if (taps > 3) burst(); return true; }
      if (state === 'burst') { const b = people.find(q => Math.hypot(q.x - f.x, q.y - f.y) < q.s * q.k * 0.5); if (b) { b.vy = -700 * u; b.vr = rand(-12, 12); life.call(b.id, 0.9); audio.boing(); world.sing(1); } return !!b; }
      audio.boing(); o.vsq = 5; return true;
    },
    move(f) { idle = 0; still = Math.max(0, still - Math.hypot(f.dx, f.dy) / (90 * u)); }, up() {}, help() { idle = 9; if (state === 'swell') burst(); },
    update(dt) {
      t += dt; idle += dt; still += dt; o.vsq += (-190 * o.sq - 9 * o.vsq) * dt; o.sq += o.vsq * dt;
      const f = world.finger(); if (f) idle = Math.min(idle, 0.5);
      for (const b of people) if (!b.on && state !== 'burst') { if (state !== 'roll' || (still <= 2.4 && t <= 13)) { b.x += (b.hx - b.x) * dt * 4; b.y += (b.hy - b.y) * dt * 4; } b.k += (1 - b.k) * dt * 6; b.rot = Math.sin(world.time * 5 + b.seed) * 0.08; if (state === 'roll' && Math.hypot(b.x - o.x, b.y - o.y) < o.r + b.s * 0.7) b.rot += Math.sin(world.time * 40) * 0.1; }
      // Nobody rolls it, or not for long enough: then they come running by themselves.
      if (state === 'roll' && (still > 2.4 || t > 13)) for (const b of people) if (!b.on) { const d = Math.hypot(o.x - b.x, o.y - b.y) || 1, v = 250 * u * dt; b.x += (o.x - b.x) / d * v; b.y += (o.y - b.y) / d * v; if (b.h <= 0) { b.vh = 330 * u; } }
      if (state === 'in') {
        o.vy += 2600 * u * dt; o.y += o.vy * dt; const y = L.floor * 0.45;
        if (o.y > y) { o.y = y; o.vy *= -0.5; o.vsq = -11; drops++; audio.boom(); audio.boing(); world.shake(16 / drops); life.quake(1 / drops); people.forEach(b => { b.vh = 380 * u; }); if (drops > 1) { state = 'roll'; t = 0; o.vy = 0; } }
      } else if (state === 'roll') {
        const near = loose().sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0], to = f && idle < 2.5 ? f : idle > 0.9 || t > 15 ? near : null;
        if (to) { const dx = to.x - o.x, dy = to.y - o.y, d = Math.hypot(dx, dy) || 1, a = Math.min(1, d / (60 * u)) * (to === f ? 3600 : 1500) * u; o.vx += dx / d * a * dt; o.vy += dy / d * a * dt; }
        const drag = Math.exp(-(to === f ? 4.2 : 3) * dt); o.vx *= drag; o.vy *= drag;
        const x = o.x, y = o.y, r = o.r * 0.9; o.x += o.vx * dt; o.y += o.vy * dt;
        for (const [k, v, a, b] of [['x', 'vx', r, world.w - r], ['y', 'vy', L.top + r * 0.6, L.floor - r]]) if (o[k] < a || o[k] > b) { if (Math.abs(o[v]) > 240 * u) { audio.boing(); o.vsq = -6; world.shake(7); world.sing(1); } o[k] = o[k] < a ? a : b; o[v] *= -0.62; }
        roll(o.x - x, o.y - y); o.r += (size() - o.r) * dt * 5;
        if (Math.hypot(o.vx, o.vy) > 120 * u) world.pulse('roll', 0.2, () => audio.footstep());
        for (const b of people) if (!b.on && Math.hypot(b.x - o.x, b.y - o.y) < o.r + b.s * 0.26) stick(b);
        world.pulse('bump', 0.7, () => { if (Math.hypot(o.vx, o.vy) > 200 * u) things.tap(o.x, o.y + o.r * 0.5); });
      } else if (state === 'swell') {
        const k = Math.min(1, t / 2.6 + taps * 0.14); o.x += (world.w / 2 - o.x) * dt * 4; o.y += (L.floor * 0.52 - o.y) * dt * 4; roll(Math.sin(t * 2) * 240 * u * dt, 200 * u * dt * (1 + k * 3));
        o.r += ((world.small * (0.24 + 0.17 * k)) - o.r) * dt * 5; world.shake(2 + k * 7); world.pulse('swell', 0.3 - k * 0.18, () => { audio.squeak(); o.vsq = rand(-5, 5); }); if (k >= 1) burst();
      } else {
        for (const b of people) { fall(b, dt, 1500 * u); b.k += (b.kk - b.k) * dt * 5; const r = b.s * 0.4; if (b.x < r || b.x > world.w - r) { b.x = Math.max(r, Math.min(world.w - r, b.x)); b.vx *= -0.8; b.vsq = -7; world.pulse('wall', 0.12, () => { audio.slap(); world.smack(b.x, b.y, 60 * u); }); } if (b.y > L.floor && b.vy > 0) { b.y = L.floor; b.vy *= -0.62; b.vsq = -8; world.pulse('floor', 0.12, () => { audio.boing(); world.sing(1); }); } }
        if (t > 2.6) self.done = true;
      }
    },
    draw(g) {
      const spot = b => [o.x + b.on[0] * o.r * 1.12, o.y + b.on[1] * o.r * 1.12, b.on[2]];
      for (const b of people) if (b.on) { const [x, y, z] = spot(b), flat = Math.hypot(b.on[0], b.on[1]); b.x = x; b.y = y; b.rot = Math.atan2(b.on[1], b.on[0]) + 1.571; b.k = (0.74 + 0.3 * z) * Math.max(0.9, o.r / (92 * u)); b.sq = Math.max(-0.36, (flat - 1) * 0.5); }
      for (const b of people) if (!b.on || b.on[2] < 0) life.draw(g, b);
      if (state !== 'burst') {
        const r = o.r * (state === 'swell' ? 1 + Math.sin(world.time * 40) * 0.012 : 1); g.save(); g.translate(o.x, o.y); g.scale(1 - o.sq * 0.5, 1 + o.sq);
        g.fillStyle = 'rgba(43,37,80,.18)'; g.beginPath(); g.ellipse(0, r * 1.02, r * 0.95, r * 0.24, 0, 0, 6.3); g.fill();
        g.fillStyle = '#ff5f9e'; g.beginPath(); g.arc(0, 0, r, 0, 6.3); g.fill(); g.save(); g.clip();
        for (const p of dots) if (p.v[2] > -0.1) { const [x, y, z] = p.v; g.fillStyle = p.c; g.beginPath(); g.save(); g.translate(x * r, y * r); g.rotate(Math.atan2(y, x)); g.scale(Math.max(0.12, z), 1); g.arc(0, 0, r * 0.24, 0, 6.3); g.restore(); g.fill(); }
        const s = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r); s.addColorStop(0, 'rgba(255,255,255,.55)'); s.addColorStop(0.45, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(120,20,90,.35)'); g.fillStyle = s; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
        g.strokeStyle = '#6b2a5a'; g.lineWidth = 3 * u; g.stroke(); g.restore();
      }
      for (const b of people.filter(q => q.on && q.on[2] >= 0).sort((p, q) => p.on[2] - q.on[2])) life.draw(g, b);
    },
    look: () => ({ state, x: o.x, y: o.y, left: loose().length, near: (loose()[0] || {}).x, busy: state !== 'in' }),
    stop() { release(world, life, people); people.forEach(b => { b.on = null; }); },
  };
  return self;
}
