// The big pot. Two creatures jump in, a finger stirs them round and round until
// they are one color, and all that whirling makes the pot swell and swell.

import { drawFace } from '../../engine/face.js';
import { randFloat as rand } from '../../engine/rand.js';
import { RIM } from './art.js';
import { COLORS, mixOf } from './cast.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export function blend(a, b, k) { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; }

export function createPot(world, art) {
  let paints = [], m = 0, spin = 0, speed = 0, squash = 0, vs = 0, drops = [], mood = 'smile', moodFor = 0, blink = 2, full = null;
  const self = {
    x: 0, y: 0, rx: 100, high: 100, sink: 0, shown: true,
    get paints() { return paints; },
    get mixed() { return m; },
    get made() { return paints.length === 2 ? mixOf(...paints) : null; },
    get swell() { return 1 + m * 0.2; },
    empty() { paints = []; m = 0; speed = 0; full = null; },
    // Ready to paint with: nothing but one color inside.
    fill(id) { full = id; paints = []; m = 0; },
    get inside() { return full; },
    covers(x, y) { return Math.abs(x - self.x) < self.rx * 1.35 && y > self.y - self.rx * 0.75 && y < self.y + self.high * 1.35; },
    feel(name, s = 0.6) { mood = name; moodFor = s; },
    squish(k = 1) { vs -= 8 * k; },
    add(id) {
      if (paints.length >= 2) return false;
      paints.push(id); m = 0;
      self.squish(1.2); self.feel('laugh', 0.8);
      self.splash(id, 16);
      return true;
    },
    splash(id, n = 8, k = 1) {
      const { u } = world.L;
      for (let i = 0; i < n && drops.length < 70; i++) drops.push({ x: self.x + rand(-0.7, 0.7) * self.rx, y: self.y, vx: rand(-190, 190) * u * k, vy: -rand(170, 520) * u * k, r: rand(3, 9) * u, id });
    },
    // Some more stirring: k is about how many turns.
    stir(k, way = 1) {
      if (paints.length < 2 || m >= 1) return false;
      speed = clamp(speed + way * k * 9, -15, 15);
      m = Math.min(1, m + k / 3.1);
      return true;
    },
    update(dt) {
      vs += (-210 * squash - 12 * vs) * dt; squash = clamp(squash + vs * dt, -0.3, 0.3);
      speed *= Math.exp(-(paints.length === 2 ? 0.9 : 1.6) * dt);
      spin += (speed + (paints.length === 2 ? 0.7 : 0.25)) * dt;
      moodFor -= dt; blink -= dt; if (blink < -0.13) blink = rand(1.5, 4.5);
      const { u } = world.L;
      for (const d of drops) { d.vy += 1500 * u * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
      drops = drops.filter(d => d.y < world.h + 20);
      if (paints.length === 2 && Math.abs(speed) > 3) world.pulse('slosh', 0.16, () => self.splash(paints[Math.random() < 0.5 ? 0 : 1], 2, 0.6));
    },
    // Everything up to the front of the rim; whoever jumps in goes between.
    draw(g) {
      if (!self.shown) return;
      const { rx } = self, shake = m > 0.35 && !world.quiet ? (m - 0.3) * 5 * world.L.u : 0;
      const swell = self.swell, q = squash, x = self.x + rand(-1, 1) * shake, y = self.y + self.sink + rand(-1, 1) * shake * 0.6;
      g.save();
      g.translate(x, y + self.high); g.scale(swell * (1 - q), swell * (1 + q) * (self.high / rx) / 1.08); g.translate(0, -rx * 1.08);
      // The pot, its mouth, and the paint in it.
      world.paint(g, art.pot, 0, 0, rx);
      world.paint(g, art.back, 0, 0, rx);
      self.surface(g, rx);
      world.paint(g, art.lip, 0, 0, rx);
      const f = world.finger(), now = moodFor > 0 ? mood : paints.length === 2 ? (m > 0.72 ? 'oh' : Math.abs(speed) > 2.5 ? 'dizzy' : 'smile') : 'smile';
      const puffed = m * 0.12;
      if (m > 0.5) { g.fillStyle = `rgba(255, 120, 140, ${(m - 0.5) * 0.9})`; for (const side of [-1, 1]) { g.beginPath(); g.ellipse(side * rx * 0.5, rx * 0.78, rx * (0.13 + puffed), rx * (0.1 + puffed), 0, 0, 7); g.fill(); } }
      drawFace(g, 0, rx * 0.68, rx * 0.36, { mood: now, blink: blink < 0, look: f ? world.toward({ x: self.x, y: self.y + rx * 0.6 }, f) : [0, -0.6] });
      g.restore();
      for (const d of drops) { g.fillStyle = COLORS[d.id].dark; g.beginPath(); g.arc(d.x, d.y + d.r * 0.14, d.r * 1.12, 0, 7); g.fill(); g.fillStyle = COLORS[d.id].color; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); }
    },
    surface(g, rx) {
      const only = full || (paints.length === 1 ? paints[0] : null);
      if (!only && !paints.length) return;
      const a = 0.92, b = RIM - 0.05;
      g.save();
      g.beginPath(); g.ellipse(0, 0, rx * a, rx * b, 0, 0, 7); g.clip();
      g.scale(1, b / a);
      const R = rx * a * 1.04;
      if (only) {
        g.fillStyle = COLORS[only].color; g.fillRect(-R, -R, R * 2, R * 2);
        g.strokeStyle = COLORS[only].dark; g.globalAlpha = 0.35; g.lineWidth = rx * 0.05;
        for (let i = 0; i < 2; i++) { const k = (world.time * 0.5 + i / 2) % 1; g.beginPath(); g.arc(0, 0, R * k, 0, 7); g.stroke(); }
        g.globalAlpha = 1;
      } else {
        const goal = COLORS[mixOf(...paints)].color, k = clamp((m - 0.12) / 0.85, 0, 1), [ca, cb] = paints.map(id => blend(COLORS[id].color, goal, k));
        g.fillStyle = ca; g.fillRect(-R, -R, R * 2, R * 2);
        // The second color in arms that wind up tighter the more it is stirred.
        const arms = paints[0] === paints[1] ? 0 : 3, wind = 1.2 + m * 7;
        g.fillStyle = cb; g.save(); g.rotate(spin);
        for (let i = 0; i < arms; i++) {
          const from = i / arms * 6.283, wide = 3.1415 / arms;
          g.beginPath(); g.moveTo(0, 0);
          for (let s = 0; s <= 18; s++) { const d = s / 18; g.lineTo(Math.cos(from + d * wind) * R * d, Math.sin(from + d * wind) * R * d); }
          for (let s = 18; s >= 0; s--) { const d = s / 18; g.lineTo(Math.cos(from + wide + d * wind) * R * d, Math.sin(from + wide + d * wind) * R * d); }
          g.fill();
        }
        g.strokeStyle = 'rgba(255, 255, 255, 0.5)'; g.lineWidth = rx * 0.03; g.lineCap = 'round';
        for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, R * (0.3 + i * 0.25), i * 2.1, i * 2.1 + 0.9); g.stroke(); }
        g.restore();
      }
      g.restore();
      // The creatures bathing in it, whirled around.
      if (!full && m < 0.97) paints.forEach((id, i) => {
        const at = spin + i * Math.PI, d = paints.length === 1 ? 0 : rx * 0.5, x = Math.cos(at) * d, y = Math.sin(at) * d * b / a, r = rx * (paints.length === 1 ? 0.3 : 0.25) * (1 - m * 0.45) * (1 + Math.sin(at) * 0.12);
        const { color, dark } = COLORS[id];
        g.fillStyle = color; g.strokeStyle = id === 'white' ? '#8d86b4' : dark; g.lineWidth = r * 0.1;
        g.beginPath(); g.arc(x, y - r * 0.55, r, Math.PI * 0.86, Math.PI * 0.14); g.closePath(); g.fill(); g.stroke();
        drawFace(g, x, y - r * 0.62, r * 0.66, { mood: Math.abs(speed) > 3.5 ? 'dizzy' : 'laugh', look: [Math.cos(at), 0] });
      });
    },
  };
  return self;
}
