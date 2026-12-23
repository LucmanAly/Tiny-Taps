// A shiny packet of stickers falls onto the page. A tap or a swipe tears it, and they
// all shoot out. A sticker that has never been unwrapped before gets its own moment,
// as big as the screen.

import { randFloat as rand } from '../../engine/rand.js';
import { kindOf } from './cast.js';

const SHINE = ['#ff5f9e', '#8a5cf0', '#3fa4ff', '#35c9b0', '#ffc93a', '#ff7a4a'];

// `deal` are the stickers inside, `fresh` those of them that are new.
export function createPacket(world, { life, cuts, deal, fresh, land }) {
  const { audio, fx, sparks, L } = world, { u } = L;
  const H = Math.min((L.floor - L.top) * 0.72, world.small * 0.86), W = H * 0.72, p = { x: world.w / 2, y: -H, vy: 0, rot: -0.3, vr: 0, sq: 0, vsq: 0, tear: 0, want: 0 };
  const queue = fresh.slice(0, 3), others = deal.filter(id => !queue.includes(id)), flying = [];
  let state = 'fall', t = 0, idle = 0, bumps = 0, star = null, halves = null;
  [...queue, ...others].forEach(id => { cuts.load(id); life.hear(id); }); queue.forEach(id => cuts.ahead(id));
  function rip(k) {
    if (state !== 'wait' && state !== 'fall') return;
    p.want = Math.min(1, p.want + k); p.vsq = 7; p.vr += rand(-3, 3); audio.rustle(); audio.scratch(); world.shake(5); world.sing(1); world.spray(p.x - W * 0.5 + W * p.tear, p.y - H * 0.34, SHINE, 9, 0.8); if (p.want >= 1) world.after(130, open);
  }
  function open() {
    if (state === 'out') return;
    state = 'out'; t = 0; halves = { t: 0 }; audio.blast(); audio.crackle(); audio.tada(); world.shake(18); world.flash(); world.spray(p.x, p.y, SHINE, 46, 1.8, 200); sparks.smoke(p.x, p.y, 8, { size: 28 * u, spread: 0.8 }); world.sing(4);
    others.forEach((id, i) => { const a = -1.571 + (i - (others.length - 1) / 2) * 0.62; flying.push({ id, x: p.x, y: p.y, vx: Math.cos(a) * 760 * u, vy: Math.sin(a) * 900 * u, rot: 0, vr: rand(-9, 9), k: 0.4, t: -i * 0.05, to: null }); if (i < 3) world.after(120 + i * 130, () => life.call(id, 0.7, 1.15)); });
    nextStar(0.55);
  }
  function nextStar(wait) { const id = queue.shift(); star = id ? { id, t: -wait, s: 0, called: false } : null; if (star) cuts.ahead(id); }
  const self = {
    done: false,
    down(f) { idle = 0; f.torn = 0; if (state === 'out') { if (star && star.t > 0.5) star.t = Math.max(star.t, 1.7); return !!star; } if (state === 'fall' && p.y < 0) return true; rip(0.36); return true; },
    move(f) { if (state !== 'wait') return; idle = 0; f.torn += Math.hypot(f.dx, f.dy); if (f.torn > 46 * u) { f.torn = 0; rip(0.17); } },
    up() {},
    help() { rip(0.36); },
    update(dt) {
      t += dt; idle += dt; p.vsq += (-210 * p.sq - 9 * p.vsq) * dt; p.sq += p.vsq * dt; p.vr += (-40 * p.rot - 5 * p.vr) * dt; p.rot += p.vr * dt; p.tear += (p.want - p.tear) * Math.min(1, dt * 14);
      if (state === 'fall') { p.vy += 3400 * u * dt; p.y += p.vy * dt; const y = L.top + (L.floor - L.top) * 0.52; if (p.y > y) { p.y = y; p.vy *= -0.32; p.vsq = -9; bumps++; audio.thud(); audio.rustle(); world.shake(12 / bumps); life.quake(0.8 / bumps); fx.burst(p.x, p.y + H * 0.5, '#ffffff', 60 * u, 10); if (bumps > 1) { state = 'wait'; p.vy = 0; } } }
      if (state === 'wait') { world.pulse('wiggle', 0.95, () => { p.vr = rand(2, 4) * (Math.random() < 0.5 ? -1 : 1); p.vsq = 4; audio.rustle(); }); if (idle > 2.6) { idle = 1.2; self.help(); } }
      if (halves) halves.t += dt;
      for (const o of flying) {
        o.t += dt; if (o.t < 0) continue;
        if (!o.to) { o.vy += 1500 * u * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt; o.k += (1.35 - o.k) * dt * 7; const r = L.s * 0.45; if (o.x < r || o.x > world.w - r) { o.x = Math.max(r, Math.min(world.w - r, o.x)); o.vx *= -0.8; audio.slap(); } if (o.t > 0.62) { o.to = land(o.id); o.f = [o.x, o.y, o.k, o.rot % 6.283]; o.t = 0; o.home = true; } }
        else { const k = Math.min(1, o.t / 0.36), e = k * k; o.x = o.f[0] + (o.to.x - o.f[0]) * k; o.y = o.f[1] + (o.to.y - o.f[1]) * e; o.k = o.f[2] + (o.to.s / L.s - o.f[2]) * k; o.rot = o.f[3] * (1 - k); if (k === 1) { o.over = true; o.to.arrive(); audio.pop(); } }
      }
      for (let i = flying.length - 1; i >= 0; i--) if (flying[i].over) flying.splice(i, 1);
      if (star) {
        star.t += dt; const q = star.t;
        if (q > 0 && !star.called) { star.called = true; audio.tada(); audio.sparkle(); life.call(star.id, 1); world.shake(12); world.sing(4); world.flash(); fx.stars(world.w / 2, (L.top + L.floor) / 2, 18, L.giant * 0.5); }
        if (q > 0) star.s = q < 1.7 ? Math.min(1, star.s + dt * 5) : star.s;
        if (q > 0.6 && q < 1.6) world.pulse('newone', 0.36, () => fx.stars(world.w * rand(0.2, 0.8), L.floor * rand(0.2, 0.8), 5, 60 * u));
        if (q > 1.75) { flying.push({ id: star.id, x: world.w / 2, y: (L.top + L.floor) / 2, to: land(star.id), f: [world.w / 2, (L.top + L.floor) / 2, L.giant * 0.92 / L.s, 6.283], t: 0, k: 1, rot: 0 }); audio.whoosh(); nextStar(0.18); }
      }
      if (state === 'out' && !star && !flying.length && t > 0.7) self.done = true;
    },
    draw(g) {
      if (star && star.t > 0) {
        // Turning rays behind the new one.
        const x = world.w / 2, y = (L.top + L.floor) / 2, r = world.w + world.h, k = Math.min(1, star.t * 4) * (star.t > 1.6 ? 0.5 : 1); g.save(); g.globalAlpha = 0.5 * k; g.fillStyle = '#2b2550'; g.fillRect(-30, -30, world.w + 60, world.h + 60); g.globalAlpha = 0.55 * k; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + world.time * 0.9; g.fillStyle = SHINE[i % 6]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a + 0.225) * r, y + Math.sin(a + 0.225) * r); g.fill(); } g.restore();
        const s = L.giant * 0.92 * (1 - (1 - star.s) ** 3) * (1 + Math.sin(star.t * 16) * 0.05 * Math.max(0, 1 - star.t)); cuts.draw(g, star.id, x, y - Math.abs(Math.sin(star.t * 7)) * 22 * u, s, { rot: (1 - star.s) * -5 + Math.sin(star.t * 5) * 0.12, lift: 18 * u, mood: 'laugh' });
      }
      if (state !== 'out' || (halves && halves.t < 0.9)) {
        const q = halves ? halves.t : 0; for (const top of [false, true]) { g.save(); g.translate(p.x + (top ? 1 : -0.3) * q * 300 * u, p.y + (top ? -1 : 0.6) * q * 380 * u + q * q * 1500 * u); g.rotate(p.rot + (top ? 1 : -0.4) * q * 5 + (top && !halves ? p.tear * 0.07 : 0)); g.scale(1 - p.sq * 0.5, 1 + p.sq); foil(g, top); g.restore(); }
      }
      for (const o of flying) if (o.t >= 0) cuts.draw(g, o.id, o.x, o.y, L.s * o.k * (kindOf(o.id) === 'treat' ? 0.8 : 1), { rot: o.rot, lift: 10 * u, mood: 'laugh' });
    },
    look: () => ({ state, x: p.x, y: p.y, tear: p.tear, star: star && star.id }),
  };
  // One half of the bag; the tear runs along under the top seam.
  function foil(g, top) {
    const cut = -H * 0.34, n = 14, zig = i => cut + (i % 2 ? 1 : -1) * H * 0.012, rip = -W / 2 + W * p.tear, gap = top && !halves ? -p.tear * H * 0.03 : 0;
    g.save(); g.beginPath(); if (top) { g.rect(-W, -H, W * 2, H + cut); } else g.rect(-W, cut, W * 2, H * 2); if (halves) { g.beginPath(); g.moveTo(-W * 0.6, top ? -H : H); for (let i = 0; i <= n; i++) g.lineTo(-W * 0.6 + i / n * W * 1.2, zig(i)); g.lineTo(W * 0.6, top ? -H : H); g.closePath(); } g.clip(); g.translate(0, gap);
    const s = g.createLinearGradient(-W / 2, -H / 2, W / 2, H / 2); SHINE.forEach((c, i) => s.addColorStop(i / 5, c)); g.fillStyle = s; g.strokeStyle = '#4a2a6a'; g.lineWidth = 4 * u; g.lineJoin = 'round';
    const teeth = 16, d = H * 0.02, path = () => { g.beginPath(); for (let i = 0; i <= teeth; i++) g.lineTo(-W / 2 + i / teeth * W, -H / 2 + (i % 2 ? d : 0)); for (let i = 0; i <= teeth; i++) g.lineTo(W / 2 - i / teeth * W, H / 2 - (i % 2 ? d : 0)); g.closePath(); };
    path(); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.28)'; for (let i = -3; i < 4; i++) { const x = i * W * 0.36 + ((world.time * 90 * u) % (W * 0.36)); g.beginPath(); g.moveTo(x, -H); g.lineTo(x + W * 0.1, -H); g.lineTo(x - W * 0.5, H); g.lineTo(x - W * 0.6, H); g.fill(); } g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-W, -H * 0.5, W * 2, H * 0.055); g.fillRect(-W, H * 0.445, W * 2, H * 0.055); g.restore(); path(); g.stroke();
    // A big star with a face that cannot wait.
    const r = W * 0.36, y = H * 0.07; g.fillStyle = '#ffe14a'; g.strokeStyle = '#ffffff'; g.lineWidth = r * 0.2; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.571, q = i % 2 ? r * 0.56 : r; g.lineTo(Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.stroke(); g.fill(); g.strokeStyle = '#6b4a3a'; g.lineWidth = 3 * u; g.stroke(); world.face(g, 0, y + r * 0.04, r * 0.46, p.want > 0.3 ? 'oh' : 'laugh');
    g.restore();
    if (top || halves || p.tear < 0.02) return;
    g.fillStyle = '#2b1740'; g.beginPath(); g.moveTo(-W / 2, cut - p.tear * H * 0.035); for (let i = 0; i <= n; i++) { const x = -W / 2 + (rip + W / 2) * i / n; g.lineTo(x, zig(i) + (1 - i / n) * H * 0.02); } g.closePath(); g.fill();
  }
  audio.plummet(0.5);
  return self;
}
