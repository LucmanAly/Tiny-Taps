// The sea of Bubble Pop, drawn in the storybook kit: a reef in three lights,
// a treasure chest, a crab, and the bubbles themselves.
//
// The reef's units make every screen 1000 x 1000 in area, whatever its shape,
// so corals keep one size next to the bubbles.

import { f1, ink, painted, rng } from '../../engine/storybook.js';
import { hill } from '../../engine/scenery.js';
import { COLORS } from './cast.js';

export const MOODS = ['day', 'sunset', 'night'];
export const SEA = {
  day: { water: ['#9be8ee', '#4cc3dd', '#1f8fc0'], far: '#5cc4d8', near: '#3aa7c9', sand: '#f6deaa', dune: '#ecca8c', ray: '#ffffff', weed: ['#4fae5b', '#3a9169'] },
  sunset: { water: ['#ffd9b8', '#f79fae', '#8d62b6'], far: '#dd92bd', near: '#a56ab4', sand: '#f7cfa4', dune: '#e9b088', ray: '#fff3c9', weed: ['#a25fae', '#7c4c9c'] },
  night: { water: ['#3d63b8', '#28408f', '#161f57'], far: '#3a529f', near: '#28387f', sand: '#7d83c4', dune: '#666cb0', ray: '#bcd3ff', weed: ['#2f9d92', '#26739a'] },
};

/* ---------------- corals ---------------- */

// A branching coral: every branch is a thick rounded line, outlined.
function antler(x, y, s, color, seed) {
  const r = rng(seed), lines = [];
  const grow = (px, py, a, len, w, depth) => {
    const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len;
    lines.push([`M${f1(px)},${f1(py)} Q${f1((px + nx) / 2 + (r() - 0.5) * len * 0.5)},${f1((py + ny) / 2)} ${f1(nx)},${f1(ny)}`, w]);
    if (!depth) return;
    const n = depth > 1 ? 3 : 2;
    for (let i = 0; i < n; i++) grow(nx, ny, a + (i - (n - 1) / 2) * 0.62 + (r() - 0.5) * 0.25, len * 0.72, w * 0.72, depth - 1);
  };
  grow(0, 12, -Math.PI / 2, 62, 27, 2);
  const draw = (extra, stroke) => lines.map(([d, w]) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${f1(w + extra)}" stroke-linecap="round"/>`).join('');
  return `<g transform="translate(${x},${y}) scale(${s})">${draw(7, '#6b4a3a')}${draw(0, color)}</g>`;
}

function tubes(x, y, s, color, dark, seed) {
  const r = rng(seed);
  const pipe = (px, h, w) => `<path d="M${f1(px - w * 0.36)},8 Q${f1(px - w * 0.62)},${f1(-h * 0.5)} ${f1(px - w / 2)},${f1(-h)} H${f1(px + w / 2)} Q${f1(px + w * 0.62)},${f1(-h * 0.5)} ${f1(px + w * 0.36)},8 Z" fill="${color}" ${ink(3.5)}/>`
    + `<ellipse cx="${f1(px)}" cy="${f1(-h)}" rx="${f1(w / 2)}" ry="${f1(w * 0.19)}" fill="${dark}" ${ink(3.5)}/>`;
  return `<g transform="translate(${x},${y}) scale(${s})">${[[-46, 92], [44, 112], [-4, 158], [-78, 56], [80, 62]].map(([px, h]) => pipe(px, h * (0.85 + r() * 0.3), 44)).join('')}</g>`;
}

function fan(x, y, s, color, dark) {
  let ribs = '';
  for (let i = -4; i <= 4; i++) ribs += `<path d="M0,0 Q${i * 12},-70 ${i * 24},${-142 + Math.abs(i) * 11}" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-12,8 C-30,-30 -132,-46 -118,-108 C-100,-150 -52,-140 -40,-160 C-10,-182 22,-178 44,-158 C70,-146 112,-146 120,-104 C130,-46 30,-30 12,8 Z" fill="${color}" ${ink(4)}/>${ribs}</g>`;
}

function brain(x, y, s, color, dark) {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-84,10 C-96,-64 -38,-92 0,-90 C44,-90 98,-60 84,10 Z" fill="${color}" ${ink(4)}/>`
    + ['M-60,-12 q14,-26 26,-4 t26,-4 t26,-4 t26,0', 'M-50,-40 q14,-22 24,-2 t24,-2 t24,-2 t22,2', 'M-26,-66 q12,-14 22,0 t22,0 t16,4'].map(d => `<path d="${d}" fill="none" stroke="${dark}" stroke-width="6" stroke-linecap="round"/>`).join('') + '</g>';
}

function anemone(x, y, s, color, tip) {
  let arms = '';
  for (let i = -4; i <= 4; i++) arms += `<path d="M${i * 9},0 Q${i * 13},-46 ${i * 19 + (i % 2 ? 7 : -7)},${-86 + Math.abs(i) * 8}" fill="none" stroke="#6b4a3a" stroke-width="20" stroke-linecap="round"/><path d="M${i * 9},0 Q${i * 13},-46 ${i * 19 + (i % 2 ? 7 : -7)},${-86 + Math.abs(i) * 8}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round"/><circle cx="${i * 19 + (i % 2 ? 7 : -7)}" cy="${-86 + Math.abs(i) * 8}" r="8" fill="${tip}"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})">${arms}<path d="M-46,12 Q-50,-22 0,-22 Q50,-22 46,12 Z" fill="${color}" ${ink(4)}/></g>`;
}

const starfish = (x, y, r, turn) => `<path transform="translate(${x},${y}) rotate(${turn})" d="${[0, 1, 2, 3, 4].map(i => {
  const a = i / 5 * Math.PI * 2 - Math.PI / 2, b = a + Math.PI / 5;
  return `${i ? 'L' : 'M'}${f1(Math.cos(a) * r)},${f1(Math.sin(a) * r)} L${f1(Math.cos(b) * r * 0.48)},${f1(Math.sin(b) * r * 0.48)}`;
}).join(' ')} Z" fill="#ff9d6b" stroke="#6b4a3a" stroke-opacity=".7" stroke-width="${f1(r * 0.12)}" stroke-linejoin="round"/>`;
const shell = (x, y, s, color) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,14 C-34,8 -34,-26 0,-28 C34,-26 34,8 0,14 Z" fill="${color}" ${ink(3.5)}/><path d="M0,10 V-24 M-3,10 L-17,-18 M3,10 L17,-18" stroke="#6b4a3a" stroke-opacity=".45" stroke-width="3" fill="none"/></g>`;

/* ---------------- far away: a wreck, a castle, a forest of kelp ---------------- */

const wreck = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s}) rotate(-9)" fill="${c}"><path d="M-190,-70 L-150,20 H130 L200,-104 L150,-92 L132,-62 Z"/><path d="M-66,-64 V-250 H-54 V-64 Z M52,-70 V-214 H63 V-70 Z"/><path d="M-50,-236 Q26,-190 -50,-134 Z M66,-202 Q124,-170 66,-124 Z M-70,-226 Q-132,-190 -70,-126 Z"/></g>`;
const castle = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s})" fill="${c}"><path d="M-130,30 V-90 H-60 V-150 H60 V-90 H130 V30 Z"/><path d="M-142,-90 L-95,-172 L-48,-90 Z M-74,-150 L0,-270 L74,-150 Z M48,-90 L95,-172 L142,-90 Z"/></g>`;
const kelp = (x, y, h, c, seed) => {
  const r = rng(seed); let d = '';
  for (let k = 0; k < 9; k++) { const at = -h * (k + 0.5) / 9, side = k % 2 ? 1 : -1; d += `<ellipse cx="${side * 22}" cy="${f1(at)}" rx="27" ry="11" transform="rotate(${side * -24 + (r() - 0.5) * 14} ${side * 22} ${f1(at)})"/>`; }
  return `<g transform="translate(${f1(x)},${y})" fill="${c}"><path d="M-6,20 Q-20,${-h * 0.4} -2,${-h} Q8,${-h * 0.4} 8,20 Z"/>${d}</g>`;
};

/* ---------------- the whole reef ---------------- */

// `w` x `h` with w * h = 1,000,000. `floor` is how high the sand starts.
export const reefSize = (pw, ph) => { const k = 1000 / Math.sqrt(pw * ph); return { w: pw * k, h: ph * k, k }; };
export const FLOOR = 0.86;

export function reef(pw, ph, mood) {
  const { w, h } = reefSize(pw, ph), c = SEA[mood], r = rng(41 + MOODS.indexOf(mood) * 7), y = h * FLOOR;
  let far = '', rays = '', bits = '';
  if (mood === 'day') far = wreck(w * 0.6, y - 34, Math.min(1.1, w / 760), c.far);
  if (mood === 'sunset') far = castle(w * 0.44, y - 30, Math.min(1.15, w / 660), c.far);
  if (mood === 'night') for (let i = 0; i < w / 120; i++) far += kelp(60 + i * 120 + r() * 40, y, h * (0.32 + r() * 0.3), i % 2 ? c.far : c.near, 5 + i);
  for (let i = 0; i < 5; i++) {
    const x = w * (0.06 + i * 0.22), spread = w * 0.06;
    rays += `<path d="M${f1(x)},-10 H${f1(x + spread)} L${f1(x + spread * 1.6 - w * 0.2)},${f1(h * (0.62 + r() * 0.24))} H${f1(x - spread * 1.2 - w * 0.2)} Z" fill="${c.ray}" opacity="${mood === 'night' ? 0.07 : 0.16}"/>`;
  }
  for (let i = 0; i < 46; i++) bits += `<ellipse cx="${f1(r() * w)}" cy="${f1(y + 26 + r() * (h - y))}" rx="${f1(3 + r() * 8)}" ry="${f1(2 + r() * 3)}" fill="${r() < 0.5 ? c.dune : '#ffffff'}" opacity="0.6"/>`;
  const back = `<defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.water[0]}"/><stop offset=".45" stop-color="${c.water[1]}"/><stop offset="1" stop-color="${c.water[2]}"/></linearGradient></defs>`
    + `<rect x="-20" y="-20" width="${f1(w + 40)}" height="${f1(h + 40)}" fill="url(#sea)"/>${rays}`;
  const glow = mood === 'night'
    ? [[0.07, 0.8, '#ff9be0'], [0.93, 0.78, '#8dfff0'], [0.2, 0.86, '#ffe48a'], [0.82, 0.88, '#b79bff']].map(([gx, gy, gc], i) => `<radialGradient id="glow${i}"><stop offset="0" stop-color="${gc}" stop-opacity=".55"/><stop offset="1" stop-color="${gc}" stop-opacity="0"/></radialGradient><circle cx="${f1(w * gx)}" cy="${f1(h * gy)}" r="190" fill="url(#glow${i})"/>`).join('') : '';
  const front = far + hill(w, y - 26, 22, 1.4, c.near, h + 40) + glow
    + fan(w - 74, y + 18, 1.25, mood === 'sunset' ? '#ffb36b' : '#b78af0', mood === 'sunset' ? '#e58342' : '#8f5fd0')
    + antler(64, y + 16, 1.3, mood === 'sunset' ? '#ff7d8f' : '#ff8fb5', 3)
    + hill(w, y + 14, 14, 3.1, c.sand, h + 40) + bits
    + tubes(w - 168, y + 60, 0.72, '#ffd25a', '#c98a1f', 8)
    + brain(28, y + 74, 0.95, '#ff9f6e', '#d9703f') + anemone(158, y + 66, 0.7, '#7fd6c2', '#fff2a6')
    + anemone(w - 30, y + 92, 0.95, '#ff86b0', '#ffe3ef')
    + starfish(f1(w * 0.36), f1(h - 34), 30, 12) + shell(f1(w * 0.7), f1(h - 30), 0.9, '#ffd6e0');
  return { vb: [0, 0, w, h], body: back + painted(front) };
}

/* ---------------- things that move ---------------- */

export function chestArt(open) {
  const box = `<path d="M-92,-6 H92 V74 Q92,82 84,82 H-84 Q-92,82 -92,74 Z" fill="#b9743f" ${ink(5, 0.9)}/><path d="M-92,22 H92 M-92,52 H92" stroke="#8a5229" stroke-width="4"/>`
    + `<path d="M-74,-6 V82 M74,-6 V82" stroke="#ffcf4a" stroke-width="15"/><path d="M-20,-10 H20 V24 Q0,42 -20,24 Z" fill="#ffcf4a" ${ink(4, 0.9)}/><circle cx="0" cy="8" r="6" fill="#6b4a3a"/>`;
  const lid = open
    ? `<path d="M-92,-10 L-104,-86 Q0,-128 104,-86 L92,-10 Z" fill="#6f3f1f" ${ink(5, 0.9)}/><path d="M-104,-86 Q-100,-128 0,-130 Q100,-128 104,-86 Q0,-116 -104,-86 Z" fill="#d08a4e" ${ink(5, 0.9)}/>`
      + `<path d="M-78,-8 Q-60,-44 -28,-34 Q0,-62 30,-36 Q62,-44 78,-8 Z" fill="#ffd95a" ${ink(4, 0.8)}/><circle cx="-34" cy="-20" r="10" fill="#ff6f8f" ${ink(3)}/><circle cx="26" cy="-22" r="10" fill="#6fd0ff" ${ink(3)}/>`
    : `<path d="M-96,-6 Q-98,-74 0,-76 Q98,-74 96,-6 Z" fill="#d08a4e" ${ink(5, 0.9)}/><path d="M-74,-8 Q-74,-60 -60,-68 M74,-8 Q74,-60 60,-68" stroke="#ffcf4a" stroke-width="15" fill="none"/>`;
  return { vb: [-120, -140, 240, 230], body: painted(open ? lid + box : box + lid, { grain: true }) };
}

export function crabArt(up) {
  const claw = s => {
    const [x, y] = up ? [74 * s, -64] : [84 * s, -14];
    return `<path d="M${46 * s},-4 Q${78 * s},-2 ${x},${y + 14}" fill="none" stroke="#6b4a3a" stroke-width="20" stroke-linecap="round"/><path d="M${46 * s},-4 Q${78 * s},-2 ${x},${y + 14}" fill="none" stroke="#f2573f" stroke-width="13" stroke-linecap="round"/>`
      + `<g transform="translate(${x},${y}) scale(${s},1) rotate(${up ? -20 : 25})"><path d="M-24,8 C-34,-26 -8,-44 4,-40 L2,-12 L22,-34 C40,-10 22,26 -2,24 C-14,24 -22,18 -24,8 Z" fill="#ff6b4f" ${ink(4, 0.9)}/></g>`;
  };
  const legs = [-1, 1].map(s => [0, 1, 2].map(i => `<path d="M${(26 + i * 10) * s},${26 - i * 5} Q${(58 + i * 10) * s},${22 - i * 5} ${(62 + i * 11) * s},${54 - i * 9}" fill="none" stroke="#c9412d" stroke-width="9" stroke-linecap="round"/>`).join('')).join('');
  return {
    vb: [-125, -110, 250, 175],
    body: painted(legs + claw(-1) + claw(1)
      + `<path d="M-62,2 C-62,-38 -30,-46 0,-46 C30,-46 62,-38 62,2 C62,34 32,44 0,44 C-32,44 -62,34 -62,2 Z" fill="#ff6b4f" ${ink(5, 0.9)}/><path d="M-36,-30 Q-10,-40 14,-38" stroke="#ffb39f" stroke-width="7" fill="none" stroke-linecap="round"/>`
      + [-1, 1].map(s => `<path d="M${20 * s},-40 V-60" stroke="#6b4a3a" stroke-width="7"/><circle cx="${22 * s}" cy="-70" r="17" fill="#fff" ${ink(4, 0.9)}/><circle cx="${20 * s}" cy="-68" r="8" fill="#3a2a22"/><circle cx="${23 * s}" cy="-72" r="3" fill="#fff"/>`).join('')
      + `<path d="M-20,2 Q0,24 20,2 Z" fill="#8c2a1c" ${ink(4, 0.9)}/><circle cx="-38" cy="4" r="9" fill="#ff9d86"/><circle cx="38" cy="4" r="9" fill="#ff9d86"/>`),
  };
}

/* ---------------- bubbles ---------------- */

// One bubble picture for each color, drawn once and stretched to every size.
const N = 220;
export function bubbleSprite(color) {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d'), m = N / 2, r = m - 5;
  const fill = g.createRadialGradient(m - r * 0.3, m - r * 0.35, r * 0.1, m, m, r);
  const disc = () => { g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); };
  if (color === 'rainbow') {
    const sweep = g.createConicGradient ? g.createConicGradient(0.6, m, m) : fill;
    ['#ff5f5f', '#ffae3b', '#ffe94a', '#5fd86a', '#4aa8ff', '#a66bff', '#ff5f5f'].forEach((v, i) => sweep.addColorStop(i / 6, v));
    disc(); g.fillStyle = sweep; g.fill();
    fill.addColorStop(0, 'rgba(255,255,255,.95)'); fill.addColorStop(0.6, 'rgba(255,255,255,.25)'); fill.addColorStop(1, 'rgba(255,255,255,0)');
    disc(); g.fillStyle = fill; g.fill();
  } else {
    const [light, main, dark] = COLORS[color] || ['#f4fdff', '#c9f1ff', '#8fd6ee'];
    g.globalAlpha = COLORS[color] ? 0.93 : 0.5;
    fill.addColorStop(0, light); fill.addColorStop(0.42, main); fill.addColorStop(0.86, main); fill.addColorStop(1, dark);
    disc(); g.fillStyle = fill; g.fill();
    g.globalAlpha = 1;
  }
  g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.9)'; disc(); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.arc(m, m, r * 0.78, 0.35, 1.35); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.92)';
  g.beginPath(); g.ellipse(m - r * 0.38, m - r * 0.44, r * 0.26, r * 0.15, -0.65, 0, 7); g.fill();
  g.beginPath(); g.arc(m - r * 0.62, m - r * 0.1, r * 0.07, 0, 7); g.fill();
  return c;
}
