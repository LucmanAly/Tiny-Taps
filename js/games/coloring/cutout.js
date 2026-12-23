// A colored page cut out of the paper: a white edge like a sticker, and nothing
// around it. From here on it is a paper doll that can be thrown about.

import { make, papercut } from '../../engine/papercut.js';
import { toImage } from './store.js';

export { drawCut, drop, tinted } from '../../engine/papercut.js';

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
  return papercut(w * bw, h * bh, (p, pad) => p.drawImage(img, pad - w * box.l, pad - h * box.t, w, h), 0.02);
}
