// A colored page cut out of the paper: a white edge like a sticker, and nothing
// around it. From here on it is a paper doll that can be thrown about.

import { toImage } from './store.js';

const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const freeze = async c => { try { return await createImageBitmap(c); } catch (e) { return c; } };

// The part of an SVG that is not empty, each side from 0 to 1.
export async function reach(svgText) {
  const { img, w, h } = await toImage(svgText, 128), c = make(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  let l = w, t = h, r = 0, b = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (data[(y * c.width + x) * 4 + 3] > 40) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
  return r > l ? { l: l / w, t: t / h, r: r / w, b: b / h } : { l: 0, t: 0, r: 1, b: 1 };
}

// { canvas, little, dark, fx, fy, aspect }: fx and fy are its share of a square.
// `box` is where in the SVG the picture is (reach) and `px` its longer side.
export async function cutOut(svgText, box, px) {
  const bw = box.r - box.l, bh = box.b - box.t;
  const probe = await toImage(svgText, 64), long = Math.max(probe.w * bw, probe.h * bh) / 64;
  const { img, w, h } = await toImage(svgText, Math.min(1800, px / long));
  const cw = w * bw, ch = h * bh, edge = Math.max(cw, ch) * 0.02, pad = Math.ceil(edge * 1.5), W = cw + pad * 2, H = ch + pad * 2;
  const pic = make(W, H), p = pic.getContext('2d');
  p.drawImage(img, pad - w * box.l, pad - h * box.t, w, h);
  const out = make(W, H), g = out.getContext('2d');
  for (let i = 0; i < 20; i++) g.drawImage(pic, Math.cos(i / 20 * 6.283) * edge, Math.sin(i / 20 * 6.283) * edge);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over'; g.drawImage(pic, 0, 0);
  const k = Math.min(1, 260 / Math.max(W, H)), half = make(W * k, H * k), q = half.getContext('2d');
  q.imageSmoothingQuality = 'high'; q.drawImage(out, 0, 0, half.width, half.height);
  const dark = make(W * k * 0.5, H * k * 0.5), d = dark.getContext('2d');
  d.drawImage(half, 0, 0, dark.width, dark.height); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#2b2550'; d.fillRect(0, 0, dark.width, dark.height);
  const m = Math.max(W, H), [canvas, little, shade] = await Promise.all([out, half, dark].map(freeze));
  return { canvas, little, dark: shade, fx: W / m, fy: H / m, inner: Math.max(cw, ch) / m };
}

// The same picture in other colors, small: every hue moves on by the same step.
export async function tinted(cut, n) {
  const list = [cut.little], { width: w, height: h } = cut.little;
  for (let i = 1; i < n; i++) {
    const c = make(w, h), g = c.getContext('2d');
    g.drawImage(cut.little, 0, 0);
    g.globalCompositeOperation = 'hue'; g.fillStyle = `hsl(${(i / n) * 360}, 90%, 55%)`; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(cut.little, 0, 0);
    list.push(await freeze(c));
  }
  return list;
}
export function drop(cut) { if (cut) for (const c of [cut.canvas, cut.little, cut.dark]) if (c.close) c.close(); }

// Draws it with its middle at (x, y), or standing on y with `foot`. `s` is its
// longer side; `wave` makes the paper flutter; `lift` is how far off the ground
// its shadow falls.
export function drawCut(g, cut, x, y, s, { rot = 0, sx = 1, sy = 1, flip = false, foot = false, wave = 0, phase = 0, alpha = 1, lift = 0, art = null } = {}) {
  const w = s * cut.fx, h = s * cut.fy;
  if (w < 2 || alpha <= 0) return;
  const pic = art || (s > 210 ? cut.canvas : cut.little);
  g.save();
  if (alpha < 1) g.globalAlpha *= alpha;
  if (lift) { g.save(); g.globalAlpha *= 0.2; g.translate(x + lift * 0.5, y + lift); g.rotate(rot); g.scale(flip ? -sx : sx, sy); g.drawImage(cut.dark, -w / 2, foot ? -h : -h / 2, w, h); g.restore(); }
  g.translate(x, y); g.rotate(rot); g.scale(flip ? -sx : sx, sy);
  if (foot) g.translate(0, -h / 2);
  if (!wave) g.drawImage(pic, -w / 2, -h / 2, w, h);
  else {
    const n = 18, ph = pic.height / n;
    for (let i = 0; i < n; i++) { const k = i / n; g.drawImage(pic, 0, i * ph, pic.width, ph, -w / 2 + Math.sin(k * 5 + phase) * wave * k, -h / 2 + k * h, w, h / n + 0.8); }
  }
  g.restore();
}
