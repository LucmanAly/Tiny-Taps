// What is left of every slide: the letter, shape or animal as a blown-up toy
// with a face that floats in the pool and says its name when it is touched.

import { drawFace } from '../../engine/face.js';
import { put } from '../../engine/cutouts.js';
import { INK } from './slide.js';

// `size` is how tall it is.
export function createToy(world, item, slide, laid, art, size) {
  const [x0, y0, x1, y1] = laid.span, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = Math.min(size / (y1 - y0), size * 1.15 / (x1 - x0));
  const lines = slide.strokes.map(s => { const path = new Path2D(); s.pts.forEach((p, i) => { if (i % 3 === 0 || i === s.pts.length - 1) path.lineTo((p.X - cx) * k, (p.Y - cy) * k); }); return { path, color: s.color }; });
  // The face goes where there is something to put it on, close to the middle.
  let face = { x: 0, y: 0 }, best = 1e9;
  for (const s of slide.strokes) for (const p of s.pts) { const d = Math.hypot(p.X - cx, (p.Y - (y0 + (y1 - y0) * 0.42)) * 1.2); if (d < best) { best = d; face = { x: (p.X - cx) * k, y: (p.Y - cy) * k, color: s.color }; } }
  const wide = Math.max(size * 0.17, slide.wide * k), r = wide * 0.86;
  return {
    toy: true, item, x: 0, y: 0, vx: 0, vy: 0, rot: 0, spin: 0, sq: 0, vsq: 0, s: size, k, air: false, weight: 3, phase: Math.random() * 6, sink: -size * 0.3, mood: 'smile', cheer: 0,
    draw(g, { s = this.s, alpha = 1 } = {}) {
      const { u } = world.L, z = s / size;
      // It wobbles but never turns over: an upside-down letter is another letter.
      g.save(); g.globalAlpha *= alpha; g.translate(this.x, this.y); g.rotate(this.air ? Math.sin(this.rot) * 0.4 : this.rot); g.scale(z * (1 + this.sq), z * (1 - this.sq));
      if (art) {
        // An animal is its own toy.
        put(g, art.big || art.little, art.box, 0, 0, size * 1.12);
      } else {
        g.lineCap = g.lineJoin = 'round';
        for (const [w, c] of [[wide + 8 * u, () => INK], [wide, l => l.color[0]]]) for (const l of lines) { g.strokeStyle = c(l); g.lineWidth = w; g.stroke(l.path); }
        g.save(); g.translate(-wide * 0.22, -wide * 0.24); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = wide * 0.15; g.setLineDash([wide * 1.4, wide * 0.6]); for (const l of lines) g.stroke(l.path); g.restore();
        g.fillStyle = INK; g.beginPath(); g.arc(face.x, face.y, r + 4 * u, 0, 6.3); g.fill(); g.fillStyle = face.color[0]; g.beginPath(); g.arc(face.x, face.y, r, 0, 6.3); g.fill();
        drawFace(g, face.x, face.y, r * 0.98, { mood: this.cheer > 0 ? 'laugh' : this.mood, look: [Math.sin(world.time * 0.9 + this.phase) * 0.8, 0.1], blink: (world.time * 0.4 + this.phase) % 1 < 0.05 });
      }
      g.restore();
    },
  };
}
