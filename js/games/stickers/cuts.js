// The pictures of the stickers, each with its white edge: a small one for the page
// and, once somebody comes up to the glass, a big one. Toys and treats have no face
// of their own, so they get one here.

import { BUILDS } from '../../data/builds.js';
import { drawFace } from '../../engine/face.js';
import { drawCut, papercut } from '../../engine/papercut.js';
import { sticker } from '../../engine/stickers.js';
import { FACES } from './cast.js';

const BIG = 7;      // so many big pictures are kept at once

async function load(item) {
  const src = item.cutout || item.img, img = new Image();
  if (src && !src.endsWith('.svg')) img.src = src;
  else {
    const text = item.svg || await (await fetch(src)).text();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text.replace('<svg ', '<svg width="640" height="640" '))}`;
  }
  await img.decode();
  return img;
}
// How far the picture reaches in its square, each side from 0 to 1.
function reach(img) {
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, n, n);
  const { data } = g.getImageData(0, 0, n, n); let l = n, t = n, r = 0, b = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (data[(y * n + x) * 4 + 3] > 50) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
  return r > l ? { l: l / n, t: t / n, r: r / n, b: b / n } : { l: 0, t: 0, r: 1, b: 1 };
}
// Where the face is in the square picture, or null if it has one already.
function faceOf(item) {
  if (FACES[item.id]) return { at: FACES[item.id], drawn: true };
  if (item.id.startsWith('food:') && item.svg === undefined && !item.img.endsWith('.webp')) return { at: null, drawn: false };
  const build = item.id.startsWith('toy:') && BUILDS.find(b => `toy:${b.id}` === item.id);
  if (!build || !build.face) return null;
  const [x, y, size] = item.svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number), [fx, fy, r] = build.face;
  return { at: [(fx - x) / size, (fy - y) / size, r / size], drawn: false };
}

export function createCuts(world) {
  const kept = new Map(), big = [];
  let over = false, growing = false;
  const shut = c => { if (c && c.close) c.close(); };

  async function make(id) {
    const item = sticker(id), img = await load(item), box = reach(img), bw = box.r - box.l, bh = box.b - box.t, long = Math.max(bw, bh);
    const cut = (px, small = px) => papercut(px * bw / long, px * bh / long, (p, pad) => { p.imageSmoothingQuality = 'high'; p.drawImage(img, pad - px / long * box.l, pad - px / long * box.t, px / long, px / long); }, 0.028, small);
    const px = Math.round(Math.max(150, Math.min(300, world.L.s * 1.15 * world.dpr))), pic = await cut(px), f = faceOf(item);
    if (over) { [pic.canvas, pic.little, pic.dark].forEach(shut); return null; }
    shut(pic.canvas); pic.canvas = pic.little;
    let face = null;
    if (f) { const [x, y, r] = f.at || [(box.l + box.r) / 2, (box.t + box.b) / 2, long * 0.2], k = pic.inner / long; face = { x: (x - (box.l + box.r) / 2) * k, y: (y - (box.t + box.b) / 2) * k, r: r * k, drawn: f.drawn }; }
    return { id, item, pic, face, cut, big: null, used: 0 };
  }
  // One at a time, and never in place of one that is on the screen right now.
  async function grow(e) {
    if (e.big || growing) return;
    const old = big.length < BIG ? null : big.reduce((a, b) => (b.used < a.used ? b : a));
    if (old && world.time - old.used < 1.5) return;
    growing = true;
    const c = await e.cut(Math.round(Math.min(760, world.L.giant * world.dpr)), 60).catch(() => null);
    growing = false;
    if (!c) return;
    shut(c.little); shut(c.dark);
    if (over) { shut(c.canvas); return; }
    if (old) { big.splice(big.indexOf(old), 1); shut(old.big); old.big = null; }
    e.big = c.canvas; e.used = world.time; big.push(e);
  }

  return {
    // Resolves to the picture of a sticker, or null if it cannot be shown.
    load(id) { if (!kept.has(id)) { const o = { now: null }; o.soon = make(id).catch(() => null).then(e => { o.now = e; return e; }); kept.set(id, o); } return kept.get(id).soon; },
    get: id => (kept.has(id) ? kept.get(id).now : null),
    ahead(id) { this.load(id).then(e => { if (e && !over) grow(e); }); },
    // `mood` is for those who have no face of their own; `shades` puts sunglasses on.
    draw(g, id, x, y, s, { mood = 'smile', look, blink, shades = 0, ...how } = {}) {
      const e = this.get(id);
      if (!e || s < 3) return;
      if (s > world.L.s * 1.6) { e.used = world.time; grow(e); }
      drawCut(g, e.pic, x, y, s, { ...how, art: s > world.L.s * 1.4 && e.big ? e.big : e.pic.little });
      if (!e.face || (e.face.drawn && !shades) || how.alpha === 0) return;
      const { rot = 0, sx = 1, sy = 1, flip = false, alpha = 1 } = how, f = e.face;
      g.save(); if (alpha < 1) g.globalAlpha *= alpha; g.translate(x, y); g.rotate(rot); g.scale(flip ? -sx : sx, sy);
      if (!f.drawn) drawFace(g, f.x * s, f.y * s, f.r * s, { mood, look, blink });
      if (shades > 0) glasses(g, f.x * s, f.y * s - (1 - Math.min(1, shades)) * s * 0.7, f.r * s);
      g.restore();
    },
    size: e => [e.pic.fx, e.pic.fy],
    close() { over = true; for (const { now: e } of kept.values()) if (e) { shut(e.pic.little); shut(e.pic.dark); shut(e.big); } kept.clear(); big.length = 0; },
  };
}

function glasses(g, x, y, r) {
  const w = r * 0.78, h = r * 0.6;
  g.fillStyle = '#241f3d'; g.strokeStyle = '#241f3d'; g.lineWidth = r * 0.13; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - r * 1.05, y - h * 0.3); g.lineTo(x + r * 1.05, y - h * 0.3); g.stroke();
  for (const k of [-1, 1]) {
    g.beginPath(); g.roundRect(x + k * r * 0.5 - w / 2, y - h * 0.4, w, h, r * 0.2); g.fill();
    g.save(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(x + k * r * 0.5 - w * 0.24, y + h * 0.24); g.lineTo(x + k * r * 0.5 + w * 0.06, y - h * 0.18); g.stroke(); g.restore();
  }
}
