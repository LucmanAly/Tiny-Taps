// Somebody crumples the paper up into a ball, with it inside! A finger kicks and
// throws the ball from wall to wall until it bursts open again.

import { randFloat as rand } from '../../../engine/rand.js';
import { drawCut } from '../cutout.js';

const INK = '#3a3357', ENOUGH = 7, LONG = 15;

export function createBall(world, me) {
  const { audio, fx, sparks, L } = world, { u } = L, { cut } = me, R = Math.min(world.small * 0.21, L.floor * 0.17);
  const p = { ...me.at, vx: 0, vy: 0, rot: 0, vr: 0, sq: 0, vsq: 0 }, ball = crumple();
  let state = 'press', t = 0, run = 0, hits = 0, held = null, k = 0, shut = 1;
  const enter = n => { state = n; t = 0; };
  // The ball: crooked faces with bits of the picture on them.
  function crumple() {
    const n = Math.ceil(R * 2.5 * world.dpr), c = document.createElement('canvas'), g = c.getContext('2d'), z = n / 2.5; c.width = c.height = n; g.translate(n / 2, n / 2); g.scale(z / R / 1, z / R / 1); g.scale(R, R);
    const rim = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * 6.283, r = rand(0.86, 1.06); return [Math.cos(a) * r, Math.sin(a) * r]; }), mid = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.283 + 0.3, r = rand(0.35, 0.55); return [Math.cos(a) * r, Math.sin(a) * r]; });
    const faces = []; rim.forEach((q, i) => { const m = Math.floor(i / 13 * 6), a = mid[m], b = mid[(m + 1) % 6]; faces.push([q, rim[(i + 1) % 13], a]); if (i % 2) faces.push([rim[(i + 1) % 13], a, b]); }); mid.forEach((q, i) => faces.push([q, mid[(i + 1) % 6], [rand(-0.1, 0.1), rand(-0.1, 0.1)]]));
    const line = f => { g.beginPath(); f.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); };
    line(rim); g.fillStyle = '#ffffff'; g.fill();
    faces.forEach((f, i) => { g.save(); line(f); g.clip(); g.fillStyle = me.colors[i % me.colors.length]; g.globalAlpha = 0.5; g.fillRect(-1.2, -1.2, 2.4, 2.4); g.globalAlpha = 1; g.rotate(rand(0, 6)); g.translate(rand(-0.7, 0.7), rand(-0.7, 0.7)); g.drawImage(cut.little, -1.6 * cut.fx, -1.6 * cut.fy, 3.2 * cut.fx, 3.2 * cut.fy); g.restore(); line(f); g.fillStyle = i % 3 ? `rgba(43,37,80,${(i % 5) * 0.045})` : 'rgba(255,255,255,.34)'; g.fill(); g.lineWidth = 0.022; g.strokeStyle = 'rgba(58,51,87,.45)'; g.stroke(); });
    line(rim); g.lineWidth = 0.06; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke();
    return c;
  }
  function kick(vx, vy) { p.vx = vx; p.vy = vy; p.vr = vx / R * 0.8; p.vsq = 7; audio.whoosh(); audio.crunch(); if (Math.random() < 0.5) me.call(0.7, 1.25); }
  function bump(x, y, force) {
    if (force < 260 * u) return;
    p.vsq = -9; world.shake(8); audio.thud(); audio.crunch(); world.pulse('hit', 0.14, () => { hits++; shut = Math.max(0.2, 1 - hits / ENOUGH); world.sing(2); const col = me.colors[hits % me.colors.length]; world.splat(x, y, col, 25 * u); world.spray(x, y, col, 12, 1.1); if (hits % 2) me.call(0.8, 1 + hits * 0.05); if (hits >= ENOUGH) open(); });
  }
  function open() { enter('open'); audio.boom(); audio.tada(); me.call(1); world.shake(16); fx.stars(p.x, p.y, 14, R * 1.6); world.spray(p.x, p.y, me.colors, 34, 1.6); sparks.smoke(p.x, p.y, 8, { spread: 0.9 }); }
  const self = {
    done: false, exit: null,
    down(f) {
      if (state !== 'fly') return false;
      const d = Math.hypot(f.x - p.x, f.y - p.y);
      if (d < R * 1.5) { held = f; f.ballX = f.x; f.ballY = f.y; p.vsq = 6; audio.squeak(); return true; }
      kick((p.x - f.x) / (d || 1) * 900 * u + rand(-120, 120) * u, (p.y - f.y) / (d || 1) * 900 * u - 380 * u); fx.burst(f.x, f.y, me.colors[0], 30 * u, 7); return true;
    },
    move(f) { if (held === f) { f.vx = f.dx * 0.5 + (f.vx || 0) * 0.5; f.vy = f.dy * 0.5 + (f.vy || 0) * 0.5; } else if (state === 'fly' && !held && Math.hypot(f.x - p.x, f.y - p.y) < R) { held = f; audio.squeak(); } },
    up(f) { if (held !== f) return; held = null; if (state === 'fly') { const v = Math.hypot(f.vx || 0, f.vy || 0); if (v < 2.5) kick(rand(-500, 500) * u, -1050 * u); else { const q = Math.min(1500 * u, v * 85) / v; kick(f.vx * q, f.vy * q - 160 * u); } } },
    help() { held = null; if (state === 'fly') kick((p.x < world.w / 2 ? 1 : -1) * 800 * u, -950 * u); },
    update(dt) {
      t += dt; p.vsq += (-230 * p.sq - 12 * p.vsq) * dt; p.sq = Math.max(-0.36, Math.min(0.36, p.sq + p.vsq * dt));
      if (state === 'press') {
        k = Math.min(1, t / 0.95); world.pulse('crunch', 0.13, () => { audio.crunch(); audio.rustle(); world.shake(4); }); p.y = me.at.y + (L.floor * 0.42 - me.at.y) * k;
        if (k === 1) { enter('fly'); kick(rand(-360, 360) * u, -560 * u); }
      } else if (state === 'fly') {
        run += dt; if (run > LONG) { open(); return; }
        if (held) { p.vx = (held.x - p.x) * 18; p.vy = (held.y - p.y) * 18; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vx / R * dt; if (run > 1 && t > 6) { held = null; } return; }
        t = 0; p.vy += 1500 * u * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const x0 = R, x1 = world.w - R, y0 = L.page.y0 * 0.4 + R, y1 = L.floor - R;
        if (p.x < x0 || p.x > x1) { const v = Math.abs(p.vx); p.x = p.x < x0 ? x0 : x1; bump(p.x < world.w / 2 ? 8 * u : world.w - 8 * u, p.y, v); p.vx *= -0.86; p.vr *= -1; }
        if (p.y < y0) { const v = Math.abs(p.vy); p.y = y0; bump(p.x, rand(L.page.y0, L.floor * 0.5), v); p.vy = Math.abs(p.vy) * 0.8; }
        if (p.y > y1) { const v = p.vy; p.y = y1; if (v > 420 * u) bump(p.x, y1 + R * 0.8, v); p.vy = v > 200 * u ? -v * 0.76 : 0; p.vx *= 0.985; p.vr = p.vx / R; }
      } else if (state === 'open') {
        const e = Math.min(1, t / 0.55); p.y += (L.floor * 0.5 - p.y) * dt * 5; p.x += (world.w / 2 - p.x) * dt * 5; p.rot = Math.sin(t * 30) * 0.16 * Math.exp(-t * 2.4); p.s = R * 2 + (me.at.s * 0.86 - R * 2) * (1 + Math.sin(e * 3.14) * 0.24) * e;
        if (t > 0.5 && t < 1.2) world.pulse('shake', 0.12, () => audio.rustle());
        if (t > 1.7) { self.done = true; self.exit = { x: p.x, y: p.y, s: p.s, rot: 0 }; }
      }
    },
    draw(g) {
      if (state === 'press') { const q = 1 - k; drawCut(g, cut, p.x, p.y, me.at.s * (0.24 + 0.76 * q * q) * 1.04, { sx: 1 - Math.abs(Math.sin(t * 17)) * 0.42 * k, sy: 1 - Math.abs(Math.cos(t * 13)) * 0.42 * k, rot: Math.sin(t * 25) * 0.24 * k, wave: 24 * u * k, phase: t * 30 }); if (k > 0.72) drawBall(g, (k - 0.72) / 0.28); return; }
      if (state === 'open') { drawCut(g, cut, p.x, p.y, p.s, { rot: p.rot, lift: 9 * u, sx: 1 + Math.sin(t * 26) * 0.06 * Math.exp(-t * 2), wave: 8 * u * Math.exp(-t * 2), phase: t * 24 }); return; }
      if (shut < 0.92) { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); drawCut(g, cut, 0, 0, R * (2.1 + (1 - shut) * 1.5), { rot: Math.sin(world.time * 14) * 0.08 }); g.restore(); }
      drawBall(g, 1);
    },
    look: () => ({ state, x: p.x, y: p.y, count: hits, busy: state === 'fly' }),
  };
  function drawBall(g, a) { g.save(); g.globalAlpha = a * 0.18; g.fillStyle = '#2b2550'; g.beginPath(); g.ellipse(p.x, L.floor - 4 * u, R * 0.9, R * 0.2, 0, 0, 6.3); g.fill(); g.globalAlpha = a; g.translate(p.x, p.y); g.scale(1 - p.sq * 0.6, 1 + p.sq); g.rotate(p.rot); g.drawImage(ball, -R * 1.25, -R * 1.25, R * 2.5, R * 2.5); g.restore(); }
  return self;
}
