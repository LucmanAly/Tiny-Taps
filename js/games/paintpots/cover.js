// After the bomb the whole screen is thick with paint, and the child wipes it
// clean: the sponge takes off exactly what it touches.

import { randFloat as rand } from '../../engine/rand.js';
import { RAINBOW } from '../../engine/sparks.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createCover(world, x0, y0) {
  const { L, audio, fx, paints: paint } = world, { w, h, small } = L, c = document.createElement('canvas'), q = c.getContext('2d'), k = Math.min(world.dpr, 1.5);
  const cols = Math.max(6, Math.round(w / (small * 0.09))), rows = Math.max(6, Math.round(h / (small * 0.09))), cells = new Uint8Array(cols * rows);
  let grow = 0, wiped = 0, away = 0, foam = 0;
  c.width = Math.floor(w * k); c.height = Math.floor(h * k);
  q.setTransform(k, 0, 0, k, 0, 0);
  // Rings of every color around the bomb, wobbly at the edges, and splats on top.
  const far = Math.hypot(Math.max(x0, w - x0), Math.max(y0, h - y0)), wide = small * 0.17, n = Math.ceil(far / wide) + 1;
  for (let i = n; i > 0; i--) {
    q.fillStyle = RAINBOW[i % 6]; q.beginPath();
    for (let a = 0; a <= 48; a++) { const d = i * wide + Math.sin(a / 48 * 6.283 * 6 + i) * wide * 0.16; q.lineTo(x0 + Math.cos(a / 48 * 6.283) * d, y0 + Math.sin(a / 48 * 6.283) * d); }
    q.fill();
  }
  for (let i = 0; i < 20; i++) paint.stampOn(q, paint.any(), i % 5, rand(0, w), rand(0, h), small * rand(0.08, 0.2), rand(0, 6));

  const self = {
    get open() { return grow >= 1; },
    get share() { return wiped / cells.length; },
    get done() { return away >= 1; },
    // A place still covered, best near the middle of what is left.
    bare() {
      let best = null, most = -1;
      for (let i = 0; i < cells.length; i++) if (!cells[i]) { const cx = (i % cols + 0.5) * w / cols, cy = (Math.floor(i / cols) + 0.5) * h / rows, d = -Math.hypot(cx - w / 2, cy - h / 2) + (cy < 110 ? -999 : 0); if (!best || d > most) { most = d; best = [cx, cy]; } }
      return best;
    },
    wipe(x1, y1, x2, y2) {
      if (away) return;
      const r = small * 0.17;
      q.globalCompositeOperation = 'destination-out'; q.lineCap = 'round'; q.lineWidth = r * 2;
      q.beginPath(); q.moveTo(x1, y1); q.lineTo(x2 + 0.1, y2); q.stroke();
      q.globalCompositeOperation = 'source-over';
      const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (r * 0.7)));
      for (let s = 0; s <= steps; s++) {
        const x = x1 + (x2 - x1) * s / steps, y = y1 + (y2 - y1) * s / steps;
        for (let cy = Math.max(0, Math.floor((y - r) / h * rows)); cy <= Math.min(rows - 1, Math.floor((y + r) / h * rows)); cy++) for (let cx = Math.max(0, Math.floor((x - r) / w * cols)); cx <= Math.min(cols - 1, Math.floor((x + r) / w * cols)); cx++) {
          const i = cy * cols + cx;
          if (!cells[i] && Math.hypot((cx + 0.5) * w / cols - x, (cy + 0.5) * h / rows - y) < r) { cells[i] = 1; wiped++; }
        }
      }
      world.pulse('foam', 0.07, () => fx.bubbles(x2, y2, 3, 15 * L.u));
      world.pulse('rub', 0.17, () => { audio.squeak(); foam++; });
      if (self.share > 0.7) { away = 0.001; audio.drain(); }
    },
    update(dt) { if (grow < 1) grow = Math.min(1, grow + dt * 2.3); else if (away && away < 1) away = Math.min(1, away + dt * 1.25); },
    draw(g, fingers) {
      g.save();
      if (grow < 1) { g.beginPath(); g.arc(x0, y0, far * 1.1 * grow ** 1.4 + 10, 0, 7); g.clip(); }
      if (away) g.globalAlpha = clamp((1 - away) * 3, 0, 1);
      g.drawImage(c, 0, away * away * h * 1.05, w, h);
      g.restore();
      if (away || grow < 1) return;
      for (const f of fingers) sponge(g, f.x, f.y);
    },
    sponge,
  };
  function sponge(g, x, y, alpha = 1) {
    const r = small * 0.15, { u } = L;
    g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(Math.sin(x * 0.02) * 0.2 - 0.1);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + world.time; g.beginPath(); g.arc(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.68, r * (0.24 + 0.07 * Math.sin(world.time * 6 + i * 2)), 0, 7); g.fill(); }
    g.fillStyle = '#ffd45e'; g.strokeStyle = '#b98a1c'; g.lineWidth = 3 * u; g.beginPath(); if (g.roundRect) g.roundRect(-r, -r * 0.62, r * 2, r * 1.24, r * 0.3); else g.rect(-r, -r * 0.62, r * 2, r * 1.24); g.fill(); g.stroke();
    g.fillStyle = '#e8b432'; for (const [a, b, d] of [[-0.6, -0.2, 0.13], [-0.2, 0.24, 0.1], [0.25, -0.24, 0.15], [0.62, 0.16, 0.1], [0.05, 0, 0.06], [-0.66, 0.3, 0.07]]) { g.beginPath(); g.ellipse(a * r, b * r, d * r, d * r * 0.8, 0, 0, 7); g.fill(); }
    g.restore();
  }
  return self;
}
