// The storybook drawing kit: every scene in Tiny Taps that is drawn in code
// uses the same palette, brown pencil outline, slight hand-drawn wobble and
// paper grain, so it sits well behind the painted animal cutouts.
//
// A drawing is { vb: [x, y, w, h], body }: an SVG viewBox and its markup.
// rasterize() turns one into a canvas at the density a screen needs.

export const INK = '#6b4a3a';
export const PALETTE = {
  ink: INK,
  cream: '#fff6e8',
  wall: '#fbe7cd', wallStripe: '#f6ddbf', wallDot: '#efc7a3',
  sage: '#d0e2c3', sageDark: '#b6cda5', sagePanel: '#d8e8cc',
  rail: '#fff2de',
  floor: ['#d9a46b', '#d19a60', '#dead77', '#d5a066'],
  floorSeam: '#a46f3f',
  wood: '#c98d55', woodDark: '#a26a3c', woodLight: '#dcab76', woodDeep: '#8a5733',
  roof: '#d9705a', roofDark: '#b5513e', roofLight: '#ec8d73',
  pink: '#f4a7b9', pinkDark: '#e2879f', rose: '#f6b7c3',
  sky: '#cfe9f5',
  leaf: ['#7dbd66', '#91cb78', '#6aa958', '#a6d88a'],
  flowers: ['#ffffff', '#ffd6e0', '#fff0a8', '#e3d0ff', '#ffc9a8'],
};

/* ---------------- shared defs and the "painted" wrapper ---------------- */

const DEFS = `
<defs>
  <filter id="wob" x="-4%" y="-4%" width="108%" height="108%">
    <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="7" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="2" seed="3" result="t"/>
    <feColorMatrix in="t" type="matrix" values="0 0 0 0 0.32  0 0 0 0 0.22  0 0 0 0 0.14  1.25 0 0 0 -0.52" result="g"/>
    <feComposite in="g" in2="SourceAlpha" operator="in"/>
  </filter>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur stdDeviation="6"/>
  </filter>
</defs>`;

// Wraps artwork so it gets the wobble and, on top, a grain pass clipped to
// the artwork's own alpha. `grain` may also say how strong it is, up to 1; a
// pale scene needs less. `id` keeps the <use> target unique per document.
export function painted(body, { wobble = true, grain = true } = {}) {
  const art = `<g id="art">${body}</g>`;
  const g = grain ? `<use xlink:href="#art" href="#art" filter="url(#grain)" opacity="${grain === true ? 0.42 : grain}"/>` : '';
  return wobble ? `<g filter="url(#wob)">${art}${g}</g>` : `${art}${g}`;
}

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const f1 = n => Math.round(n * 10) / 10;
export const ink = (w = 3, o = 0.75) => `stroke="${INK}" stroke-width="${w}" stroke-opacity="${o}" stroke-linejoin="round" stroke-linecap="round"`;

/* ---------------- rasterizing ---------------- */

function svgDoc(def, pw, ph) {
  const [x, y, w, h] = def.vb;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" `
    + `width="${pw}" height="${ph}" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="none">`
    + DEFS + def.body + '</svg>';
}

function loadSvg(markup) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => { console.error('A drawing could not be read'); resolve(null); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
  });
}

// Resolves to { canvas, vb } or null. Never rejects: a piece that fails to
// render is simply skipped by the drawing code.
export async function rasterize(def, pxPerWu) {
  const [, , w, h] = def.vb;
  const pw = Math.max(1, Math.ceil(w * pxPerWu));
  const ph = Math.max(1, Math.ceil(h * pxPerWu));
  const img = await loadSvg(svgDoc(def, pw, ph));
  if (!img) return null;
  const canvas = document.createElement('canvas');
  canvas.width = pw;
  canvas.height = ph;
  try {
    canvas.getContext('2d').drawImage(img, 0, 0, pw, ph);
  } catch (e) {
    return null;
  }
  return { canvas, vb: def.vb };
}

// A picture drawn once and for all, in two sizes. A canvas that an SVG was
// painted on is worked out again every time it is used, which is far too slow
// for a scene with many of them. close() both when they are done with.
export async function still(art) {
  if (!art) return null;
  const half = document.createElement('canvas'), { width, height } = art.canvas;
  half.width = Math.ceil(width * 0.42); half.height = Math.ceil(height * 0.42);
  const p = half.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(art.canvas, 0, 0, half.width, half.height);
  try { const [canvas, little] = await Promise.all([createImageBitmap(art.canvas), createImageBitmap(half)]); return { vb: art.vb, canvas, little }; } catch (e) { return { ...art, little: half }; }
}

// Draws a rasterized piece with its local origin at the current transform's
// origin, in world units.
export function blit(g, sprite, x = 0, y = 0) {
  if (!sprite) return;
  const [vx, vy, vw, vh] = sprite.vb;
  g.drawImage(sprite.canvas, x + vx, y + vy, vw, vh);
}

/* ---------------- drawings as page elements ---------------- */

const density = () => Math.min(window.devicePixelRatio || 1, 2);

// A canvas element showing `def`, sharp at `width` CSS pixels. Call the
// returned element's repaint(width) when it is laid out at another size.
export function drawing(def, width, className = '') {
  const el = document.createElement('canvas');
  el.className = className;
  el.setAttribute('aria-hidden', 'true');
  el.style.aspectRatio = `${def.vb[2]} / ${def.vb[3]}`;
  let latest = 0;
  el.repaint = async (w, next = def) => {
    const turn = ++latest;
    const sprite = await rasterize(next, (w * density()) / next.vb[2]);
    if (!sprite || turn !== latest) return;
    el.width = sprite.canvas.width;
    el.height = sprite.canvas.height;
    el.getContext('2d').drawImage(sprite.canvas, 0, 0);
  };
  el.ready = el.repaint(width);
  return el;
}

// Turns one full-screen picture into another: the new one fades in above the
// old, which then goes. Returns the new element.
export function crossfade(old, def, width, className) {
  const el = drawing(def, width, `${className} scene-fade`);
  old.after(el);
  el.ready.then(() => {
    void el.offsetWidth;
    el.classList.add('show');
    setTimeout(() => old.remove(), 1300);
  });
  return el;
}

/* ---------------- small shared motifs ---------------- */

export function flowerHead(x, y, r, col) {
  let p = '';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    p += `<circle cx="${f1(x + Math.cos(a) * r)}" cy="${f1(y + Math.sin(a) * r)}" r="${f1(r * 0.75)}" fill="${col}"/>`;
  }
  return p + `<circle cx="${x}" cy="${y}" r="${f1(r * 0.62)}" fill="#ffc94a"/>`;
}
