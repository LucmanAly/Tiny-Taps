// What a child keeps: finished pictures, unfinished ones, and the last page. All of
// it belongs to one child, and all of it is read as older versions wrote it.

import { childKey } from '../../engine/children.js';

const GALLERY_KEY = 'tinytaps-gallery';
// Unfinished pictures survive leaving the game: per page, the ordered list of
// [region, color] fills. Replaying the list rebuilds the picture, and popping
// it is Undo.
const DRAFTS_KEY = 'tinytaps-coloring-drafts';
const LAST_PAGE_KEY = 'tinytaps-coloring-last';
const MAX_OPS = 200;

export function savedPictures() {
  try { return JSON.parse(localStorage.getItem(childKey(GALLERY_KEY)) || '[]'); }
  catch (e) { return []; }
}

// A full album gives up the oldest repeat of the page that was painted most often,
// so a picture that is there only once stays.
export function spare(list) {
  const page = p => p.id || p.name, times = new Map();
  for (const p of list) times.set(page(p), (times.get(page(p)) || 0) + 1);
  const most = Math.max(...times.values());
  return most < 2 ? 0 : list.findIndex(p => times.get(page(p)) === most);
}

// `id` is the page it was colored on, so it can still make its sound.
export function savePicture(svg, name, id) {
  const list = savedPictures();
  list.push({ svg, name, id, t: Date.now() });
  while (list.length > 24) list.splice(spare(list), 1);
  try { localStorage.setItem(childKey(GALLERY_KEY), JSON.stringify(list)); } catch (e) { /* full */ }
}

export function readDrafts() {
  try {
    const raw = JSON.parse(localStorage.getItem(childKey(DRAFTS_KEY)) || '{}');
    const out = {};
    for (const [id, ops] of Object.entries(raw && typeof raw === 'object' ? raw : {})) {
      if (!Array.isArray(ops)) continue;
      const clean = ops.filter(op => Array.isArray(op) && typeof op[0] === 'string' && typeof op[1] === 'string');
      if (clean.length) out[id] = clean;
    }
    return out;
  } catch (e) { return {}; }
}

export function writeDrafts(drafts) {
  try { localStorage.setItem(childKey(DRAFTS_KEY), JSON.stringify(drafts)); } catch (e) { /* optional */ }
}

// A very long session is folded into one fill per region so storage stays
// small; only the oldest undo steps are lost.
export function compact(ops) {
  if (ops.length <= MAX_OPS) return ops;
  const last = new Map();
  for (const [region, color] of ops) { last.delete(region); last.set(region, color); }
  return [...last];
}

export function lastPage() { try { return localStorage.getItem(childKey(LAST_PAGE_KEY)); } catch (_) { return null; } }
export function rememberPage(id) { try { localStorage.setItem(childKey(LAST_PAGE_KEY), id); } catch (_) { /* optional */ } }

// An SVG as an image that is `size` pixels on its longer side. Parsing it through
// HTML and writing it out as XML makes a standalone SVG every browser can decode.
export function toImage(svgText, size) {
  return new Promise((resolve, reject) => {
    const holder = document.createElement('div');
    holder.innerHTML = svgText;
    const svg = holder.querySelector('svg');
    if (!svg) { reject(new Error('No picture')); return; }
    const vb = (svg.getAttribute('viewBox') || '0 0 200 200').split(/[\s,]+/).map(Number);
    const w = vb[2] > 0 ? vb[2] : 200, h = vb[3] > 0 ? vb[3] : 200, k = size / Math.max(w, h);
    const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve({ img, w: W, h: H }); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Picture could not render')); };
    img.src = url;
  });
}

// A saved picture as a PNG on white paper, for a grown-up's photo library.
export async function renderPng(svgText) {
  const { img, w, h } = await toImage(svgText, 1600), pad = Math.round(Math.max(w, h) * 0.04);
  const canvas = document.createElement('canvas');
  canvas.width = w + pad * 2;
  canvas.height = h + pad * 2;
  const g = canvas.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, pad, pad, w, h);
  return new Promise((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('PNG failed'))), 'image/png'));
}

// Hands it to the share sheet (iOS: Save Image) or downloads it.
export async function sharePng(blob, name) {
  const slug = String(name || 'picture').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'picture';
  const file = new File([blob], `tiny-taps-${slug}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Tiny Taps picture' });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
