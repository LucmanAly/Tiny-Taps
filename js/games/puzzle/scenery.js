// Draws the world a toy is built and driven in: sky, sun, clouds, the long
// painted strips that slide past, and the ground, road, rails or water the toy
// is on. Toys that fly leave the ground: `alt` goes from 0 on the meadow to 1
// among the clouds or out in space.

import { rasterize } from '../../engine/storybook.js';
import { drawFace } from '../../engine/face.js';
import { MOODS, SKY, STRIP, cloudArt, decor, groundOf, strips } from './art.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], k))).join(',')})`; };
const hash = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// Water never lies still, not even where a toy is being built.
export const waves = (x, time, u) => (Math.sin(x / (118 * u) - time * 1.4) * 11 + Math.sin(x / (61 * u) + time) * 4) * u;
export const isWater = scene => scene === 'sea';
export const flies = scene => scene === 'sky' || scene === 'space';

export async function createScenery(world, scene, mood) {
  const unit = world.small / 390, density = Math.min(2.4, unit * world.dpr);
  const defs = strips(scene, mood), names = Object.keys(defs);
  const [cloud, ...rest] = await Promise.all([rasterize(cloudArt(mood), Math.min(3, unit * world.dpr * 1.2)),
    ...names.map(n => rasterize(defs[n], density)), ...(scene === 'sea' || scene === 'under' ? [] : decor(scene).map(d => rasterize(d, density * 1.7)))]);
  const strip = Object.fromEntries(names.map((n, i) => [n, rest[i]])), plants = rest.slice(names.length);
  const stars = Array.from({ length: 70 }, (_, i) => [hash(i), hash(i + 90), 0.6 + hash(i + 200) * 1.6]);
  const earth = groundOf(scene, mood);

  function lay(g, art, shift, y) {
    if (!art) return;
    const [, vy, vw, vh] = art.vb, W = vw * unit, x0 = -(((shift % W) + W) % W);
    if (y + vy * unit > world.h || y + (vy + vh) * unit < -10) return;
    for (let x = x0; x < world.w + 20; x += W) g.drawImage(art.canvas, x - 0.5, y + vy * unit, W + 1, vh * unit);
  }

  function sky(g, alt, time) {
    const { w, h } = world, bands = SKY[mood];
    if (scene === 'under') {
      const c = { day: ['#1f7fb4', '#3fb1d3', '#a6ecea'], sunset: ['#5a4f9c', '#8f7cc0', '#ffc4ac'], night: ['#1a2559', '#2f4687', '#6f8fd0'] }[mood];
      const fill = g.createLinearGradient(0, h, 0, 0);
      fill.addColorStop(0, c[0]); fill.addColorStop(0.5, c[1]); fill.addColorStop(1, c[2]);
      g.fillStyle = fill; g.fillRect(-30, -30, w + 60, h + 60);
      g.fillStyle = 'rgba(255, 255, 255, 0.1)';
      for (let i = 0; i < 4; i++) {
        const x = w * (0.1 + i * 0.27) + Math.sin(time * 0.4 + i) * w * 0.04, a = w * 0.07;
        g.beginPath(); g.moveTo(x, -20); g.lineTo(x + a, -20); g.lineTo(x - a * 1.4, h * 0.8); g.lineTo(x - a * 3.6, h * 0.8); g.fill();
      }
      return;
    }
    const up = scene === 'space' ? clamp(alt, 0, 1) * 2 : clamp(alt, 0, 1), i = Math.min(1, Math.floor(up)), k = up - i;
    const fill = g.createLinearGradient(0, h, 0, 0);
    [0, 0.45, 1].forEach((at, n) => fill.addColorStop(at, mix(bands[i][n], bands[i + 1][n], k)));
    g.fillStyle = fill;
    g.fillRect(-30, -30, w + 60, h + 60);
    const dark = Math.max(mood === 'night' ? 0.75 : 0, scene === 'space' ? clamp(alt * 2 - 1, 0, 1) : 0);
    if (dark) {
      g.fillStyle = '#fff6cf';
      stars.forEach(([x, y, r], n) => { g.globalAlpha = dark * (0.55 + Math.sin(time * 2 + n) * 0.35); g.beginPath(); g.arc(x * w, y * h * 0.8, r * unit * 1.3, 0, 7); g.fill(); });
      g.globalAlpha = 1;
    }
    // A sun, or a moon, with a sleepy smile.
    const r = 34 * unit, x = w * (world.L && world.L.tall ? 0.8 : 0.46), y = Math.max(h * 0.19, 62 * unit + r) + clamp(alt, 0, 1) * h * 0.03;
    const night = mood === 'night';
    g.fillStyle = night ? 'rgba(255, 246, 201, 0.16)' : 'rgba(255, 240, 160, 0.35)';
    g.beginPath(); g.arc(x, y, r * (1.45 + Math.sin(time * 1.5) * 0.05), 0, 7); g.fill();
    g.fillStyle = night ? '#fff1b8' : '#ffd84f'; g.strokeStyle = 'rgba(107, 74, 58, 0.55)'; g.lineWidth = 2.5 * unit;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
    drawFace(g, x, y + r * 0.08, r * 0.62, { mood: night ? 'sleep' : 'smile', look: [-0.5, 0.6] });
  }

  function clouds(g, cam, alt, time) {
    if (!cloud || scene === 'under') return;
    const { w, h } = world, [vx, vy, vw, vh] = cloud.vb, n = scene === 'space' ? 5 : 6;
    for (let i = 0; i < n; i++) {
      const deep = 0.05 + hash(i + 3) * 0.16, s = unit * (0.42 + deep * 2.6), span = w + vw * s * 1.4;
      const x = ((hash(i + 40) * span - cam * deep - time * 5 * unit) % span + span) % span - vw * s * 0.5;
      const y = h * (0.1 + 0.36 * hash(i + 9)) + alt * h * (scene === 'space' ? 1.3 : 0.28) * (0.4 + deep * 4);
      if (y - 100 * s > h) continue;
      g.globalAlpha = 0.92;
      g.drawImage(cloud.canvas, x + vx * s, y + vy * s, vw * s, vh * s);
    }
    g.globalAlpha = 1;
  }

  // Planets drift by out in space, some with a ring and all with a face.
  const PLANETS = [['#ff9f6b', '#e57f4d'], ['#8fd3f5', '#5fb3e0'], ['#f7a8cf', '#e07db0'], ['#b9e07a', '#93c353'], ['#ffd76a', '#ecb53f']];
  function planets(g, cam, alt, time) {
    const { w, h } = world, show = clamp(alt * 3 - 1.6, 0, 1), step = 250 * unit, shift = cam * 0.16;
    if (!show) return;
    for (let i = Math.floor(shift / step) - 1; i * step < shift + w + 90 * unit; i++) {
      const r = (24 + hash(i + 5) * 34) * unit, x = i * step + hash(i + 60) * 90 * unit - shift, y = h * (0.52 + 0.3 * hash(i + 17)) + (1 - show) * h * 0.5 + Math.sin(time + i) * 5 * unit;
      const [light, shade] = PLANETS[((i % 5) + 5) % 5], ring = hash(i + 33) > 0.5;
      const band = (from, to) => { g.beginPath(); g.ellipse(x, y + r * 0.1, r * 1.65, r * 0.42, -0.22, from, to); g.strokeStyle = '#fff1c4'; g.lineWidth = r * 0.17; g.stroke(); };
      if (ring) band(Math.PI, Math.PI * 2);
      g.fillStyle = light; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.save(); g.clip(); g.fillStyle = shade; g.globalAlpha = 0.55; g.beginPath(); g.arc(x + r * 0.35, y + r * 0.45, r * 1.05, 0, 7); g.arc(x - r * 0.12, y - r * 0.12, r * 1.02, 0, 7, true); g.fill();
      for (const [dx, dy, s] of [[-0.5, -0.45, 0.17], [0.42, -0.58, 0.13], [-0.68, 0.4, 0.12]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, s * r, 0, 7); g.fill(); }
      g.restore();
      g.strokeStyle = 'rgba(107, 74, 58, 0.55)'; g.lineWidth = 2.5 * unit; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
      drawFace(g, x, y - r * 0.02, r * 0.5, { mood: hash(i + 71) > 0.65 ? 'sleep' : 'smile', look: [-0.6, -0.5] });
      if (ring) band(0.12, Math.PI - 0.12);
    }
  }

  // Low clouds with faces, where the sky would be empty.
  function dreamers(g, cam, alt, time) {
    const { w, h } = world, show = clamp(alt * 2.4 - 1.2, 0, 1), step = 270 * unit, shift = cam * 0.32;
    if (!show || !cloud) return;
    const [vx, vy, vw, vh] = cloud.vb;
    for (let i = Math.floor(shift / step) - 1; i * step < shift + w + 160 * unit; i++) {
      const s = unit * (0.62 + hash(i + 5) * 0.42), x = i * step + hash(i + 60) * 90 * unit - shift, y = h * (0.6 + 0.2 * hash(i + 17)) + (1 - show) * h * 0.5 + Math.sin(time * 1.2 + i) * 6 * unit;
      g.drawImage(cloud.canvas, x + vx * s, y + vy * s, vw * s, vh * s);
      drawFace(g, x, y - 2 * s, 27 * s, { mood: hash(i + 71) > 0.6 ? 'sleep' : hash(i + 72) > 0.5 ? 'laugh' : 'smile', look: [-0.4, -0.8] });
    }
  }

  // Little fish in shoals, going the other way.
  const FISH = ['#ffb03c', '#ff7f7f', '#ffe066', '#b796f0'];
  function shoals(g, cam, time, top, bottom, alpha) {
    const { w } = world, step = 300 * unit, shift = cam * 0.7 + time * 26 * unit;
    g.globalAlpha = alpha;
    for (let i = Math.floor(shift / step) - 1; i * step < shift + w + 60 * unit; i++) {
      const y0 = top + hash(i + 12) * (bottom - top);
      g.fillStyle = FISH[((i % 4) + 4) % 4];
      for (let n = 0; n < 5; n++) {
        const x = i * step + hash(i + 3) * 80 * unit + (n * 25 % 78) * unit - shift, y = y0 + ((n * 17) % 41 + Math.sin(time * 3 + n * 2 + i) * 5) * unit, s = (8 + hash(n + i) * 4) * unit;
        g.beginPath(); g.ellipse(x, y, s, s * 0.62, 0, 0, 7);
        g.moveTo(x + s * 0.7, y); g.lineTo(x + s * 1.6, y - s * 0.55); g.lineTo(x + s * 1.6, y + s * 0.55); g.closePath(); g.fill();
        g.fillStyle = '#3a3357'; g.beginPath(); g.arc(x - s * 0.5, y - s * 0.12, s * 0.16, 0, 7); g.fill();
        g.fillStyle = FISH[((i % 4) + 4) % 4];
      }
    }
    g.globalAlpha = 1;
  }

  // `line` is the height of the ground on the screen and `rise(x)` how far it
  // swells above that, for a point of the world.
  function ground(g, cam, line, rise, front) {
    const { w, h } = world, x0 = -24, x1 = w + 24, u = unit;
    if (line - 80 * u > h) return;
    const trace = (dy, from = x0) => { g.beginPath(); for (let x = from; x <= x1; x += 12) g.lineTo(x, line - rise(cam + x) + dy); };
    if (scene === 'sea') {
      const shades = { day: ['#4fc0e0', '#2b8fc4', '#c9f4fb'], sunset: ['#c791b9', '#8067ae', '#ffe3cf'], night: ['#4666ae', '#2b4288', '#a9bdf0'] }[mood];
      const drop = front ? 15 * u : -9 * u;
      trace(drop);
      g.lineTo(x1, h + 40); g.lineTo(x0, h + 40); g.closePath();
      g.globalAlpha = front ? 0.72 : 1;
      const fill = g.createLinearGradient(0, line - 30 * u, 0, h);
      fill.addColorStop(0, shades[0]); fill.addColorStop(1, shades[1]);
      g.fillStyle = fill; g.fill();
      g.globalAlpha = 1;
      trace(drop + 3 * u);
      g.strokeStyle = shades[2]; g.lineWidth = 6 * u; g.lineCap = 'round'; g.stroke();
      if (front) {
        if (h - line > 170 * u) shoals(g, cam, world.time, line + 75 * u, h - 70 * u, 0.62);
        g.strokeStyle = 'rgba(255, 255, 255, 0.45)'; g.lineWidth = 3.5 * u;
        for (let i = Math.floor(cam / (92 * u)); i * 92 * u < cam + w + 60; i++) {
          const x = i * 92 * u - cam, y = line + (52 + hash(i) * 130) * u;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9 * u, y - 8 * u, x + 18 * u, y); g.quadraticCurveTo(x + 27 * u, y + 8 * u, x + 36 * u, y); g.stroke();
        }
      }
      return;
    }
    if (front || scene === 'under') return;
    trace(-13 * u);
    g.lineTo(x1, h + 40); g.lineTo(x0, h + 40); g.closePath();
    const fill = g.createLinearGradient(0, line - 40 * u, 0, line + 260 * u);
    fill.addColorStop(0, earth[0]); fill.addColorStop(1, earth[1]);
    g.fillStyle = fill; g.fill();
    trace(-13 * u);
    g.strokeStyle = 'rgba(107, 74, 58, 0.45)'; g.lineWidth = 2.5 * u; g.stroke();
    g.lineCap = 'butt'; g.lineJoin = 'round';
    if (scene === 'road') {
      trace(15 * u); g.strokeStyle = 'rgba(107, 74, 58, 0.6)'; g.lineWidth = 49 * u; g.stroke();
      trace(15 * u); g.strokeStyle = mood === 'night' ? '#6f6d92' : '#9c98ad'; g.lineWidth = 44 * u; g.stroke();
      g.strokeStyle = '#fff6dc'; g.lineWidth = 5 * u; g.lineCap = 'round';
      const step = 62 * u;
      for (let i = Math.floor(cam / step); i * step < cam + w; i++) {
        const x = i * step - cam;
        g.beginPath(); g.moveTo(x, line - rise(cam + x) + 17 * u); g.lineTo(x + 28 * u, line - rise(cam + x + 28 * u) + 17 * u); g.stroke();
      }
    } else if (scene === 'rails') {
      const step = 30 * u;
      g.strokeStyle = '#8a5733'; g.lineWidth = 12 * u; g.lineCap = 'round';
      for (let i = Math.floor(cam / step) - 1; i * step < cam + w + 40; i++) { const x = i * step - cam, y = line - rise(cam + x); g.beginPath(); g.moveTo(x, y + 7 * u); g.lineTo(x - 7 * u, y + 20 * u); g.stroke(); }
      for (const [dy, c, wide] of [[5, '#5f5a78', 7], [4, '#b8b4cc', 3.5], [19, '#5f5a78', 7], [18, '#b8b4cc', 3.5]]) { trace(dy * u); g.strokeStyle = c; g.lineWidth = wide * u; g.stroke(); }
    }
    // Flowers, mushrooms and tufts keep their place by the road.
    const step = 74 * u;
    for (let i = Math.floor(cam / step) - 1; i * step < cam + w + 40; i++) {
      const art = plants[Math.floor(hash(i) * plants.length)];
      if (!art) continue;
      const x = i * step + hash(i + 7) * step * 0.7 - cam, low = hash(i + 31) > 0.45;
      const [vx, vy, vw, vh] = art.vb, s = u * (low ? 1.25 : 0.85);
      const y = line - rise(cam + x) + (low ? (scene === 'road' || scene === 'rails' ? 62 : 44) + hash(i + 77) * 70 : -14) * u;
      g.drawImage(art.canvas, x + vx * s, y + vy * s, vw * s, vh * s);
    }
  }

  return {
    scene, mood, cloud,
    back(g, cam, line, alt, time) {
      const drop = alt * world.h * 1.25;
      sky(g, alt, time);
      clouds(g, cam, alt, time);
      if (scene === 'space') planets(g, cam, alt, time);
      if (scene === 'sky') dreamers(g, cam, alt, time);
      if (scene === 'under') shoals(g, cam, time, world.h * 0.16, Math.min(line, world.h) - 190 * unit, 0.8);
      lay(g, strip.far, cam * 0.22, line - 8 * unit + drop * 0.75);
      lay(g, strip.mid, cam * (scene === 'under' ? 0.7 : 0.5), line - (scene === 'under' ? 0 : 6) * unit + drop * 0.9);
      // The meadow goes on behind the road, where a hill dips below it.
      if (scene !== 'sea' && scene !== 'under' && alt < 0.6) { g.fillStyle = earth[0]; g.fillRect(-30, line + 8 * unit + drop * 0.9, world.w + 60, 80 * unit); }
      if (scene === 'under') { g.fillStyle = earth[1]; const y = line + 12 * unit; if (y < world.h) g.fillRect(-30, y, world.w + 60, world.h - y + 40); }
      if (strip.bed && alt > 0) lay(g, strip.bed, cam * 0.6, world.h * (1.32 - 0.3 * clamp(alt * 1.6 - 0.6, 0, 1)));
    },
    ground,
    // Big flowers right in front of the eyes, rushing past.
    close(g, cam, line, alt) {
      const { w, h } = world, room = h - line;
      if (!plants.length || room < 110 * unit) return;
      const step = 170 * unit, shift = cam * 1.35, sink = alt * h * 0.6;
      for (let i = Math.floor(shift / step) - 1; i * step < shift + w + 90 * unit; i++) {
        const art = plants[Math.floor(hash(i + 400) * plants.length)], [vx, vy, vw, vh] = art.vb, s = unit * (1.9 + hash(i + 410) * 0.8) * Math.min(1, room / (230 * unit));
        const x = i * step + hash(i + 420) * step * 0.6 - shift, y = h + 4 * unit + sink;
        if (y + vy * s < h) g.drawImage(art.canvas, x + vx * s, y + vy * s, vw * s, vh * s);
      }
    },
  };
}
export { MOODS, STRIP };
