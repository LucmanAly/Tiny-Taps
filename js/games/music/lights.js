// Everything at the festival that shines or pumps: the lamps and their beams,
// the dancing floor, the loudspeakers, and the notes that fly out of the
// instruments. All of it is timed by the song.

import { randFloat as rand } from '../../engine/rand.js';
import { INK } from './instruments.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const PI = Math.PI, SOFT = 3;

export function createLights(world) {
  const beams = new Map(), signs = new Map(), sheet = document.createElement('canvas');
  let notes = [], rings = [], flash = 0, kick = 0, cones = [];

  // One cone of light, bright at the lamp and gone at the far end.
  function beam(color) {
    if (!beams.has(color)) {
      const c = document.createElement('canvas'); c.width = 96; c.height = 256;
      const g = c.getContext('2d'), far = g.createLinearGradient(0, 0, 0, 256), side = g.createLinearGradient(0, 0, 96, 0);
      far.addColorStop(0, color + 'e0'); far.addColorStop(0.5, color + '66'); far.addColorStop(1, color + '00');
      g.fillStyle = far; g.beginPath(); g.moveTo(42, 0); g.lineTo(54, 0); g.lineTo(96, 256); g.lineTo(0, 256); g.fill();
      side.addColorStop(0, '#00000000'); side.addColorStop(0.5, '#000000'); side.addColorStop(1, '#00000000');
      g.globalCompositeOperation = 'destination-in'; g.fillStyle = side; g.fillRect(0, 0, 96, 256);
      beams.set(color, c);
    }
    return beams.get(color);
  }
  // A note, painted once per color and shape.
  function sign(color, kind) {
    const key = color + kind;
    if (!signs.has(key)) {
      const c = document.createElement('canvas'); c.width = c.height = 96;
      const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.translate(48, 50);
      const path = () => { g.beginPath(); if (kind) { g.moveTo(-14, 20); g.lineTo(-14, -26); g.lineTo(22, -32); g.lineTo(22, 14); } else { g.moveTo(6, 20); g.lineTo(6, -30); g.quadraticCurveTo(10, -14, 24, -8); } };
      const heads = kind ? [[-22, 20], [14, 14]] : [[-3, 20]];
      const blobs = r => { for (const [x, y] of heads) { g.beginPath(); g.ellipse(x, y, r * 1.25, r, -0.3, 0, 7); g.fill(); } };
      g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 17; path(); g.stroke(); blobs(14);
      g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 9; path(); g.stroke(); blobs(10);
      signs.set(key, c);
    }
    return signs.get(key);
  }

  const self = {
    get kick() { return kick; },
    clear() { notes = []; rings = []; },
    // A note flies out of something at (x, y).
    note(x, y, color, size = 34 * world.L.u, { vx = null, vy = null } = {}) {
      if (notes.length > 70) notes.shift();
      notes.push({ x, y, vx: vx ?? rand(-90, 90) * world.L.u, vy: vy ?? -rand(130, 270) * world.L.u, art: sign(color, Math.random() < 0.5 ? 1 : 0), s: size * rand(0.8, 1.25), age: 0, ttl: rand(1, 1.7), wave: rand(0, 6) });
    },
    ring(x, y, color, size, ttl = 0.5) { rings.push({ x, y, color, size, age: 0, ttl }); },
    thump(k = 1) { kick = Math.max(kick, k); },
    flash(k = 1) { flash = Math.max(flash, k); },
    // A loudspeaker that was touched: its cone jumps out.
    speaker(x, y) { return world.L.speakers.findIndex(s => Math.abs(x - s.x) < s.w * 0.65 && y > s.y - s.h - 8 && y < s.y + 8); },
    boom(i) { cones[i] = 1.6; const s = world.L.speakers[i]; self.ring(s.x, s.y - s.h * 0.4, '#ffffff', world.small * 0.5); self.thump(1); },
    update(dt) {
      kick = Math.max(0, kick - dt * 5); flash = Math.max(0, flash - dt * 2.4);
      cones = cones.map(c => Math.max(0, (c || 0) - dt * 3));
      for (const n of notes) { n.age += dt; n.vx *= Math.exp(-dt); n.x += (n.vx + Math.sin(n.age * 5 + n.wave) * 50 * world.L.u) * dt; n.y += n.vy * dt; }
      notes = notes.filter(n => n.age < n.ttl && n.y > -60);
      for (const r of rings) r.age += dt; rings = rings.filter(r => r.age < r.ttl);
    },
    // The floor: tiles that light up in turn. `power` 0 is a dark stage.
    floor(g, colors, beat, power) {
      const { w, h, horizon, u } = world.L, cols = world.L.tall ? 6 : 10, rows = 6, step = Math.floor(beat), f = 1 - (beat - step), depth = h - horizon - 6 * u;
      const at = (c, r) => { const k = (r / rows) ** 1.7; return [w / 2 + (c - cols / 2) / cols * w * (1.02 + k * 1.1), horizon + 6 * u + depth * k]; };
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const on = ((c * 3 + r * 5 + step * 7) % 11) / 11, lit = on < 0.36 ? 0.16 + 0.55 * f * f : 0.07;
        g.globalAlpha = lit * power; g.fillStyle = colors[(c + r + step) % colors.length];
        const [x0, y0] = at(c, r), [x1] = at(c + 1, r), [x2, y2] = at(c + 1, r + 1), [x3] = at(c, r + 1);
        g.beginPath(); g.moveTo(x0 + 1, y0 + 1); g.lineTo(x1 - 1, y0 + 1); g.lineTo(x2 - 1, y2 - 1); g.lineTo(x3 + 1, y2 - 1); g.fill();
      }
      g.globalAlpha = 1;
    },
    // Loudspeakers push air on every beat of the drum.
    speakers(g, colors) {
      const { speakers, u } = world.L;
      speakers.forEach((s, i) => {
        const p = 1 + kick * 0.13 + (cones[i] || 0) * 0.55, r = Math.min(s.w * 0.36, s.h * 0.25);
        for (const [dy, k] of [[0.29, 1], [0.76, 0.62]]) {
          const y = s.y - s.h * dy, q = r * k * p;
          g.fillStyle = INK; g.beginPath(); g.arc(s.x, y, q * 1.12, 0, 7); g.fill();
          g.fillStyle = colors[(i + (k < 1 ? 1 : 0)) % colors.length]; g.beginPath(); g.arc(s.x, y, q, 0, 7); g.fill();
          g.fillStyle = '#2a2050'; g.beginPath(); g.arc(s.x, y, q * 0.72, 0, 7); g.fill();
          g.fillStyle = '#6a5aa8'; g.beginPath(); g.arc(s.x, y, q * 0.3 * p, 0, 7); g.fill();
          g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2 * u; g.beginPath(); g.arc(s.x, y, q * 0.52, 3.6, 4.8); g.stroke();
        }
      });
    },
    // Lamps, and what they point at: a finger, or by themselves with the beat.
    beams(g, colors, beat, power, aim = null) {
      const { lamps, h, w, u } = world.L, bar = Math.floor(beat / 4), long = Math.hypot(w, h) * 0.92;
      if (power > 0.02) {
        // All of them on one small sheet first, and that once over the stage: light
        // is soft anyway, and a beam across a whole screen is a lot to paint.
        const cw = Math.ceil(w / SOFT), ch = Math.ceil(h / SOFT);
        if (sheet.width !== cw || sheet.height !== ch) { sheet.width = cw; sheet.height = ch; }
        const p = sheet.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, cw, ch); p.scale(1 / SOFT, 1 / SOFT); p.globalCompositeOperation = 'lighter';
        lamps.forEach((l, i) => {
          const goal = aim ? -Math.atan2(aim[0] - l.x, aim[1] - l.y) : Math.sin(beat * PI / 4 + i * 1.9) * 0.55 * (i % 2 ? 1 : -1);
          l.a = (l.a ?? goal) + (goal - (l.a ?? goal)) * 0.2;
          p.save(); p.translate(l.x, l.y); p.rotate(l.a);
          p.globalAlpha = clamp(power * (0.42 + 0.3 * kick + (aim ? 0.2 : 0)), 0, 0.95);
          const wide = long * (aim ? 0.24 : 0.34);
          p.drawImage(beam(colors[(i + bar) % colors.length]), -wide / 2, 0, wide, long);
          p.restore();
        });
        g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(sheet, 0, 0, w, h); g.restore();
      }
      lamps.forEach((l, i) => {
        g.save(); g.translate(l.x, l.y); g.rotate(l.a || 0); g.strokeStyle = INK; g.lineWidth = 2.6 * u;
        g.fillStyle = '#4a3f78'; g.beginPath(); g.moveTo(-8 * u, -13 * u); g.lineTo(8 * u, -13 * u); g.lineTo(12 * u, 5 * u); g.lineTo(-12 * u, 5 * u); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = power > 0.02 ? colors[(i + bar) % colors.length] : '#6a6088'; g.beginPath(); g.ellipse(0, 5 * u, 11 * u, (4 + kick * 3) * u, 0, 0, 7); g.fill(); g.stroke(); g.restore();
      });
    },
    over(g) {
      for (const r of rings) { const k = r.age / r.ttl; g.globalAlpha = (1 - k) * 0.85; g.strokeStyle = r.color; g.lineWidth = r.size * 0.09 * (1 - k) + 1; g.beginPath(); g.arc(r.x, r.y, r.size * (0.15 + 0.85 * (1 - (1 - k) ** 2)), 0, 7); g.stroke(); }
      for (const n of notes) { g.globalAlpha = Math.min(1, (n.ttl - n.age) * 3); const s = n.s * Math.min(1, n.age * 9 + 0.3); g.save(); g.translate(n.x, n.y); g.rotate(Math.sin(n.age * 6 + n.wave) * 0.3); g.drawImage(n.art, -s / 2, -s / 2, s, s); g.restore(); }
      g.globalAlpha = 1;
      if (flash > 0.01) { g.fillStyle = `rgba(255, 250, 225, ${Math.min(0.8, flash * (world.quiet ? 0.15 : 0.6))})`; g.fillRect(-60, -60, world.w + 120, world.h + 120); }
    },
  };
  return self;
}
