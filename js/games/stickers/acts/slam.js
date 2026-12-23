// The book claps shut with everybody inside. Arms and legs stick out. A finger knocks
// on it, something rumbles, and it bursts open: all of them on springs, or as flat as
// pancakes, or one of them as big as the screen.

import { pick, randFloat as rand } from '../../../engine/rand.js';
import { crew, release } from './crew.js';



export function createSlam(world, me) {
  const { audio, fx, sparks, L } = world, { u } = L, { life, cuts } = me, people = crew(world, life, cuts, me.owned, { few: 9, many: 12 }), ways = ['springs', pick(['flat', 'giant'])];
  let state = 'warn', t = 0, round = 0, way = '', taps = 0, sq = 0, vsq = 0, snap = null, idle = 0;
  const cover = { w: Math.min(world.w * 0.62, L.floor * 0.5) }; cover.h = cover.w * 1.3; cover.x = world.w / 2; cover.y = L.top + (L.floor - L.top) * 0.52;
  people.forEach(b => { b.rest = [b.hx, b.hy]; });
  // Everybody gets a place all over the screen, big, on a spring from the middle.
  function places() {
    const n = people.length, cols = L.tall ? 3 : 4, rows = Math.ceil(n / cols), w = world.w / cols, h = (L.floor - L.top) / rows;
    people.forEach((b, i) => { const r = Math.floor(i / cols), left = Math.min(cols, n - r * cols), c = i % cols; b.tx = (c + 0.5 + (cols - left) / 2) * w + rand(-0.08, 0.08) * w; b.ty = L.top + (r + 0.5) * h; b.tk = Math.min(w * 1.12, h * 1.02) / b.s; b.vx = b.vy = 0; b.big = false; });
    if (way === 'giant') { const b = people[round % n]; b.big = true; b.tx = world.w / 2; b.ty = (L.top + L.floor) / 2; b.tk = L.giant / b.s; cuts.ahead(b.id); people.splice(people.indexOf(b), 1); people.push(b); }
  }
  function shut() { state = 'shut'; t = 0; snap = me.snap(); audio.whoosh(); audio.whistle(); }
  function closed() { state = 'closed'; t = 0; taps = 0; vsq = -9; snap = null; audio.boom(); audio.slap(); audio.crash(); world.shake(26); world.smack(cover.x, cover.y, cover.w * 0.7); sparks.smoke(cover.x, cover.y + cover.h * 0.4, 14, { size: 32 * u, spread: 1 }); if (round === 0) ways[1] === 'giant' && cuts.ahead(people[1].id); }
  function open() {
    if (state !== 'closed') return;
    way = ways[round % ways.length]; places(); state = 'open'; t = 0; round++; audio.blast(); audio.spring(6); audio.tada(); world.shake(24); world.flash(); world.sing(4); world.spray(cover.x, cover.y, ['#ff5f8a', '#ffd93a', '#8fe0ff', '#b8f07a', '#ffffff'], 50, 2, 180);
    people.forEach((b, i) => { b.x = cover.x; b.y = cover.y; b.k = 0.2; b.rot = rand(-1, 1); b.h = 0; if (i % 2 === 0) world.after(60 + i * 60, () => life.call(b.id, 0.9, rand(1, 1.25))); });
    if (way === 'flat') { audio.squeak(); world.after(150, () => audio.raspberry(0.7)); }
  }
  const self = {
    done: false,
    down(f) {
      idle = 0;
      if (state === 'closed') { if (t < 0.25) return true; taps++; vsq = 11; world.shake(9 + taps * 3); audio.thud(); world.after(110, () => { pick([audio.giggle, audio.squeak, audio.boing])(); life.call(pick(people).id, 0.5, 1.3); }); world.sing(1); fx.stars(f.x, f.y, 5, 40 * u); if (taps > 2) world.after(170, open); return true; }
      if (state === 'open') { const b = [...people].reverse().find(q => Math.hypot(q.x - f.x, q.y - f.y) < q.s * q.k * 0.46); if (!b) return false; b.vx += rand(-1500, 1500) * u; b.vy += pick([-1, 1]) * 1600 * u; b.puff = 1; b.vsq = 10; life.call(b.id, 0.9); audio.spring(rand(0, 7) | 0); if (way === 'flat') audio.pop(); world.sing(2); fx.stars(b.x, b.y, 7, 60 * u); return true; }
      return true;
    },
    move(f) { if (state === 'open') { idle = 0; const b = people.find(q => Math.hypot(q.x - f.x, q.y - f.y) < q.s * q.k * 0.4); if (b && f.on !== b) { f.on = b; b.vx += f.dx * 30; b.vy += f.dy * 30; audio.boing(); world.sing(1); } } }, up() {},
    help() { if (state === 'closed') self.down({ x: cover.x, y: cover.y }); else if (state === 'open') idle = 9; },
    // Both halves of the page swing up and meet in the middle.
    back(g, drawPage) {
      if (state === 'warn' || state === 'open' || state === 'end') { drawPage(); return; }
      g.fillStyle = '#8a5fd0'; g.fillRect(-30, -30, world.w + 60, world.h + 60); g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + world.time * 0.4, r = world.w + world.h; g.beginPath(); g.moveTo(cover.x, cover.y); g.lineTo(cover.x + Math.cos(a) * r, cover.y + Math.sin(a) * r); g.lineTo(cover.x + Math.cos(a + 0.26) * r, cover.y + Math.sin(a + 0.26) * r); g.fill(); }
      if (state === 'shut' && snap) {
        const k = Math.min(1, t / 0.42), a = k * k * 1.571, H = L.floor, n = 14, half = world.w / 2;
        for (const d of [-1, 1]) for (let i = 0; i < n; i++) { const q0 = i / n, q1 = (i + 1) / n, x0 = half * q0 * Math.cos(a), x1 = half * q1 * Math.cos(a), z = 1 + q1 * Math.sin(a) * 0.55, h = H * z; g.drawImage(snap, (d < 0 ? 0.5 - q1 / 2 : 0.5 + q0 / 2) * snap.width, 0, snap.width / 2 / n, snap.height * (L.floor / world.h), half + (d < 0 ? -x1 : x0), H / 2 - h / 2, Math.max(0.6, x1 - x0 + 0.8), h); g.fillStyle = `rgba(30,20,70,${0.4 * k * (d < 0 ? 1 : 0.6)})`; g.fillRect(half + (d < 0 ? -x1 : x0), H / 2 - h / 2, x1 - x0 + 0.8, h); }
      }
    },
    update(dt) {
      t += dt; idle += dt; vsq += (-230 * sq - 9 * vsq) * dt; sq += vsq * dt;
      if (state === 'warn') { for (const b of people) { b.x += (b.hx - b.x) * dt * 7; b.y += (b.hy - b.y) * dt * 7; b.k += (1 - b.k) * dt * 6; b.rot = Math.sin(world.time * 34 + b.seed) * 0.08; } world.shake(3); world.pulse('warn', 0.25, () => audio.rumble()); if (t > 0.85) shut(); }
      if (state === 'shut' && t > 0.42) closed();
      if (state === 'closed') { world.pulse('knock', 0.55, () => { vsq = rand(4, 7); world.shake(4); pick([audio.thud, audio.boing, audio.squeak])(); }); if (t > 2.6 || (t > 1.5 && idle > 1.4 && taps)) open(); }
      if (state === 'open') {
        for (const b of people) { b.vx += ((b.tx - b.x) * 95 - 3.4 * b.vx) * dt; b.vy += ((b.ty - b.y) * 95 - 3.4 * b.vy) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.k += (b.tk * (way === 'giant' && !b.big ? 0.8 : 1) - b.k) * Math.min(1, dt * 9); b.rot += (Math.max(-0.7, Math.min(0.7, b.vx / (1500 * u))) - b.rot) * Math.min(1, dt * 12); b.puff = Math.max(0, (b.puff || 0) - dt * 0.5); }
        if (t > 0.5) world.pulse('sway', 0.5, () => { const b = pick(people); b.vx += rand(-500, 500) * u; b.vy += rand(-500, 500) * u; audio.boing(); });
        if (t > (idle > 2 ? 3.4 : 6.5)) { if (round < ways.length) { people.forEach(b => { b.sq = 0; }); shut(); } else { state = 'end'; t = 0; world.sing(3); } }
      }
      if (state === 'end' && t > 0.3) self.done = true;

    },
    draw(g) {
      if (state === 'warn') { for (const b of people) life.draw(g, b); return; }
      if (state === 'shut') return;
      if (state === 'closed') {
        // Arms, legs and tails look out on all sides.
        const w = cover.w * (1 - sq * 0.4), h = cover.h * (1 + sq * 0.5), k = Math.min(1, t * 9);
        people.forEach((b, i) => { const a = i / people.length * 6.283 + 0.3, x = Math.cos(a), y = Math.sin(a), q = 1 / Math.max(Math.abs(x) / 0.5, Math.abs(y) / 0.5), wig = Math.sin(world.time * 13 + b.seed) * 0.12; cuts.draw(g, b.id, cover.x + x * q * w * 0.98 * k, cover.y + y * q * h * 0.98 * k, b.s * 0.9, { rot: a + 1.571 + wig, lift: 3 * u, sy: 1 + sq, mood: 'dizzy' }); });
        me.drawCover(g, cover.x, cover.y, w, h, Math.sin(world.time * 30) * 0.03 * Math.min(1, taps * 0.6)); return;
      }
      if (way !== 'flat' && state === 'open') for (const b of people) coil(g, b, cover.x, cover.y);
      for (const b of people) { const o = way === 'flat' && !b.puff ? { sq: b.sq } : null; if (o) b.sq = Math.max(-0.36, Math.sin(world.time * 5 + b.seed) * 0.1); if (o && b.k > 0.5) { g.save(); g.translate(b.x, b.y); g.scale(1.32, 0.56); g.translate(-b.x, -b.y); life.draw(g, b); g.restore(); b.sq = o.sq; } else life.draw(g, b); }
    },
    look: () => ({ state, way, round, x: cover.x, y: cover.y, people: people.map(b => [b.x, b.y]), busy: state === 'closed' || state === 'open' }),
    stop() { release(world, life, people); snap = null; },
  };
  function coil(g, b, x0, y0) {
    const d = Math.hypot(b.x - x0, b.y - y0), a = Math.atan2(b.y - y0, b.x - x0), r = Math.min(15 * u, b.s * b.k * 0.14), n = 48; if (d < 20 * u) return;
    g.save(); g.translate(x0, y0); g.rotate(a); g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[r * 0.6, '#4b4668'], [r * 0.32, '#e4e8f4']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= n; i++) { const q = i / n; g.lineTo(q * d + Math.cos(q * 56) * r * 0.5, Math.sin(q * 56) * r); } g.stroke(); } g.restore();
  }

  return self;
}
