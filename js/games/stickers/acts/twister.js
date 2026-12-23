// A whirlwind takes everybody along. Stirring with a finger makes it spin faster and
// grow; when it can grow no more it throws them all at the glass, one after the other.

import { pick, randFloat as rand } from '../../../engine/rand.js';
import { crew, fall, fling, release } from './crew.js';

const DUST = ['#ffffff', '#d9cdf5', '#bfe6ff', '#ffe6b8'], FULL = 9;

export function createTwister(world, me) {
  const { audio, fx, sparks, L } = world, { u } = L, { life, cuts, things } = me, people = crew(world, life, cuts, me.owned, { few: 12, many: 24 });
  const o = { x: world.w / 2, y: L.floor * 0.93, vx: 0, a: 0, lean: 0 }, bits = [];
  let state = 'come', t = 0, power = 0, out = [], idle = 0, size = 0, turn = 0;
  people.forEach((b, i) => { b.in = false; b.q = 0.16 + 0.8 * ((i * 0.618) % 1); b.p = i * 2.4; });
  const tall = () => (L.floor - L.top) * (0.5 + 0.48 * Math.min(1, power / FULL)) * size, wide = q => (24 + 120 * q ** 1.25) * u * (0.8 + 0.75 * Math.min(1, power / FULL)) * size;
  const mid = q => o.x + Math.sin(world.time * 3.2 + q * 3.4) * 17 * u * q + o.lean * q * tall() * 0.4;
  function burst() {
    if (state !== 'spin') return;
    state = 'throw'; t = 0; out = people.slice().sort(() => rand(-1, 1)); audio.blast(); audio.whoosh(); audio.tada(); world.shake(26); world.flash(); world.sing(4); sparks.smoke(o.x, L.floor * 0.6, 14, { size: 36 * u, spread: 1.2 });
    people.forEach((b, i) => { b.st = 'air'; b.wait = 0.05 + i * 0.13; fling(b, Math.cos(b.a) * 420 * u, -rand(300, 900) * u, rand(-9, 9)); });
  }
  const self = {
    done: false,
    down(f) {
      idle = 0; if (state === 'throw') { const b = people.find(q => Math.hypot(q.x - f.x, q.y - f.y) < q.s * q.k * 0.5); if (b) { b.vy = -700 * u; b.vr = rand(-14, 14); life.call(b.id, 0.9); audio.boing(); world.sing(1); } return !!b; }
      power += 0.35; audio.whoosh(); world.sing(2); fx.stars(f.x, f.y, 6, 50 * u); return true;
    },
    move(f) { idle = 0; if (state !== 'spin') return; power += Math.min(0.16, Math.hypot(f.dx, f.dy) / (520 * u)); world.pulse('gust', 0.24, () => { audio.whoosh(); world.sing(1); }); if (bits.length < 90) bits.push({ x: f.x, y: f.y, vx: f.dx * 9, vy: f.dy * 9, r: rand(4, 9) * u, t: 0, c: pick(DUST) }); },
    up() {}, help() { power += 2.5; audio.whoosh(); },
    update(dt) {
      t += dt; idle += dt; const f = world.finger(); size = state === 'throw' ? Math.max(0, 1 - t * 1.6) : Math.min(1, size + dt * 1.6);
      if (state !== 'throw') {
        const x = f ? Math.max(world.w * 0.2, Math.min(world.w * 0.8, f.x)) : world.w * (0.5 + 0.2 * Math.sin(world.time * 0.9)), was = o.x; o.x += (x - o.x) * dt * 3.2; o.lean += (Math.max(-1, Math.min(1, (o.x - was) / (dt || 0.016) / (500 * u))) - o.lean) * dt * 4;
        power += dt * (idle > 1.2 ? 0.75 : 0.35); turn = 4.5 + Math.min(1, power / FULL) * 11; o.a += turn * dt;
        world.pulse('wind', 0.5, () => audio.puff()); world.shake(1 + power * 0.6); world.pulse('mess', 0.8, () => { things.tap(o.x, L.floor * rand(0.6, 0.95)); });
      }
      if (state === 'come' && t > 0.5) { state = 'spin'; audio.jet(); }
      people.forEach((b, i) => {
        if (state !== 'throw') {
          if (!b.in) { b.x += (b.hx - b.x) * dt * 3; b.y += (b.hy - b.y) * dt * 3; b.rot = Math.sin(world.time * 30 + b.seed) * 0.12; if (state === 'spin' && t > 0.55 + i * 0.12) { b.in = true; b.w = 0; audio.slurp(0.2); life.call(b.id, 0.7, 1.2); world.sing(1); b.from = [b.x, b.y]; } }
          else {
            b.w = Math.min(1, b.w + dt * 1.8); b.a = o.a * (1.25 - b.q * 0.45) + b.p; const q = b.q, r = wide(q) * 1.12, x = mid(q) + Math.cos(b.a) * r, y = o.y - tall() * q + Math.sin(b.a) * r * 0.24;
            b.x = b.from[0] + (x - b.from[0]) * b.w; b.y = b.from[1] + (y - b.from[1]) * b.w; b.z = Math.sin(b.a); b.k += ((0.72 + 0.24 * b.z + 0.3 * q) - b.k) * Math.min(1, dt * 10); b.rot += dt * (3 + power * 0.5) * (i % 2 ? 1 : -1);
          }
          return;
        }
        if (b.st === 'air') { b.wait -= dt; if (b.wait > 0) { fall(b, dt, 500 * u); b.k += (1.1 - b.k) * dt * 4; if (b.y > L.floor * 0.95) { b.y = L.floor * 0.95; b.vy = -500 * u; } const r = b.s * 0.4; if (b.x < r || b.x > world.w - r) { b.x = Math.max(r, Math.min(world.w - r, b.x)); b.vx *= -0.8; } } else if (i < 7) { b.st = 'glass'; b.t = 0; b.f = [b.x, b.y, b.k]; b.to = [rand(0.24, 0.76) * world.w, L.top + rand(0.25, 0.75) * (L.floor - L.top)]; cuts.ahead(b.id); } else { b.st = 'drop'; } }
        if (b.st === 'glass') { b.t += dt; const k = Math.min(1, b.t / 0.24), big = L.giant * 0.72 / b.s; b.x = b.f[0] + (b.to[0] - b.f[0]) * k; b.y = b.f[1] + (b.to[1] - b.f[1]) * k; b.k = b.f[2] + (big - b.f[2]) * k * k; b.rot += dt * 14; if (k === 1) { b.st = 'drop'; b.rot = rand(-0.4, 0.4); b.sq = -0.34; fling(b, rand(-90, 90) * u, -60 * u, 0); audio.slap(); world.smack(b.x, b.y, L.giant * 0.4); world.shake(14); life.call(b.id, 1); world.sing(2); } }
        else if (b.st === 'drop') { fall(b, dt, 1300 * u); b.k += (1.05 - b.k) * dt * 2.4; if (b.y > L.floor && b.vy > 0) { b.y = L.floor; b.vy *= -0.55; b.vsq = -7; world.pulse('floor', 0.12, () => audio.boing()); } }
      });
      // Paper, leaves and dust go round with them.
      if (state !== 'throw' && bits.length < 70) bits.push({ a: rand(0, 6.3), q: rand(0, 1), s: rand(0.8, 1.5), r: rand(2, 6) * u, t: 0, c: pick(DUST) });
      for (const b of bits) { b.t += dt; if (b.a !== undefined) { b.a += turn * dt * 1.2; b.q += dt * 0.35; const r = wide(b.q) * b.s; b.x = mid(b.q) + Math.cos(b.a) * r; b.y = o.y - tall() * b.q + Math.sin(b.a) * r * 0.24; } else { b.x += b.vx * dt; b.y += b.vy * dt; } }
      for (let i = bits.length - 1; i >= 0; i--) if (bits[i].t > 1.6 || bits[i].q > 1.05) bits.splice(i, 1);
      if (state === 'spin' && (power > FULL || t > 13) && people.every(b => b.in)) burst();
      if (state === 'throw' && t > 2.9) self.done = true;
    },
    draw(g) {
      if (state === 'throw') { for (const b of [...people].sort((p, q) => p.k - q.k)) life.draw(g, b); return; }
      for (const b of people) if (!b.in || b.z < 0) life.draw(g, b);
      const n = 15, h = tall(); g.save(); g.lineCap = 'round';
      for (let i = 0; i < n; i++) { const q = i / (n - 1), y = o.y - h * q, r = wide(q), x = mid(q), a = o.a * (1.5 - q * 0.5) + i * 1.3; g.globalAlpha = 0.34; g.fillStyle = i % 2 ? '#d5c8f2' : '#eef0ff'; g.beginPath(); g.ellipse(x, y, r, r * 0.26, 0, 0, 6.3); g.fill(); g.globalAlpha = 0.85; g.strokeStyle = '#ffffff'; g.lineWidth = (3 + q * 4) * u; g.beginPath(); g.ellipse(x, y, r, r * 0.26, 0, a, a + 1.7); g.stroke(); g.strokeStyle = '#a99ad6'; g.lineWidth = (2 + q * 2.5) * u; g.beginPath(); g.ellipse(x, y, r * 0.93, r * 0.23, 0, a + 2.6, a + 3.8); g.stroke(); }
      g.restore(); for (const b of bits) { g.globalAlpha = 0.8; g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.3); g.fill(); } g.globalAlpha = 1;
      // It has a face, and enjoys itself.
      me.face(g, mid(0.62), o.y - h * 0.62, wide(0.62) * 0.55, power > FULL * 0.6 ? 'laugh' : 'smile');
      for (const b of people) if (b.in && b.z >= 0) life.draw(g, b);
    },
    look: () => ({ state, x: o.x, y: L.floor * 0.5, power, busy: state === 'spin' }),
    stop() { release(world, life, people); },
  };
  return self;
}
