// The studio, painted in code: a pale room under the roof with a huge window,
// full of plaster things that would all like some color.

import { f1, painted, rng } from '../../engine/storybook.js';
import { COLORS } from './cast.js';

const line = (room, w = 3) => `stroke="${room.dark ? '#8f8ad6' : '#8d86b4'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

// The town behind the glass, in a window `w` by `h` with its corner at (x, y).
function windowArt(room, x, y, w, h, u) {
  const r = rng(9), id = `pane${Math.round(x)}`;
  let out = `<clipPath id="${id}"><path d="M${f1(x)},${f1(y + h)} V${f1(y + w * 0.42)} Q${f1(x)},${f1(y)} ${f1(x + w / 2)},${f1(y)} Q${f1(x + w)},${f1(y)} ${f1(x + w)},${f1(y + w * 0.42)} V${f1(y + h)} Z"/></clipPath>`
    + `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${room.sky[0]}"/><stop offset="1" stop-color="${room.sky[1]}"/></linearGradient><g clip-path="url(#${id})"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="url(#sky)"/>`;
  if (room.dark) { for (let i = 0; i < 16; i++) out += `<circle cx="${f1(x + r() * w)}" cy="${f1(y + r() * h * 0.6)}" r="${f1((1.2 + r() * 1.6) * u)}" fill="#fff6c8"/>`; out += `<circle cx="${f1(x + w * 0.72)}" cy="${f1(y + h * 0.26)}" r="${f1(w * 0.1)}" fill="#fdf3c6"/>`; }
  else out += `<circle cx="${f1(x + w * 0.24)}" cy="${f1(y + h * 0.3)}" r="${f1(w * 0.1)}" fill="${room.id === 'day' ? '#fff3a8' : '#ffe08a'}"/><g fill="#fff" opacity="${room.id === 'day' ? 0.95 : 0.5}">${[[0.58, 0.24, 1], [0.82, 0.42, 0.7]].map(([a, b, k]) => `<path transform="translate(${f1(x + a * w)},${f1(y + b * h)}) scale(${f1(k * w / 150)})" d="M-34,12 a14,14 0 0 1 8,-24 a20,20 0 0 1 36,-4 a15,15 0 0 1 20,28 Z"/>`).join('')}</g>`;
  for (let at = 0; at < w;) { const wide = w * (0.12 + r() * 0.1), tall = h * (0.14 + r() * 0.2); out += `<path d="M${f1(x + at)},${f1(y + h)} v${f1(-tall)} l${f1(wide / 2)},${f1(-wide * 0.42)} l${f1(wide / 2)},${f1(wide * 0.42)} v${f1(tall)} Z" fill="${room.town}"/>`; if (room.dark) out += `<rect x="${f1(x + at + wide * 0.35)}" y="${f1(y + h - tall * 0.7)}" width="${f1(wide * 0.28)}" height="${f1(wide * 0.34)}" fill="#ffe07a"/>`; at += wide; }
  out += '</g>';
  const bar = k => `stroke="${room.wood}" stroke-width="${f1(k * u)}" fill="none"`;
  return out + `<path d="M${f1(x + w / 2)},${f1(y)} V${f1(y + h)} M${f1(x)},${f1(y + h * 0.56)} H${f1(x + w)}" ${bar(7)}/><path d="M${f1(x)},${f1(y + h)} V${f1(y + w * 0.42)} Q${f1(x)},${f1(y)} ${f1(x + w / 2)},${f1(y)} Q${f1(x + w)},${f1(y)} ${f1(x + w)},${f1(y + w * 0.42)} V${f1(y + h)} Z" ${bar(11)}/><path d="M${f1(x)},${f1(y + h)} V${f1(y + w * 0.42)} Q${f1(x)},${f1(y)} ${f1(x + w / 2)},${f1(y)} Q${f1(x + w)},${f1(y)} ${f1(x + w)},${f1(y + w * 0.42)} V${f1(y + h)} Z" fill="none" ${line(room, 2.5 * u)}/><rect x="${f1(x - 10 * u)}" y="${f1(y + h - 3 * u)}" width="${f1(w + 20 * u)}" height="${f1(12 * u)}" rx="${f1(4 * u)}" fill="${room.wood}" ${line(room, 2.5 * u)}/>`;
}

// Plaster things on a shelf `w` wide: a head, a pot of brushes, a cube, a vase.
function shelf(room, x, y, w, u, seed) {
  const r = rng(seed), fill = `fill="${room.wood}" ${line(room, 2.4)}`, shade = `fill="${room.woodShade}"`;
  const things = [
    `<path d="M-15,0 q-2,-9 6,-12 q-14,-8 -10,-26 q6,-16 21,-13 q15,4 13,22 l4,9 l-6,2 q1,9 -9,8 q0,7 5,10 Z" ${fill}/><path d="M-9,-29 q4,-4 8,0" fill="none" ${line(room, 2)}/>`,
    `<path d="M-6,-24 L-14,-52 M1,-24 L0,-60 M7,-24 L15,-50" fill="none" ${line(room, 4)}/><path d="M-18,-50 q3,-13 7,-1 Z M-4,-59 q4,-15 8,0 Z M12,-50 q6,-12 7,1 Z" ${fill}/><path d="M-13,0 L-15,-27 H15 L13,0 Z" ${fill}/>`,
    `<path d="M-19,0 V-28 L-8,-38 H20 V-10 L9,0 Z" ${fill}/><path d="M9,0 V-28 H-19 M9,-28 L20,-38" fill="none" ${line(room, 2)}/>`,
    `<path d="M-9,0 Q-24,-16 -8,-34 Q-5,-40 -9,-46 H9 Q5,-40 8,-34 Q24,-16 9,0 Z" ${fill}/>`,
    `<path d="M0,-44 L20,0 H-20 Z" ${fill}/><path d="M0,-44 L7,0" fill="none" ${line(room, 2)}/>`,
  ];
  let out = '';
  const n = Math.max(2, Math.floor(w / (50 * u))), from = Math.floor(r() * 5);
  for (let i = 0; i < n; i++) out += `<g transform="translate(${f1(x + (i + 0.5) * w / n)},${f1(y)}) scale(${f1(u * (0.9 + r() * 0.15))})">${things[(from + i * 2) % 5]}</g>`;
  return `${out}<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(9 * u)}" rx="${f1(3 * u)}" ${fill}/><path d="M${f1(x + 12 * u)},${f1(y + 9 * u)} v${f1(12 * u)} h${f1(6 * u)} l${f1(6 * u)},${f1(-12 * u)} Z M${f1(x + w - 12 * u)},${f1(y + 9 * u)} v${f1(12 * u)} h${f1(-6 * u)} l${f1(-6 * u)},${f1(-12 * u)} Z" ${shade}/>`;
}

export function roomArt(room, L) {
  const { w, h, u, tall, floor, top, pad } = L, r = rng(4);
  let out = `<defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${room.wall[0]}"/><stop offset="1" stop-color="${room.wall[1]}"/></linearGradient></defs><rect x="-10" y="-10" width="${f1(w + 20)}" height="${f1(h + 20)}" fill="url(#wall)"/>`;
  // Bricks here and there under the whitewash.
  for (let i = 0; i < 26; i++) { const bw = 34 * u, bh = 15 * u, x = Math.floor(r() * w / bw) * bw, y = Math.floor(r() * floor / bh) * bh; out += `<rect x="${f1(x + (Math.round(y / bh) % 2) * bw / 2)}" y="${f1(y)}" width="${f1(bw - 3 * u)}" height="${f1(bh - 3 * u)}" rx="${f1(3 * u)}" fill="none" stroke="${room.line}" stroke-width="${f1(1.8 * u)}" opacity=".55"/>`; }
  if (tall) {
    const ww = w * 0.5, wh = Math.min(h * 0.33, ww * 1.35);
    out += windowArt(room, w - ww - 22 * u, top + 6 * u, ww, wh, u) + shelf(room, 14 * u, top + wh * 0.72, w * 0.34, u, 3) + shelf(room, w * 0.56, top + wh + 104 * u, w * 0.38, u, 8) + shelf(room, 14 * u, top + wh + 150 * u, w * 0.36, u, 21);
  } else {
    const wh = (floor - pad.top) * 0.82, ww = Math.min(wh * 0.86, w * 0.24);
    out += windowArt(room, w * 0.5 - ww * 0.2, pad.top + 14 * u, ww, wh, u) + shelf(room, w * 0.76, pad.top + 92 * u, w * 0.2, u, 3) + shelf(room, w * 0.28, pad.top + (floor - pad.top) * 0.62, w * 0.17, u, 8) + shelf(room, w * 0.79, pad.top + 170 * u, w * 0.17, u, 21);
  }
  // Light falls in, and the floorboards run toward us.
  out += `<path d="M${f1(w * 0.5)},${f1(top)} L${f1(w * 0.98)},${f1(top)} L${f1(w * 0.62)},${f1(h)} L${f1(-w * 0.1)},${f1(h)} Z" fill="${room.beam}"/>`
    + `<rect x="-10" y="${f1(floor)}" width="${f1(w + 20)}" height="${f1(h - floor + 20)}" fill="${room.floor}"/>`;
  for (let i = -7; i <= 7; i++) out += `<path d="M${f1(w / 2 + i * w * 0.085)},${f1(floor)} L${f1(w / 2 + i * w * 0.2)},${f1(h + 10)}" stroke="${room.floorLine}" stroke-width="${f1(2.4 * u)}"/>`;
  out += `<rect x="-10" y="${f1(floor - 13 * u)}" width="${f1(w + 20)}" height="${f1(14 * u)}" fill="${room.wood}" ${line(room, 2.2 * u)}/>`;
  return { vb: [0, 0, w, h], body: painted(out, { wobble: false, grain: 0.2 }) };
}

// A pot of paint: an open tin with its paint running over the edge. Its paint
// stands at y = 0; one unit is the size of the creature living in it.
export function tinArt(id) {
  const { color, dark } = COLORS[id];
  return { vb: [-1.15, -0.45, 2.3, 1.55], body: `<path d="M-1,0 L-0.9,0.82 Q0,1.12 0.9,0.82 L1,0 Z" fill="#f6f3fc" stroke="#8d86b4" stroke-width=".06" stroke-linejoin="round"/><path d="M0.55,0.3 L0.5,0.93 Q0.75,0.9 0.9,0.82 L1,0 Z" fill="#d5cdea" opacity=".7"/><ellipse cx="0" cy="0" rx="1.02" ry="0.3" fill="#e6e0f4" stroke="#8d86b4" stroke-width=".06"/><ellipse cx="0" cy="0.02" rx="0.9" ry="0.23" fill="${color}" stroke="${dark}" stroke-width=".05"/><path d="M-0.86,0.1 Q-0.84,0.2 -0.72,0.24 V0.52 a0.09,0.09 0 0 0 0.18,0 V0.3 Q-0.3,0.34 -0.22,0.34 V0.72 a0.11,0.11 0 0 0 0.22,0 V0.36 Q0.3,0.35 0.36,0.32 V0.46 a0.08,0.08 0 0 0 0.16,0 V0.28 Q0.86,0.2 0.88,0.08 Q0.5,0.27 0,0.27 Q-0.5,0.27 -0.86,0.1 Z" fill="${color}" stroke="${dark}" stroke-width=".05" stroke-linejoin="round"/>` };
}

// The big pot. Its mouth is an ellipse 1 across the middle, at y = 0.
export const RIM = 0.32;
export function potArt() {
  return { vb: [-1.4, -0.5, 2.8, 1.85], body: `<g stroke="#7d74a8" stroke-width=".045" stroke-linejoin="round"><path d="M-0.98,0.22 q-0.36,-0.05 -0.34,0.2 q0.02,0.24 0.4,0.2 M0.98,0.22 q0.36,-0.05 0.34,0.2 q-0.02,0.24 -0.4,0.2" fill="none" stroke-width=".13" stroke-linecap="round"/><path d="M-0.98,0.22 q-0.36,-0.05 -0.34,0.2 q0.02,0.24 0.4,0.2 M0.98,0.22 q0.36,-0.05 0.34,0.2 q-0.02,0.24 -0.4,0.2" fill="none" stroke="#ffffff" stroke-width=".06" stroke-linecap="round"/>
<path d="M-1,0 Q-1.18,0.62 -0.74,1.02 Q0,1.28 0.74,1.02 Q1.18,0.62 1,0 Z" fill="#fbf9ff"/><path d="M0.55,0.24 Q0.86,0.72 0.42,1.13 Q0.62,1.1 0.74,1.02 Q1.18,0.62 1,0 Z" fill="#d9d1ee" stroke="none"/><path d="M-0.8,0.42 Q-0.86,0.72 -0.66,0.88" fill="none" stroke="#ffffff" stroke-width=".07" stroke-linecap="round"/></g>` };
}
// The front of the rim, in front of whoever is bathing.
export function lipArt() {
  return { vb: [-1.2, -0.5, 2.4, 1], body: `<path d="M-1.08,0 A1.08,${RIM + 0.05} 0 0 0 1.08,0 L0.92,0 A0.92,${RIM - 0.05} 0 0 1 -0.92,0 Z" fill="#ffffff" stroke="#7d74a8" stroke-width=".045" stroke-linejoin="round"/>` };
}
export function backLipArt() {
  return { vb: [-1.2, -0.5, 2.4, 1], body: `<ellipse cx="0" cy="0" rx="1.08" ry="${RIM + 0.05}" fill="#ffffff" stroke="#7d74a8" stroke-width=".045"/><ellipse cx="0" cy="0" rx="0.92" ry="${RIM - 0.05}" fill="#b9b0d6" stroke="#7d74a8" stroke-width=".03"/>` };
}

// What a model stands on: a turntable, one unit across the middle.
export function standArt() {
  return { vb: [-1.1, -0.25, 2.2, 1.5], body: `<g stroke="#8d86b4" stroke-width=".035" stroke-linejoin="round"><path d="M-0.28,0.1 L-0.36,1.1 Q0,1.2 0.36,1.1 L0.28,0.1 Z" fill="#e4def2"/><path d="M-1,0 V0.12 A1,0.18 0 0 0 1,0.12 V0 Z" fill="#cfc6e4"/><ellipse cx="0" cy="0" rx="1" ry="0.18" fill="#f8f5fd"/></g>` };
}

// Things everybody knows the color of, for the hardest questions: 100 x 100.
const O = 'stroke="#3a3357" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"';
const c = id => COLORS[id].color;
export const THINGS = {
  orange: `<path d="M50 30C66 30 70 44 64 60L52 92Q50 96 48 92L36 60C30 44 34 30 50 30Z" fill="${c('orange')}" ${O}/><path d="M44 42H54M42 54H50M46 66H54" ${O} opacity=".5" fill="none"/><path d="M50 30C46 18 38 12 30 12C34 20 40 26 48 30M50 30C52 16 58 8 66 6C64 16 58 24 52 30" fill="#4db84d" ${O}/>`,
  green: `<path d="M16 66Q14 34 50 34Q86 34 84 66Q80 88 50 88Q20 88 16 66Z" fill="${c('green')}" ${O}/><circle cx="31" cy="32" r="15" fill="${c('green')}" ${O}/><circle cx="69" cy="32" r="15" fill="${c('green')}" ${O}/><circle cx="31" cy="31" r="8" fill="#fff"/><circle cx="69" cy="31" r="8" fill="#fff"/><circle cx="32" cy="32" r="4.500" fill="#3a3357"/><circle cx="68" cy="32" r="4.500" fill="#3a3357"/><path d="M30 62Q50 80 70 62" fill="none" ${O}/>`,
  purple: `<path d="M50 20V8M50 14Q60 6 72 12" fill="none" stroke="#4db84d" stroke-width="6" stroke-linecap="round"/>${[[50, 28], [37, 40], [63, 40], [25, 53], [50, 53], [75, 53], [38, 67], [62, 67], [50, 81]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="${c('purple')}" ${O}/><circle cx="${x - 4}" cy="${y - 4}" r="3" fill="#fff" opacity=".7"/>`).join('')}`,
  pink: `<path d="M20 26L18 6Q36 10 42 22M80 26L82 6Q64 10 58 22" fill="${c('pink')}" ${O}/><circle cx="50" cy="52" r="36" fill="${c('pink')}" ${O}/><ellipse cx="50" cy="62" rx="16" ry="11" fill="#ffb9d2" ${O}/><path d="M45 60V64M55 60V64" ${O}/><circle cx="35" cy="43" r="4.500" fill="#3a3357"/><circle cx="65" cy="43" r="4.500" fill="#3a3357"/>`,
  'light blue': `<path d="M50 8C62 32 80 46 80 64A30 30 0 0 1 20 64C20 46 38 32 50 8Z" fill="${c('light blue')}" ${O}/><path d="M34 64A16 16 0 0 0 46 80" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  'light yellow': `<path d="M50 6L62 36L94 38L69 57L78 88L50 70L22 88L31 57L6 38L38 36Z" fill="${c('light yellow')}" ${O}/><circle cx="42" cy="50" r="3.500" fill="#3a3357"/><circle cx="58" cy="50" r="3.500" fill="#3a3357"/><path d="M42 59Q50 66 58 59" fill="none" ${O}/>`,
};
export const thingArt = id => ({ vb: [0, 0, 100, 100], body: THINGS[id] });

// A frame on the wall, one unit across.
export function drawFrame(g, x, y, s, room, back) {
  const r = s * 0.13;
  const box = (d, color) => { g.fillStyle = color; g.beginPath(); if (g.roundRect) g.roundRect(x - s / 2 - d, y - s / 2 - d, s + d * 2, s + d * 2, r + d); else g.rect(x - s / 2 - d, y - s / 2 - d, s + d * 2, s + d * 2); g.fill(); };
  box(s * 0.035, room.dark ? '#a9a4e8' : '#8d86b4');
  box(0, back ? '#ffd45e' : room.wood);
  box(-s * 0.09, back || (room.dark ? '#4b479a' : '#d9d3ea'));
}
