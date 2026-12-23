// A picture cut out of paper: a white edge like a sticker, and nothing around it.
// From here on it can be thrown about on a game's canvas.

export const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const freeze = async c => { try { return await createImageBitmap(c); } catch (e) { return c; } };

// { canvas, little, dark, fx, fy, inner }: fx and fy are its share of a square.
// `paint(p, pad)` draws the picture, w by h, with its corner at (pad, pad) and
// `rim` is how wide the white edge is, as a share of its longer side.
export async function papercut(w, h, paint, rim = 0.03, small = 260) {
  const edge = Math.max(w, h) * rim, pad = Math.ceil(edge * 1.5), W = w + pad * 2, H = h + pad * 2;
  const pic = make(W, H);
  paint(pic.getContext('2d'), pad);
  const out = make(W, H), g = out.getContext('2d');
  for (let i = 0; i < 20; i++) g.drawImage(pic, Math.cos(i / 20 * 6.283) * edge, Math.sin(i / 20 * 6.283) * edge);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over'; g.drawImage(pic, 0, 0);
  const k = Math.min(1, small / Math.max(W, H)), half = make(W * k, H * k), q = half.getContext('2d');
  q.imageSmoothingQuality = 'high'; q.drawImage(out, 0, 0, half.width, half.height);
  const dark = make(W * k * 0.5, H * k * 0.5), d = dark.getContext('2d');
  d.drawImage(half, 0, 0, dark.width, dark.height); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#2b2550'; d.fillRect(0, 0, dark.width, dark.height);
  const m = Math.max(W, H), [canvas, little, shade] = await Promise.all([out, half, dark].map(freeze));
  return { canvas, little, dark: shade, fx: W / m, fy: H / m, inner: Math.max(w, h) / m };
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
