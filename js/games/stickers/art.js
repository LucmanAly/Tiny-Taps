// The four pages, cut out of paper. Each has a flat backdrop and pieces that stand
// up when the page is opened, like in a pop-up book. A piece is drawn around the
// spot where it is hinged; its own units fit a phone held upright.

import { barnShape, frond, hill, leafyTree, palm } from '../../engine/scenery.js';
import { f1, flowerHead, ink, painted, PALETTE, rng } from '../../engine/storybook.js';

const EDGE = '<filter id="edge" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.500" result="d"/><feFlood flood-color="#fffdf4"/><feComposite in2="d" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
// Something cut out of paper, with a white edge.
export const paper = (vb, body, how) => ({ vb, body: `<defs>${EDGE}</defs><g filter="url(#edge)">${painted(body, how)}</g>` });
const grad = (id, ...stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const puffy = (x, y, s, fill = '#ffffff', o = 0.95) => `<g fill="${fill}" opacity="${o}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s * 10) / 10})"><circle cx="-34" cy="2" r="19"/><circle cx="-10" cy="-13" r="25"/><circle cx="20" cy="-8" r="21"/><circle cx="42" cy="5" r="15"/><rect x="-52" y="2" width="108" height="19" rx="9"/></g>`;
// A strip of ground across the whole screen, `high` tall, hinged at its lower edge.
// One in front, with something growing on it, also covers the ground below the sheet.
const strip = (L, high, amp, seed, fill, more = '') => { const w = L.w / L.k; const top = high + amp * 1.6 + (more ? 40 : 0); const base = more ? (L.h - L.floor) / L.k + 14 : 14; return paper([-14, -top, w + 28, top + base - 2], hill(w, -high, amp, seed, fill, base) + more); };
const tufts = (w, y, r, colors, n) => Array.from({ length: n }, (_, i) => { const x = f1(w * (i + 0.2 + r() * 0.6) / n), d = f1(y + r() * 12); return `<path d="M${x},${d + 16} Q${x - 1},${d + 6} ${x},${d}" stroke="#5f9d4f" stroke-width="3" fill="none"/>${flowerHead(x, d, 5.5, colors[i % colors.length])}`; }).join('');

/* ---------------- farm ---------------- */

const FARM = {
  flat(L) {
    const { w, h, floor: F, u } = L;
    return `${grad('s', '#8fd4fa', '#d9f3fd', '#fff4d4')}${grad('g', '#c6ea98', '#8fd067')}<rect x="-10" y="-10" width="${w + 20}" height="${f1(F * 0.62)}" fill="url(#s)"/>
      ${puffy(w * 0.2, F * 0.16, u * 1.05)}${puffy(w * 0.93, F * 0.28, u * 0.9)}${puffy(w * 0.46, F * 0.3, u * 0.7)}
      ${hill(w, F * 0.42, F * 0.05, 1, '#b7e3a0', h + 10)}<path d="M-10,${f1(F * 0.52)} Q${f1(w * 0.5)},${f1(F * 0.45)} ${w + 10},${f1(F * 0.52)} V${h + 10} H-10 Z" fill="url(#g)"/>
      ${[0.62, 0.7, 0.79, 0.89].map((y, i) => `<path d="M-10,${f1(F * y)} Q${f1(w * 0.45)},${f1(F * (y - 0.035))} ${w + 10},${f1(F * (y + 0.01))}" stroke="${i % 2 ? '#b9e58a' : '#83c65c'}" stroke-width="${f1(7 * u)}" fill="none" opacity=".45"/>`).join('')}`;
  },
  pieces(L) {
    const r = rng(5), w = L.w / L.k, fence = Array.from({ length: 9 }, (_, i) => `<path d="M${i * 27},0 V-36 l6,-8 l6,8 V0 Z" fill="#fff7ea" ${ink(2, 0.5)}/>`).join('');
    return [
      { at: [0, 0.57], art: strip(L, 60, 14, 2.2, '#a9de86') },
      { at: L.tall ? [0.9, 0.58] : [0.4, 0.62], art: paper([-120, -262, 240, 272], leafyTree(0, 0, 1.12, r) + [[-30, -120], [24, -96], [4, -150], [-52, -84], [44, -132]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#f0503f" ${ink(2, 0.5)}/>`).join('')) },
      { at: L.tall ? [0.45, 0.635] : [0.6, 0.66], art: paper([-6, -54, 260, 62], `<path d="M-2,-26 H242 M-2,-12 H242" stroke="#efdcc0" stroke-width="6"/>${fence}`) },
      { at: [0, 1.0], late: true, art: strip(L, 26, 9, 0.6, '#79c155', tufts(w, -44, r, ['#ffffff', '#ff9fc4', '#ffe066', '#c9a4ff'], Math.round(w / 46))) },
    ];
  },
};
const doorArt = paper([-6, -112, 110, 118], `<path d="M0,-106 H98 V0 H0 Z" fill="#e0725f" stroke="#fff4e0" stroke-width="8" stroke-linejoin="round"/><path d="M6,-100 L92,-6 M92,-100 L6,-6" stroke="#fff4e0" stroke-width="8" stroke-linecap="round"/>`);
const hayArt = () => { const r = rng(9); let s = ''; for (let i = 0; i < 46; i++) { const x = (r() - 0.5) * 118, y = -8 - r() * 58; s += `<path d="M${f1(x)},${f1(y)} l${f1((r() - 0.5) * 26)},${f1(-3 - r() * 6)}" stroke="${r() < 0.5 ? '#d39a2e' : '#ffe79a'}" stroke-width="3.500" stroke-linecap="round"/>`; } return paper([-84, -92, 168, 100], `<path d="M-74,2 Q-86,-40 -60,-66 Q-20,-86 10,-80 Q58,-84 70,-52 Q84,-20 74,2 Z" fill="#f4c34e" ${ink(3)}/>${s}<path d="M-72,-30 Q0,-14 74,-32" stroke="#d95f4d" stroke-width="7" fill="none"/>`); };
const mudArt = paper([-96, -40, 192, 78], `<path d="M-84,2 Q-90,-24 -46,-26 Q-20,-36 14,-28 Q74,-34 82,-4 Q94,22 44,26 Q4,34 -30,26 Q-78,28 -84,2 Z" fill="#8a5a34" ${ink(3)}/><path d="M-62,-4 Q-50,-18 -20,-16 M22,-16 Q50,-20 58,-6" stroke="#b98154" stroke-width="7" stroke-linecap="round" fill="none"/><ellipse cx="10" cy="8" rx="24" ry="7" fill="#74482a"/>`);
const sunRays = { vb: [-80, -80, 160, 160], body: painted(Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M-9,-48 L0,${i % 2 ? -66 : -76} L9,-48 Z" fill="${i % 2 ? '#ffc93a' : '#ffa62e'}" ${ink(2.5, 0.5)}/>`).join('')) };
const sunBall = paper([-52, -52, 104, 104], `<circle r="44" fill="#ffd93a" ${ink(3)}/><circle cx="-14" cy="-16" r="17" fill="#fff0a0" opacity=".8"/><circle cx="-26" cy="12" r="8" fill="#ff9f5a" opacity=".6"/><circle cx="26" cy="12" r="8" fill="#ff9f5a" opacity=".6"/>`);

/* ---------------- jungle ---------------- */

const GREENS = ['#3f8f4c', '#54a04a', '#66b356', '#7cc763'];
const JUNGLE = {
  flat(L) {
    const { w, h, floor: F, u } = L, r = rng(4); let far = '';
    for (let i = 0; i < 9; i++) far += `<g opacity=".55"><rect x="${f1(w * (i + 0.3) / 9)}" y="${f1(F * 0.24)}" width="${f1(9 * u)}" height="${f1(F * 0.3)}" fill="#8fc79a"/><circle cx="${f1(w * (i + 0.35) / 9)}" cy="${f1(F * (0.2 + r() * 0.08))}" r="${f1((36 + r() * 20) * u)}" fill="#a5dba6"/></g>`;
    return `${grad('s', '#a8e8d2', '#e2f8c8', '#fbf9d0')}${grad('g', '#a2d873', '#5fae4e')}<rect x="-10" y="-10" width="${w + 20}" height="${f1(F * 0.66)}" fill="url(#s)"/>${far}
      <path d="M-10,${f1(F * 0.5)} Q${f1(w * 0.4)},${f1(F * 0.44)} ${w + 10},${f1(F * 0.51)} V${h + 10} H-10 Z" fill="url(#g)"/>
      ${[0.58, 0.68, 0.8, 0.91].map((y, i) => `<ellipse cx="${f1(w * [0.7, 0.3, 0.75, 0.35][i])}" cy="${f1(F * y)}" rx="${f1(w * 0.26)}" ry="${f1(11 * u)}" fill="#b9e58a" opacity=".4"/>`).join('')}`;
  },
  pieces(L) {
    const r = rng(8), w = L.w / L.k; let bush = '', top = '', fern = '';
    for (let x = -10; x < w + 20; x += 34) bush += `<circle cx="${f1(x)}" cy="${f1(-34 - r() * 22)}" r="${f1(30 + r() * 12)}" fill="${GREENS[Math.floor(r() * 3)]}" ${ink(2, 0.3)}/>`;
    for (let x = -10; x < w + 30; x += 29) top += frond(x, 0, 52 + r() * 76, 62 + r() * 34, GREENS[Math.floor(r() * 4)]);
    for (let x = 0; x < w + 30; x += 58) for (let i = 0; i < 6; i++) fern += frond(x, 6, -160 + i * 28, 34 + (i % 2) * 12, GREENS[(i + Math.floor(x / 58)) % 4]);
    return [
      { at: [0, 0.54], art: paper([-14, -104, w + 28, 116], `${bush}<rect x="-14" y="-34" width="${w + 28}" height="50" fill="${GREENS[1]}"/>`) },
      { at: [0, 0], hang: true, art: paper([-14, -30, w + 28, 130], `<rect x="-14" y="-30" width="${w + 28}" height="34" fill="${GREENS[0]}"/>${top}`) },
      { at: [0, 1.01], late: true, art: paper([-14, -64, w + 28, 80], fern + [0.12, 0.45, 0.8].map((q, i) => flowerHead(f1(w * q), -30, 8, ['#ff8fb0', '#ffd257', '#d79bff'][i])).join('')) },
    ];
  },
};
const cliffArt = paper([-92, -250, 184, 268], `<path d="M-82,8 Q-90,-80 -70,-150 Q-60,-232 -8,-238 Q48,-240 62,-170 Q84,-90 80,8 Z" fill="#a08d7e" ${ink(3)}/><path d="M-70,-150 Q-40,-170 -30,-140 M58,-120 Q36,-130 32,-104 M-76,-60 Q-52,-74 -44,-50 M70,-40 Q48,-52 44,-30" stroke="#7d6b5e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-70,-196 Q-40,-262 10,-246 Q66,-246 66,-182 Q40,-206 6,-200 Q-34,-206 -70,-196 Z" fill="${GREENS[2]}" ${ink(2.5, 0.5)}/>`);
const poolArt = paper([-104, -36, 208, 74], `<path d="M-92,2 Q-96,-26 -44,-26 Q10,-34 60,-26 Q100,-20 92,6 Q86,28 30,28 Q-88,34 -92,2 Z" fill="#54bdea" ${ink(3)}/><path d="M-60,-2 q12,-9 24,0 t24,0 M10,10 q12,-9 24,0 t24,0" stroke="#e6faff" stroke-width="5" fill="none" stroke-linecap="round"/>`);
const palmArt = paper([-90, -220, 190, 232], palm(0, 4, 140, -8, 1.08) + [[-26, -124, '#ffd93a'], [2, -114, '#ff8a3a'], [22, -126, '#ff5a6a']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="11" fill="${c}" ${ink(2.5, 0.6)}/>`).join(''));
const stemArt = paper([-70, -130, 140, 140], `<path d="M-6,6 Q-22,-60 0,-122 L10,-122 Q-8,-60 8,6 Z" fill="${GREENS[1]}" ${ink(3)}/>${frond(0, 2, -156, 62, GREENS[2])}${frond(2, 2, -24, 62, GREENS[3])}${frond(0, -30, -200, 44, GREENS[3])}`);
// The two halves of a snapping flower, hinged at (0, 0) on the right.
const teeth = (n, y, d) => Array.from({ length: n }, (_, i) => `<path d="M${-104 + i * 21},${y} l10,${d} l10,${-d} Z" fill="#fffbe8" ${ink(1.8, 0.5)}/>`).join('');
const jawUp = paper([-124, -78, 138, 96], `${teeth(5, 0, 15)}<path d="M4,2 H-112 Q-118,-66 -52,-68 Q8,-66 4,2 Z" fill="#f0568c" ${ink(3)}/><g fill="#ffd0e2"><circle cx="-84" cy="-34" r="9"/><circle cx="-54" cy="-50" r="7"/><circle cx="-26" cy="-26" r="9"/></g>`);
const jawLow = paper([-124, -20, 138, 74], `${teeth(5, 0, -15)}<path d="M4,-2 H-112 Q-110,42 -52,46 Q6,44 4,-2 Z" fill="#c93a72" ${ink(3)}/><path d="M-94,4 Q-52,18 -10,4 Z" fill="#7a1f45"/>`);

/* ---------------- ocean ---------------- */

const coral = (x, s, c) => `<g transform="translate(${x} 4) scale(${s})" stroke="${c}" stroke-width="15" stroke-linecap="round" fill="none"><path d="M0,0 V-78 M0,-26 Q-34,-28 -34,-62 M0,-42 Q32,-44 32,-80 M-34,-46 Q-52,-48 -52,-70"/></g>`;
const weed = (x, s, c) => `<path d="M${x - 9 * s},6 Q${x - 26 * s},${-40 * s} ${x - 6 * s},${-74 * s} Q${x + 10 * s},${-104 * s} ${x - 2 * s},${-138 * s} Q${x + 28 * s},${-104 * s} ${x + 14 * s},${-70 * s} Q${x - 4 * s},${-38 * s} ${x + 11 * s},6 Z" fill="${c}" ${ink(2.5, 0.45)}/>`;
const OCEAN = {
  flat(L) {
    const { w, h, floor: F, u } = L; let rays = '', drops = '';
    for (let i = 0; i < 5; i++) rays += `<path d="M${f1(w * (0.1 + i * 0.22))},${f1(F * 0.1)} l${f1(26 * u)},0 L${f1(w * (0.02 + i * 0.22))},${f1(F * 0.86)} l${f1(-70 * u)},0 Z" fill="#fff" opacity=".1"/>`;
    for (let i = 0; i < 12; i++) drops += `<circle cx="${f1(w * ((i * 0.37) % 1))}" cy="${f1(F * (0.2 + (i * 0.23) % 0.6))}" r="${f1((3 + i % 4 * 2) * u)}" fill="none" stroke="#d8f7ff" stroke-width="${f1(1.6 * u)}" opacity=".6"/>`;
    return `${grad('s', '#d3f3ff', '#aee6fb')}${grad('g', '#6fd3f3', '#2f97d8', '#1c6cb8')}<rect x="-10" y="-10" width="${w + 20}" height="${f1(F * 0.2)}" fill="url(#s)"/>${puffy(w * 0.75, F * 0.055, u * 0.7)}
      <path d="M-10,${f1(F * 0.105)} ${Array.from({ length: 8 }, () => `q${f1(w / 28)},${f1(-13 * u)} ${f1(w / 14)},0 t${f1(w / 14)},0`).join(' ')} V${h + 10} H-10 Z" fill="url(#g)"/>${rays}${drops}
      <path d="M-10,${f1(F * 0.86)} Q${f1(w * 0.3)},${f1(F * 0.8)} ${f1(w * 0.6)},${f1(F * 0.86)} T${w + 10},${f1(F * 0.84)} V${h + 10} H-10 Z" fill="#f3dba0"/>`;
  },
  pieces(L) {
    const w = L.w / L.k, r = rng(3); let sand = '';
    for (let i = 0; i < 16; i++) sand += `<circle cx="${f1(r() * w)}" cy="${f1(-4 - r() * 26)}" r="${f1(2 + r() * 3)}" fill="#cfa862" opacity=".7"/>`;
    return [
      { at: [0, 0.88], art: strip(L, 120, 40, 1.4, '#3f9bd6') },
      { at: L.tall ? [0.12, 0.9] : [0.08, 0.95], art: paper([-90, -150, 200, 162], weed(-54, 0.9, '#3fae74') + coral(26, 1.15, '#ff7d92') + weed(82, 0.7, '#6fcf8c')) },
      { at: L.tall ? [0.92, 0.9] : [0.95, 0.96], art: paper([-110, -160, 200, 172], coral(-54, 1, '#ffb056') + weed(10, 1, '#46b87c') + coral(52, 0.8, '#c79bff')) },
      { at: [0, 1.01], late: true, art: strip(L, 28, 9, 0.4, '#ffe6ab', sand + `<g transform="translate(${f1(w * 0.62)} -20) scale(1.5)"><path d="M0,-13 L4,-4 L13,-3 L6,3 L8,12 L0,7 L-8,12 L-6,3 L-13,-3 L-4,-4 Z" fill="#ff9a56" ${ink(1.8, 0.5)}/></g>`) },
    ];
  },
};
const ribs = (y, d) => [-54, -30, -8, 14, 38, 60].map(x => `<path d="M${x * 0.36},${y} Q${x * 0.8},${y + d * 0.5} ${x},${y + d}" stroke="#b06ad0" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`).join('');
const shellUp = paper([-84, -84, 168, 92], `<path d="M-74,0 Q-84,-70 0,-74 Q84,-70 74,0 Q62,-10 50,0 Q37,-10 25,0 Q12,-10 0,0 Q-12,-10 -25,0 Q-37,-10 -50,0 Q-62,-10 -74,0 Z" fill="#d79bf0" ${ink(3)}/>${ribs(-6, -52)}`);
const shellLow = paper([-84, -22, 168, 66], `<path d="M-74,0 Q-62,-12 -50,0 Q-37,-12 -25,0 Q-12,-12 0,0 Q12,-12 25,0 Q37,-12 50,0 Q62,-12 74,0 Q76,36 0,38 Q-76,36 -74,0 Z" fill="#c07be0" ${ink(3)}/>${ribs(8, 20)}`);

/* ---------------- space ---------------- */

const crater = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.34}" fill="#cbb2f5" ${ink(2.5, 0.4)}/><ellipse cx="${x}" cy="${y + 2}" rx="${r * 0.78}" ry="${r * 0.24}" fill="#5a3d94"/>`;
const crystal = (x, s, c, d) => `<g transform="translate(${x} 4) scale(${s})" ${ink(3, 0.6)}><path d="M-14,0 L-22,-52 L-6,-78 L8,-50 L6,0 Z" fill="${c}"/><path d="M6,0 L12,-36 L26,-50 L34,-30 L26,0 Z" fill="${d}"/><path d="M-6,-78 L-4,-10" stroke="#fff" stroke-opacity=".6"/></g>`;
const SPACE = {
  flat(L) {
    const { w, h, floor: F, u } = L, r = rng(21); let stars = '';
    for (let i = 0; i < 80; i++) stars += `<circle cx="${f1(r() * w)}" cy="${f1(r() * F * 0.84)}" r="${f1((0.9 + r() * 2.3) * u)}" fill="${['#ffffff', '#fff2b0', '#cfe4ff'][i % 3]}" opacity="${f1(0.4 + r() * 0.6)}"/>`;
    return `${grad('s', '#17103f', '#3b2486', '#7a4cc0')}${grad('g', '#b79bee', '#7e5fc2')}<filter id="far"><feGaussianBlur stdDeviation="${f1(26 * u)}"/></filter><rect x="-10" y="-10" width="${w + 20}" height="${h + 20}" fill="url(#s)"/>
      <g filter="url(#far)" opacity=".55"><ellipse cx="${f1(w * 0.8)}" cy="${f1(F * 0.52)}" rx="${f1(w * 0.36)}" ry="${f1(F * 0.09)}" fill="#ff7ac0" transform="rotate(-20 ${f1(w * 0.8)} ${f1(F * 0.52)})"/><ellipse cx="${f1(w * 0.2)}" cy="${f1(F * 0.24)}" rx="${f1(w * 0.34)}" ry="${f1(F * 0.08)}" fill="#4fb6ff" transform="rotate(-26 ${f1(w * 0.2)} ${f1(F * 0.24)})"/></g>${stars}
      <path d="M-10,${f1(F * 0.8)} Q${f1(w * 0.5)},${f1(F * 0.7)} ${w + 10},${f1(F * 0.8)} V${h + 10} H-10 Z" fill="url(#g)"/>`;
  },
  pieces(L) {
    const w = L.w / L.k;
    return [
      { at: [0, 0.84], art: strip(L, 52, 20, 0.7, '#8d6ed0', crater(w * 0.2, -26, 24) + crater(w * 0.55, -20, 17) + crater(w * 0.86, -28, 26)) },
      { at: L.tall ? [0.08, 0.9] : [0.06, 0.95], art: paper([-70, -110, 140, 122], crystal(-16, 1.15, '#7fe3ff', '#b7f3ff') + crystal(36, 0.7, '#ff9fd6', '#ffd0ec')) },
      { at: L.tall ? [0.94, 0.88] : [0.95, 0.95], art: paper([-60, -100, 120, 112], crystal(-8, 1, '#ffd45a', '#fff0a6')) },
      { at: [0, 1.01], late: true, art: strip(L, 26, 8, 2.4, '#a98be4', crater(w * 0.12, -18, 26) + crater(w * 0.48, -14, 18)) },
    ];
  },
};
const moonArt = paper([-60, -60, 120, 120], `<circle r="50" fill="#fff0b8" ${ink(3)}/><g fill="#ecd48a"><circle cx="-24" cy="-26" r="10"/><circle cx="28" cy="-18" r="7"/><circle cx="24" cy="26" r="11"/><circle cx="-32" cy="18" r="6"/></g>`);
const ballArt = paper([-60, -60, 120, 120], `<circle r="50" fill="#ff9d5c" ${ink(3)}/><clipPath id="b"><circle r="48"/></clipPath><g clip-path="url(#b)" fill="none" stroke-linecap="round"><path d="M-56,-22 Q0,2 56,-26" stroke="#ffc48a" stroke-width="13"/><path d="M-56,8 Q0,32 56,4" stroke="#e8743c" stroke-width="11"/><path d="M-50,34 Q0,52 50,30" stroke="#ffc48a" stroke-width="9"/></g>`);
const alien = (skin, dark, eyes) => paper([-46, -104, 92, 112], `<path d="M-14,-74 Q-22,-90 -28,-94 M14,-74 Q22,-90 28,-94" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="-29" cy="-95" r="6" fill="#ffd93c"/><circle cx="29" cy="-95" r="6" fill="#ffd93c"/><path d="M-32,4 C-42,-44 -34,-80 0,-80 C34,-80 42,-44 32,4 Z" fill="${skin}" ${ink(3)}/><ellipse cy="-16" rx="18" ry="14" fill="#fff" opacity=".4"/>${eyes.map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s}" fill="#fff" ${ink(2.5)}/><circle cx="${x + 1}" cy="${y + 1}" r="${s * 0.52}" fill="#33264d"/>`).join('')}<path d="M-13,-38 Q0,-20 13,-38 Z" fill="#7a2f4a" ${ink(2.5)}/>`);
const rimArt = paper([-60, -26, 120, 52], `<ellipse rx="50" ry="17" fill="#cbb2f5" ${ink(3, 0.5)}/><ellipse cy="2" rx="39" ry="12" fill="#4a2f80"/>`);

/* ---------------- all of them ---------------- */

export const WORLD_ART = { farm: FARM, jungle: JUNGLE, ocean: OCEAN, space: SPACE };
export const backdrop = (id, L) => ({ vb: [0, 0, L.w, L.h], body: painted(WORLD_ART[id].flat(L), { wobble: false, grain: 0.22 }) });

// What the things on a page are made of.
export const THING_ART = {
  barn: { vb: [-140, -250, 280, 262], body: `<defs>${EDGE}</defs><g filter="url(#edge)"><g transform="translate(-170 -250)">${painted(barnShape())}</g></g>` },
  door: doorArt, hay: hayArt(), mud: mudArt, rays: sunRays, sun: sunBall,
  cliff: cliffArt, pool: poolArt, palm: palmArt, stem: stemArt, jawUp, jawLow,
  shellUp, shellLow, moon: moonArt, ball: ballArt, rim: rimArt,
  alien0: alien('#8fe06a', '#5cb544', [[0, -54, 15]]), alien1: alien('#ff9fd0', '#e0669f', [[-13, -54, 10], [13, -54, 10]]), alien2: alien('#7fd8f5', '#3fa3d0', [[-19, -54, 8], [0, -62, 9], [19, -54, 8]]),
};
// The cover of the closed book, 200 by 260 around its middle.
export const COVER = { vb: [-112, -142, 224, 284], body: `${grad('c', '#ff6f8a', '#e0417a')}${painted(`<rect x="-100" y="-130" width="200" height="260" rx="16" fill="url(#c)" ${ink(4)}/><rect x="-100" y="-130" width="26" height="260" rx="10" fill="#b52d62" ${ink(3, 0.5)}/><path d="M12,-74 L30,-34 L74,-29 L41,1 L50,45 L12,23 L-26,45 L-17,1 L-50,-29 L-6,-34 Z" fill="#ffd93a" ${ink(4)}/><g fill="#fff"><circle cx="-46" cy="86" r="9"/><circle cx="-16" cy="98" r="6"/><circle cx="72" cy="-100" r="8"/><circle cx="66" cy="92" r="10"/></g>`)}` };
export const TINT = { farm: '#d9f3fd', jungle: '#e2f8c8', ocean: '#aee6fb', space: '#17103f' };
export const INK = '#3a3357';
export { PALETTE };
