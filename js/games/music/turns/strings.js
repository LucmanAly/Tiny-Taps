// A guitar as big as the screen. The band sits on its strings; pulled and let
// go, a string throws them off, and they land on another one and make it sound.

import { randFloat as rand, pick } from '../../../engine/rand.js';
import { drawDancer, drawTumbling } from '../dancer.js';
import { INK, RAINBOW } from '../instruments.js';

const ENOUGH = 20;

export function strings(world, api) {
  const { L, band, lights, sparks, fx, audio } = world, { w, h, u, tall } = L, count = tall ? 5 : 4;
  const top = L.top + (tall ? 0.15 : 0.2) * h, bottom = L.crowd - (tall ? 26 : 10) * u, G = 1900 * u;
  const lines = Array.from({ length: count }, (_, i) => ({ y: top + (bottom - top) * (i / (count - 1)), a: 0, ph: 0, glow: 0, grip: null, color: RAINBOW[[6, 5, 3, 1, 0][i + (tall ? 0 : 1)]], thick: (4 + i * 1.5) * u, curl: 0 }));
  const riders = api.members.map((o, i) => { Object.assign(o, { empty: false, move: pick(['wave', 'sway', 'bounce']), rot: 0 }); const on = lines[Math.min(count - 1, 1 + (i % (count - 1)))]; return { o, on, x: w * (0.17 + 0.66 * (i + 0.5) / api.members.length), y: on.y - h * 0.3, vy: 0, vx: 0, air: true, goal: lines.indexOf(on), s: Math.min(L.small * 0.44, h * 0.3) }; });
  let state = 'play', t = 0, plucks = 0, snapped = false;
  band.part('guitar', 0);

  const reach = (line, x) => { let y = line.a * Math.sin(Math.PI * x / w) * Math.cos(line.ph); if (line.grip) { const { gx, dy } = line.grip; y += dy * (x < gx ? x / gx : (w - x) / (w - gx)); } return y; };
  // From the thickest string at the bottom up: root, fifth, octave, third, fifth.
  function sound(line, vol) {
    const c = api.song.chordAt(Math.floor(band.step)), k = count - 1 - lines.indexOf(line) + (tall ? 0 : 1), root = 40 + (((c[0] - 40) % 12) + 12) % 12, up = [0, c[2] - c[0], 12, 12 + c[1] - c[0], 12 + c[2] - c[0]][k];
    band.play('guitar', root + up, { vol }); if (vol > 1.4) band.play('guitar', root + up + 12, { vol: 0.8 });
  }
  // `a` is how far the string swings; everybody on it goes up accordingly.
  function pluck(line, a, x = w / 2) {
    plucks++;
    line.a = Math.min(Math.max(line.a, a), h * 0.14); line.ph = 0; line.glow = 1;
    sound(line, 0.9 + a / (60 * u));
    lights.thump(0.6 + a / (90 * u)); lights.note(x, line.y - 12, line.color, 44 * u); fx.burst(x, line.y, line.color, (18 + a * 0.3), 8);
    if (a > 60 * u) { world.shake(6 + a / (14 * u)); audio.twang(); lights.flash(0.3); lights.ring(x, line.y, line.color, a * 3.2); world.crowd.cheer(0.9); }
    for (const r of riders) if (!r.air && r.on === line) {
      const near = Math.sin(Math.PI * r.x / w) * 0.5 + 0.5;
      r.air = true; r.vy = -Math.sqrt(2 * G * Math.min(h * 0.75, (a * 3.4 + 34 * u) * near)); r.vx = rand(-1, 1) * a * 1.6; r.spin = a > 46 * u ? pick([-1, 1]) * 9 : 0; r.goal = Math.floor(rand(0, count));
      if (a > 46 * u) api.shout(r.o);
    }
    if (plucks >= ENOUGH && t > 5) ending();
  }
  function ending() {
    if (state !== 'play') return;
    state = 'solo'; t = 0; lines.forEach(q => { q.grip = null; });
    for (let i = 0; i < 12; i++) world.after(i * 85, () => { const q = lines[count - 1 - (i % count)]; q.a = 46 * u; q.ph = 0; q.glow = 1; sound(q, 1.2); lights.thump(0.7); lights.note(rand(0.2, 0.8) * w, q.y, q.color, 48 * u); });
    world.after(1120, () => {
      state = 'bang'; t = 0; snapped = true;
      lines.forEach(q => { q.a = 96 * u; q.ph = 0; q.glow = 1; sound(q, 1.8); });
      riders.forEach(r => { r.air = true; r.vy = -Math.sqrt(2 * G * h * rand(0.7, 1)); r.vx = rand(-1, 1) * w * 0.3; r.spin = pick([-1, 1]) * 11; });
      audio.boom(); audio.twang(); band.play('crash', null, { vol: 1.6 }); lights.flash(1.3); world.shake(22); world.crowd.cheer(1.4);
      for (let i = 0; i < 4; i++) world.after(i * 130, () => { sparks.burst(w * (0.2 + 0.2 * i), h * rand(0.25, 0.5), pick(['star', 'heart', 'rings']), L.small * 0.32, 4 * u); api.celebrate.burst(w * (0.2 + 0.2 * i), h * 0.4, { count: 14, sound: false }); });
    });
  }
  function letGo(f) {
    const { line } = f, { grip } = line;
    f.line = null; line.grip = null;
    if (!grip) return;
    const a = Math.abs(grip.dy);
    line.a = 0; pluck(line, Math.max(18 * u, a), grip.gx);
  }
  const nearest = y => lines.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a));

  const self = {
    done: false, alone: false,
    down(f) {
      if (state !== 'play') { fx.stars(f.x, f.y, 6, 30); return; }
      const line = nearest(f.y);
      f.from = f.y;
      if (Math.abs(line.y - f.y) < 46 * u && !line.grip) { f.line = line; line.grip = { gx: Math.max(30, Math.min(w - 30, f.x)), dy: 0, creak: 0 }; line.glow = 1; band.play('guitar', 64, { vol: 0.35 }); } else pluck(line, 26 * u, f.x);
    },
    move(f) {
      if (state !== 'play') return;
      if (f.line) {
        const { grip } = f.line;
        if (!grip) { f.line = null; return; }
        grip.gx = Math.max(30, Math.min(w - 30, f.x)); grip.dy = f.y - f.from;
        const step = Math.floor(Math.abs(grip.dy) / (15 * u)); if (step > grip.creak) audio.strain(step * 3); grip.creak = step;
        // It can only be pulled so far.
        if (Math.abs(grip.dy) > h * 0.17) letGo(f);
      } else for (const q of lines) if ((f.y - q.y) * (f.y - f.dy - q.y) < 0 && !q.grip) pluck(q, Math.min(46, 16 + Math.abs(f.dy)) * u, f.x);
    },
    up(f) { if (f.line) letGo(f); },
    help() { const r = riders.find(q => !q.air), q = r ? r.on : lines[1]; q.glow = 1; q.a = Math.max(q.a, 14 * u); q.ph = 0; audio.pluck(4); lights.ring(r ? r.x : w / 2, q.y, '#ffffff', 90 * u); },
    look: () => ({ state, plucks, lines: lines.map(q => q.y) }),
    update(dt) {
      t += dt;
      if (state === 'play' && t > 18) ending();
      if (state === 'bang' && t > 1.9) self.done = true;
      for (const q of lines) { q.ph += dt * 34; q.a *= Math.exp(-3.1 * dt); q.glow = Math.max(0, q.glow - dt * 1.5); if (snapped) q.curl = Math.min(1, q.curl + dt * 1.4); }
      for (const r of riders) {
        const { o } = r;
        if (r.air) {
          const y0 = r.y; r.vy += G * dt; r.y += r.vy * dt; r.x += r.vx * dt;
          if (r.x < w * 0.12 || r.x > w * 0.88) { r.x = Math.max(w * 0.12, Math.min(w * 0.88, r.x)); r.vx *= -0.7; }
          o.rot += (r.spin || 0) * dt;
          if (r.vy > 0) for (const q of lines) { const y = q.y + reach(q, r.x); if (!snapped && lines.indexOf(q) >= r.goal && y0 <= y + 2 && r.y >= y) { land(r, q); break; } }
          if (r.y > h + r.s && !snapped) { r.y = -r.s * 0.2; r.vy = 0; r.goal = 0; }
        } else { r.y = r.on.y + reach(r.on, r.x); o.rot *= Math.exp(-14 * dt); }
      }
    },
    draw(g) {
      // The neck of the guitar, with its frets.
      const a = top - 34 * u, b = bottom + 30 * u, wood = g.createLinearGradient(0, a, 0, b);
      wood.addColorStop(0, '#7a4a34'); wood.addColorStop(0.5, '#5e3527'); wood.addColorStop(1, '#43241e');
      g.save(); g.globalAlpha = 0.93; g.fillStyle = wood; g.strokeStyle = INK; g.lineWidth = 5 * u; g.beginPath(); g.rect(-20, a, w + 40, b - a); g.fill(); g.stroke(); g.globalAlpha = 1;
      const n = tall ? 4 : 7; for (let i = 0; i < n; i++) { const x = w * (i + 0.6) / n; g.strokeStyle = INK; g.lineWidth = 6.5 * u; g.beginPath(); g.moveTo(x, a + 3); g.lineTo(x, b - 3); g.stroke(); g.strokeStyle = '#b08a5c'; g.lineWidth = 3 * u; g.stroke(); if (i % 2) { g.fillStyle = '#fff3d8'; for (const y of [0.3, 0.7]) { g.beginPath(); g.arc(x - w / n / 2, a + (b - a) * y, 9 * u, 0, 7); g.fill(); } } }
      g.lineCap = 'round';
      for (const q of lines) {
        const path = () => { g.beginPath(); for (let i = 0; i <= 26; i++) { const x = -10 + (w + 20) * i / 26, c = q.curl * 1.3, y = q.y + reach(q, Math.max(0, Math.min(w, x))) - (c ? Math.sin(i * 0.9 + t * 14) * 50 * u * c + c * c * h * 0.3 * (i / 26) : 0); g[i ? 'lineTo' : 'moveTo'](c ? x * (1 - c * 0.7) : x, y); } };
        if (q.curl >= 1) continue;
        path(); if (q.glow > 0) { g.globalAlpha = q.glow * 0.5; g.strokeStyle = q.color; g.lineWidth = q.thick * 5; g.stroke(); g.globalAlpha = 1; }
        g.strokeStyle = INK; g.lineWidth = q.thick + 5 * u; g.stroke(); g.strokeStyle = q.color; g.lineWidth = q.thick; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = q.thick * 0.3; g.stroke();
      }
      g.restore();
      for (const r of [...riders].sort((p, q) => p.y - q.y)) {
        const { o } = r; Object.assign(o, { x: r.x, y: r.y + 4 * u, s: r.s, hop: 0 });
        if (!r.spin || !r.air) { drawDancer(g, { ...o, rot: 0 }, world.tools, { beat: world.beat + r.x, power: 0.55 }); continue; }
        drawTumbling(g, o, o.x, o.y - r.s * 0.46, o.rot, world.tools, { beat: world.beat * 2, power: 0.6 });
      }
    },
  };
  function land(r, q) {
    r.on = q; r.air = false; r.y = q.y; r.o.rot = 0; r.o.vsq = -4; r.spin = 0; r.vx = 0;
    const a = Math.min(24 * u, r.vy * 0.018); r.vy = 0;
    if (q.a < a) { q.a = a; q.ph = 0; } q.glow = Math.max(q.glow, 0.6); sound(q, 0.45);
  }
  return self;
}
