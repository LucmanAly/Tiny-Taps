// The explosion: the new color shoots out of the pot, runs over the whole
// screen with a face as big as the phone in it, and pours away again.

import { drawFace } from '../../engine/face.js';
import { COLORS } from './cast.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const RISE = 0.34, STAY = 1.75, POUR = 0.85;

export function createFlood(world) {
  let t = -1, id = null, from = [0, 0], poke = 0, spots = [], behind = null, mood = 'laugh', look = [0, 0];
  const edge = Array.from({ length: 30 }, (_, i) => 0.82 + (i * 0.618 % 1) * 0.36);
  const self = {
    get on() { return t >= 0; },
    get covered() { return t >= RISE && t < RISE + STAY; },
    // `then` runs while nothing else can be seen.
    start(color, x, y, then, feeling = 'laugh') { t = 0; id = color; from = [x, y]; behind = then; mood = feeling; poke = 0; look = [0, 0]; spots = Array.from({ length: 12 }, (_, i) => ({ x: i * 0.618 % 1, y: i * 0.37 % 1, r: 0.03 + (i * 0.29 % 1) * 0.05 })); },
    tap(x, y) { poke = 1; look = [clamp((x - world.w / 2) / world.w * 2, -1, 1), clamp((y - world.h / 2) / world.h * 2, -1, 1)]; },
    stop() { t = -1; behind = null; },
    update(dt) {
      if (t < 0) return;
      t += dt; poke = Math.max(0, poke - dt * 2.2);
      if (t >= RISE && behind) { const go = behind; behind = null; go(); }
      if (t > RISE + STAY + POUR) t = -1;
    },
    draw(g) {
      if (t < 0) return;
      const { w, h, small, L } = world, { color, dark } = COLORS[id];
      if (t < RISE) {
        const k = (t / RISE) ** 1.6, R = Math.hypot(w, h) * 1.25 * k + 20;
        for (const [c, more] of [[dark, 9 * L.u], [color, 0]]) {
          g.fillStyle = c; g.beginPath();
          edge.forEach((e, i) => { const a = i / edge.length * 6.283, d = (R + more) * (1 + (e - 1) * (1 - k * 0.5)); g[i ? 'lineTo' : 'moveTo'](from[0] + Math.cos(a) * d, from[1] + Math.sin(a) * d); });
          g.fill();
        }
        return;
      }
      const s = t - RISE, away = clamp((s - STAY) / POUR, 0, 1), y0 = away ? away * away * (h * 1.35) - 0.02 * h : -40;
      // Its upper edge runs down in long drips once it pours away.
      g.save(); g.beginPath();
      g.moveTo(-20, h + 30); g.lineTo(-20, y0);
      if (away) {
        const n = L.tall ? 7 : 11, up = i => (i % 2 ? h * (0.09 + 0.15 * (edge[i * 3 % 30] - 0.6)) : -h * 0.02) * Math.min(1, away * 2.4), at = i => [(i - 0.5) / (n - 1) * w, y0 - up(i)];
        for (let i = 0; i < n; i++) { const [x, y] = at(i), [x2, y2] = at(i + 1); g.quadraticCurveTo(x, y, (x + x2) / 2, (y + y2) / 2); }
      }
      g.lineTo(w + 20, y0);
      g.lineTo(w + 20, h + 30); g.closePath();
      g.fillStyle = color; g.fill(); g.clip();
      const inn = clamp(s / 0.28, 0, 1), face = [w / 2, h * 0.47 + (away ? away * away * h * 0.9 : 0)], far = Math.hypot(w, h);
      // Rays turn around the face and rings run out from under it.
      g.fillStyle = '#ffffff'; g.globalAlpha = 0.13;
      g.beginPath();
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + world.time * (world.quiet ? 0.1 : 0.45); g.moveTo(...face); g.lineTo(face[0] + Math.cos(a) * far, face[1] + Math.sin(a) * far); g.lineTo(face[0] + Math.cos(a + 0.34) * far, face[1] + Math.sin(a + 0.34) * far); g.closePath(); }
      g.fill();
      g.strokeStyle = '#ffffff';
      for (let i = 0; i < 3; i++) { const q = (s * 0.75 + i / 3) % 1; g.globalAlpha = (1 - q) * 0.32; g.lineWidth = small * 0.09 * (1 - q); g.beginPath(); g.arc(face[0], face[1], small * (0.35 + q * 0.75), 0, 7); g.stroke(); }
      g.fillStyle = dark; g.globalAlpha = 0.22;
      for (const b of spots) { const q = (b.y + world.time * 0.07) % 1; g.beginPath(); g.arc(b.x * w, (1 - q) * h * 1.1, b.r * small * 1.4, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      const pop = inn < 1 ? inn * (1.75 - 0.75 * inn) : 1 + Math.sin(s * 9) * 0.02, r = small * (L.tall ? 0.4 : 0.36) * pop, wob = Math.sin(world.time * 26) * poke * 0.1;
      // Both hands are pressed flat against the glass, and wave in turn.
      for (const side of [-1, 1]) {
        const wave = Math.sin(world.time * 7 + side) * (world.quiet ? 0.1 : 0.32), hx = face[0] + side * Math.min(w * 0.36, r * 1.75), hy = face[1] + (L.tall ? -r * 1.35 : -r * 0.35), q = r * 0.17;
        g.save(); g.translate(hx, hy + Math.sin(world.time * 5 + side * 2) * r * 0.05); g.rotate(side * 0.25 + wave); g.scale(pop, pop);
        g.lineCap = 'round';
        for (const [c, more] of [[dark, r * 0.05], [color, 0]]) {
          g.fillStyle = g.strokeStyle = c;
          g.beginPath(); g.ellipse(0, 0, q * 1.5 + more, q * 1.4 + more, 0, 0, 7); g.fill();
          g.lineWidth = q * 0.95 + more * 2; g.beginPath();
          for (const a of [-0.62, -0.05, 0.5]) { g.moveTo(Math.sin(a) * q, -Math.cos(a) * q); g.lineTo(Math.sin(a) * q * 2.6, -Math.cos(a) * q * 2.6); }
          g.moveTo(-side * q, 0); g.lineTo(-side * q * 2.2, -q * 0.5); g.stroke();
        }
        g.fillStyle = 'rgba(255, 255, 255, 0.28)'; g.beginPath(); g.ellipse(0, q * 0.1, q * 0.85, q * 0.7, 0, 0, 7); g.fill();
        g.restore();
      }
      g.translate(...face); g.scale(1 + wob, 1 - wob); g.rotate(Math.sin(world.time * 3) * 0.05);
      // Rosy cheeks, then the face itself.
      g.fillStyle = 'rgba(255, 255, 255, 0.2)';
      for (const side of [-1, 1]) { g.beginPath(); g.ellipse(side * r * 0.86, r * 0.3, r * 0.2, r * 0.14, 0, 0, 7); g.fill(); }
      drawFace(g, 0, 0, r, { mood: poke > 0.55 ? 'oh' : mood, look: poke > 0 ? look : [Math.sin(world.time * 2) * 0.5, 0] });
      g.restore();
    },
  };
  return self;
}
