// The town, painted in code: a street of houses that repeats, the skyline
// behind it, and the garage with its roll-up doors.

import { leafyTree, pine } from '../../engine/scenery.js';
import { PALETTE as C, f1, ink, painted, rng } from '../../engine/storybook.js';

const pickOf = (r, list) => list[Math.floor(r() * list.length)];

// One house, its foot at (x, 0) and `h` high to the eaves.
function house(r, place, x, w, h, i) {
  const wall = place.walls[i % place.walls.length], roof = place.roofs[(i * 3 + 1) % place.roofs.length], shop = i % 3 === 1, kind = i % 3;
  let out = `<rect x="${f1(x)}" y="${f1(-h)}" width="${f1(w)}" height="${f1(h)}" fill="${wall}" ${ink(3, 0.6)}/>`;
  const snow = (d) => place.snow ? `<path d="${d}" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>` : '';
  if (kind === 0) out += `<path d="M${f1(x - 9)},${f1(-h)} L${f1(x + w / 2)},${f1(-h - w * 0.52)} L${f1(x + w + 9)},${f1(-h)} Z" fill="${roof}" ${ink(3, 0.6)}/><circle cx="${f1(x + w / 2)}" cy="${f1(-h - w * 0.17)}" r="${f1(w * 0.1)}" fill="${place.lit}" ${ink(2.5, 0.6)}/>${snow(`M${f1(x)},${f1(-h - 5)} L${f1(x + w / 2)},${f1(-h - w * 0.52)} L${f1(x + w)},${f1(-h - 5)}`)}`;
  else if (kind === 1) out += `<path d="M${f1(x - 6)},${f1(-h)} H${f1(x + w + 6)} V${f1(-h - 16)} H${f1(x - 6)} Z" fill="${roof}" ${ink(3, 0.6)}/><path d="M${f1(x + w * 0.16)},${f1(-h - 16)} v-26 h20 v26" fill="${wall}" ${ink(2.5, 0.6)}/>${snow(`M${f1(x)},${f1(-h - 18)} H${f1(x + w)}`)}`;
  else out += `<path d="M${f1(x - 8)},${f1(-h)} L${f1(x + 14)},${f1(-h - 44)} H${f1(x + w - 14)} L${f1(x + w + 8)},${f1(-h)} Z" fill="${roof}" ${ink(3, 0.6)}/><path d="M${f1(x + w * 0.5 - 15)},${f1(-h - 6)} v-22 q15,-16 30,0 v22 Z" fill="${place.lit}" ${ink(2.5, 0.6)}/>${snow(`M${f1(x + 14)},${f1(-h - 46)} H${f1(x + w - 14)}`)}`;
  const cols = Math.max(2, Math.round(w / 46)), rows = Math.max(1, Math.floor((h - 74) / 56));
  for (let c = 0; c < cols; c++) for (let q = 0; q < rows; q++) {
    const wx = x + (c + 0.5) * w / cols - 12, wy = -h + 18 + q * 56, on = !place.dark || r() < 0.7;
    out += `<rect x="${f1(wx)}" y="${f1(wy)}" width="24" height="32" rx="${kind === 2 ? 12 : 4}" fill="${on ? place.lit : '#4a4580'}" ${ink(2.5, 0.6)}/><path d="M${f1(wx + 12)},${f1(wy)} v32 M${f1(wx)},${f1(wy + 16)} h24" stroke="#fff" stroke-width="2.5" opacity=".9"/>`;
    if (r() < 0.45) out += `<rect x="${f1(wx - 3)}" y="${f1(wy + 33)}" width="30" height="8" rx="3" fill="#a9713f"/><g>${[0, 1, 2].map(k => `<circle cx="${f1(wx + 3 + k * 9)}" cy="${f1(wy + 31)}" r="5" fill="${pickOf(r, ['#ff7f9c', '#ffd45e', '#ffffff', '#c79bf2'])}"/>`).join('')}</g>`;
  }
  if (shop) {
    const n = 6, s = (w - 12) / n;
    out += `<rect x="${f1(x + 10)}" y="-50" width="${f1(w - 54)}" height="36" rx="4" fill="${place.lit}" ${ink(2.5, 0.6)}/>${Array.from({ length: n }, (_, k) => `<path d="M${f1(x + 6 + k * s)},-66 h${f1(s)} v12 q${f1(-s / 2)},11 ${f1(-s)},0 Z" fill="${k % 2 ? '#fff' : roof}" ${ink(2, 0.45)}/>`).join('')}`;
  }
  const dx = shop ? x + w - 38 : x + w / 2 - 15;
  return out + `<path d="M${f1(dx)},0 V-38 q15,-16 30,0 V0 Z" fill="${roof}" ${ink(2.5, 0.6)}/><circle cx="${f1(dx + 23)}" cy="-19" r="3" fill="#ffd45e"/>`;
}

// A stretch of street, `w` wide, that fits onto itself. Its foot is at y = 0.
export function streetArt(place, L) {
  const w = L.tile / L.u, r = rng(place.id.length * 7 + 5), high = L.tall ? 1 : 0.7;
  let out = '', x = 14, i = 0;
  const things = [];
  while (x < w - 70) {
    const wide = Math.min(86 + r() * 46, w - x - 12), h = (120 + r() * 86) * high;
    out += house(r, place, x, wide, h, i++);
    x += wide + 8;
    if (i % 2 === 0 && x < w - 150) { things.push(x + 26); x += 56; }
  }
  for (const tx of things) out += place.snow ? pine(tx, 2, 1.25) : leafyTree(tx, 2, 0.72 * (L.tall ? 1 : 0.86), r, place.dark ? ['#3f7a78', '#4a8a84', '#356a6c'] : C.leaf, place.dark ? ['#5a9a90', '#2f5f62'] : undefined);
  // Lamps, the pavement and a hydrant.
  for (let q = 0; q < 3; q++) { const lx = (q + 0.5) * w / 3 + 8; out += `<path d="M${f1(lx)},4 V-84 q0,-14 14,-14 h6" fill="none" stroke="#5a5474" stroke-width="6" stroke-linecap="round"/><circle cx="${f1(lx + 22)}" cy="-92" r="9" fill="${place.dark ? '#ffe88f' : '#fff6cf'}" ${ink(2.5, 0.6)}/>${place.dark ? `<circle cx="${f1(lx + 22)}" cy="-92" r="26" fill="#ffe88f" opacity=".28"/>` : ''}`; }
  out += `<path d="M${f1(w * 0.44)},2 v-22 q9,-12 18,0 v22 Z" fill="#e9453c" ${ink(2.5, 0.6)}/><path d="M${f1(w * 0.44 - 5)},-13 h28" stroke="#e9453c" stroke-width="7" stroke-linecap="round"/>`;
  const tall = 300 * high;
  return { vb: [0, -tall, w, tall + 4], body: painted(out, { wobble: false }) };
}

// Towers far away, also endless.
export function skylineArt(place, L) {
  const w = L.tile / L.u, r = rng(31), high = L.tall ? 1 : 0.62;
  let out = '';
  for (let x = 0; x < w - 20;) {
    const wide = Math.min(38 + r() * 40, w - x), h = (190 + r() * 170) * high;
    out += `<rect x="${f1(x)}" y="${f1(-h)}" width="${f1(wide + 1)}" height="${f1(h)}" rx="5" fill="${place.far}"/>`;
    if (r() < 0.4) out += `<path d="M${f1(x + wide / 2)},${f1(-h)} v-24" stroke="${place.far}" stroke-width="5"/>`;
    for (let q = 0; q < h / 30 - 2; q++) for (let c = 0; c < wide / 18 - 1; c++) if (r() < 0.6) out += `<rect x="${f1(x + 7 + c * 18)}" y="${f1(-h + 12 + q * 30)}" width="9" height="13" rx="2" fill="${place.dark ? '#ffe07a' : '#ffffff'}" opacity="${place.dark ? 0.55 : 0.45}"/>`;
    x += wide + (r() < 0.3 ? 16 : 0);
  }
  return { vb: [0, -390 * high, w, 390 * high], body: out };
}

// The garage around its bays, in screen pixels; every bay stays see-through.
export function garageArt(place, L, { box, bays }) {
  const { x, y, w, h, roof } = box, u = L.u, red = place.dark ? '#a8486a' : '#ef6a5b', cream = place.dark ? '#cfc3e6' : '#fff3dc', deep = place.dark ? '#7e3458' : '#cf4c44';
  const hole = bays.map(b => `M${f1(b.x)},${f1(b.y)} h${f1(b.w)} v${f1(b.h)} h${f1(-b.w)} Z`).join(' ');
  let out = `<path fill-rule="evenodd" d="M${f1(x)},${f1(y - 4)} h${f1(w)} V${f1(y + h)} h${f1(-w)} Z ${hole}" fill="${cream}" ${ink(3 * u)}/>`;
  out += `<path d="M${f1(x - 10 * u)},${f1(y)} L${f1(x + 14 * u)},${f1(y - roof)} H${f1(x + w - 14 * u)} L${f1(x + w + 10 * u)},${f1(y)} Z" fill="${red}" ${ink(3.5 * u)}/><path d="M${f1(x + 22 * u)},${f1(y - roof * 0.5)} H${f1(x + w - 22 * u)}" stroke="${deep}" stroke-width="${f1(4 * u)}" stroke-dasharray="${f1(26 * u)} ${f1(12 * u)}" opacity=".7"/>`;
  if (place.snow) out += `<path d="M${f1(x + 12 * u)},${f1(y - roof)} H${f1(x + w - 12 * u)}" stroke="#fff" stroke-width="${f1(12 * u)}" stroke-linecap="round"/>`;
  out += bays.map(b => `<rect x="${f1(b.x)}" y="${f1(b.y)}" width="${f1(b.w)}" height="${f1(b.h)}" fill="none" stroke="${deep}" stroke-width="${f1(5 * u)}"/>`).join('');
  return { vb: [x - 16 * u, y - roof - 12 * u, w + 32 * u, h + roof + 18 * u], body: painted(out) };
}

// A roll-up door in its hole (x, y, w, h); `shut` from 0 to 1.
export function drawDoor(g, x, y, w, h, shut, color, dark, slat) {
  if (shut <= 0) return;
  const low = y + h * shut;
  g.save();
  g.beginPath(); g.rect(x, y, w, h * shut); g.clip();
  g.fillStyle = color; g.fillRect(x, y, w, h);
  g.fillStyle = dark;
  for (let q = low - slat; q > y - slat; q -= slat) g.fillRect(x, q, w, Math.max(2, slat * 0.14));
  g.globalAlpha *= 0.35; g.fillStyle = '#ffffff';
  for (let q = low - slat * 0.7; q > y - slat; q -= slat) g.fillRect(x, q, w, slat * 0.16);
  g.restore();
  // The rubber lip, striped like a road block.
  const lip = Math.max(7, slat * 0.42);
  g.save();
  g.beginPath(); g.rect(x, low - lip, w, lip); g.clip();
  g.fillStyle = '#ffd45e'; g.fillRect(x, low - lip, w, lip);
  g.fillStyle = '#4d4560';
  for (let q = -lip; q < w + lip; q += lip * 2.4) { g.beginPath(); g.moveTo(x + q, low); g.lineTo(x + q + lip, low - lip); g.lineTo(x + q + lip * 2.2, low - lip); g.lineTo(x + q + lip * 1.2, low); g.fill(); }
  g.restore();
}
