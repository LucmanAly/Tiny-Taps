// The sky over the picnic, all the way up to the moon: painted live, so the
// view can climb as fast as it likes. `cam` is how far it has climbed, in
// pixels; heights are measured from the edge of the blanket in screens.

import { drawFace } from '../../engine/face.js';
import { RAINBOW } from '../../engine/sparks.js';
import { cloud } from '../../engine/scenery.js';
import { rasterize } from '../../engine/storybook.js';

export const MOON = 3.35;             // how high the moon hangs
const hash = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export async function createSky(world, place, L) {
  const { w, h, u, top } = L, bar = L.safe.top;
  const puff = await rasterize(place.dark ? cloud('#c9cdf2', '#9ba4dc') : cloud('#ffffff', '#d5eaf8'), Math.min(3, u * world.dpr * 1.2));
  const clouds = [
    ...[[0.2, 0.3], [0.86, 0.42]].map(([x, up]) => ({ x, up, s: 0.62, face: false })),
    ...Array.from({ length: 8 }, (_, i) => ({ x: (i % 2 ? 0.8 : 0.18) + (hash(i) - 0.5) * 0.24, up: 0.78 + i * 0.17, s: 0.72 + hash(i + 40) * 0.5, face: hash(i + 70) > 0.35 })),
  ];
  clouds.forEach((c, i) => { c.mood = hash(i + 9) > 0.7 ? 'sleep' : 'smile'; c.hit = 0; });
  const planets = [{ x: 0.16, up: 2.35, r: 34, c: ['#ffb5d6', '#ec5f9f'], ring: true }, { x: 0.86, up: 2.72, r: 27, c: ['#a9e07c', '#4aa64d'] }, { x: 0.12, up: 3.12, r: 22, c: ['#ffd3a3', '#e0813c'] }];
  const stars = Array.from({ length: 80 }, (_, i) => [hash(i), hash(i + 90), 0.6 + hash(i + 200) * 1.6]);
  const moon = { x: 0.5, r: Math.min(L.small * 0.27, h * 0.24), mood: 'sleep', squash: 0, y: up => top + up - MOON * h };
  const sun = { x: w * (place.id === 'snow' && w > 600 ? 0.34 : 0.5), y: Math.max(bar + 34 * u, top * 0.24), r: Math.min(30 * u, top * 0.2), mood: 'smile', hop: 0 };
  const at = (up, cam) => top + cam - up * h;

  return {
    moon, sun, clouds, at,
    update(dt) {
      moon.squash *= Math.exp(-5 * dt);
      sun.hop = Math.max(0, sun.hop - dt * 1.6);
      if (!sun.hop) sun.mood = 'smile';
      for (const c of clouds) if (c.hit) { c.hit = Math.max(0, c.hit - dt); if (!c.hit) c.mood = 'smile'; }
    },
    draw(g, cam, look) {
      const c = place.sky, y0 = at(0, cam), fill = g.createLinearGradient(0, y0, 0, y0 - 3 * h);
      [0, 0.13, 0.42, 0.74, 1].forEach((k, i) => fill.addColorStop(k, c[i]));
      g.fillStyle = fill;
      g.fillRect(-30, -30, w + 60, h + 60);
      const dark = clamp((cam / h - 1.3) / 0.9, place.dark ? 0.85 : 0, 1);
      if (dark) {
        g.fillStyle = '#fff6cf';
        stars.forEach(([x, y, r], n) => { g.globalAlpha = dark * (0.55 + Math.sin(world.time * 2 + n) * 0.35); g.beginPath(); g.arc(x * w, (((y * h * 1.2 + cam * 0.35) % (h * 1.2)) + h * 1.2) % (h * 1.2) - h * 0.1, r * u * 1.3, 0, 7); g.fill(); });
        g.globalAlpha = 1;
      }
      // A rainbow to jump through.
      const ry = at(1.62, cam);
      if (ry > -h && ry < h * 1.8) {
        g.lineWidth = 15 * u; g.globalAlpha = 0.78;
        RAINBOW.forEach((color, i) => { g.strokeStyle = color; g.beginPath(); g.ellipse(w / 2, ry + h * 0.3, w * 0.62 - i * 14.5 * u, h * 0.34 - i * 14.5 * u, 0, Math.PI, 0); g.stroke(); });
        g.globalAlpha = 1;
      }
      for (const p of planets) {
        const x = p.x * w, y = at(p.up, cam), r = p.r * u;
        if (y < -r * 2 || y > h + r * 2) continue;
        g.fillStyle = p.c[1]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.save(); g.clip(); g.fillStyle = p.c[0]; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.28, r * 0.95, 0, 7); g.fill(); g.restore();
        drawFace(g, x, y, r * 0.6, { mood: 'laugh', look: [0, 0.6] });
        if (p.ring) { g.strokeStyle = '#ffe9a0'; g.lineWidth = r * 0.17; g.beginPath(); g.ellipse(x, y + r * 0.35, r * 1.7, r * 0.42, -0.25, 0.1, Math.PI - 0.1); g.stroke(); }
      }
      if (!place.dark && sun.y + cam < h + 80) {
        const r = sun.r * (1 + Math.sin(sun.hop * 14) * 0.14 * sun.hop), y = sun.y + cam;
        g.fillStyle = 'rgba(255, 226, 120, 0.4)'; g.beginPath(); g.arc(sun.x, y, r * (1.32 + Math.sin(world.time * 2) * 0.05), 0, 7); g.fill();
        g.fillStyle = '#ffd64a'; g.strokeStyle = '#b07a3a'; g.lineWidth = 2.4 * u; g.beginPath(); g.arc(sun.x, y, r, 0, 7); g.fill(); g.stroke();
        drawFace(g, sun.x, y, r * 0.66, { mood: sun.mood, look });
      }
      if (puff) for (const [i, k] of clouds.entries()) {
        const s = k.s * u * (1 + k.hit * 0.25), x = k.x * w + Math.sin(world.time * 0.22 + i * 2) * 16 * u, y = at(k.up, cam);
        if (y < -120 * s || y > h + 120 * s) continue;
        const [vx, vy, vw, vh] = puff.vb;
        g.drawImage(puff.canvas, x + vx * s, y + vy * s, vw * s, vh * s);
        if (k.face) drawFace(g, x, y - 2 * s, 27 * s, { mood: k.mood, look: [0, 0.4] });
      }
      const my = moon.y(cam);
      if (my > -moon.r * 2) {
        const r = moon.r, x = moon.x * w;
        g.save();
        g.translate(x, my + r);
        g.scale(1 + moon.squash * 0.24, 1 - moon.squash * 0.3);
        g.translate(0, -r);
        g.fillStyle = 'rgba(255, 246, 201, 0.2)'; g.beginPath(); g.arc(0, 0, r * 1.22, 0, 7); g.fill();
        g.fillStyle = '#fff1b8'; g.strokeStyle = '#b79a6a'; g.lineWidth = 3 * u; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
        g.fillStyle = '#f2d98c';
        for (const [cx, cy, cr] of [[-0.62, -0.42, 0.15], [0.6, -0.5, 0.11], [0.72, 0.18, 0.16], [-0.7, 0.32, 0.1], [0.05, -0.76, 0.1]]) { g.beginPath(); g.arc(cx * r, cy * r, cr * r, 0, 7); g.fill(); }
        drawFace(g, 0, r * 0.06, r * 0.58, { mood: moon.mood, look: [0, 0.8] });
        g.restore();
      }
    },
  };
}
