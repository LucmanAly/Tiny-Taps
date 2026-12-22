// Everything drawn for Hide and Seek: a meadow in four seasons, by day or by
// night, and the places to hide in.

import { hill, leafyTree } from '../../engine/scenery.js';
import { PALETTE as C, f1, flowerHead, ink, painted, rng } from '../../engine/storybook.js';

const SEASON = {
  spring: {
    sky: ['#9fd8f7', '#d6f0fb', '#fff3e2'], hills: ['#c9e9c3', '#b2dfa0'], ground: ['#cfeaa2', '#a3d77f'],
    tree: ['#f7b9cf', '#fbcfdf', '#f3a6c1'], flecks: ['#ffffff', '#e98bab'],
    bush: ['#8ccf78', '#a3dc8b', '#79c169'], specks: ['#ffffff', '#ffd0de', '#fff0a8'],
  },
  summer: {
    sky: ['#82cbf4', '#c2e8fb', '#fdf6d6'], hills: ['#b5dcb4', '#9fd18b'], ground: ['#c2e592', '#97cf6e'],
    tree: C.leaf, flecks: [C.leaf[3], '#5f9d4f'],
    bush: ['#6fb95c', '#86ca70', '#5fa84f'], specks: ['#ffffff', '#ffe27a', '#ff9f8c'],
  },
  autumn: {
    sky: ['#a8cfe6', '#dfeaea', '#ffe6c4'], hills: ['#d9d6a0', '#dcc07a'], ground: ['#e3d58b', '#cdb768'],
    tree: ['#ee9a4a', '#f4b65b', '#dd7a3c'], flecks: ['#ffd98a', '#c55c2e'],
    bush: ['#e39a45', '#f0b559', '#d17f36'], specks: ['#e8763c', '#f2b44a', '#c9552f'],
  },
  winter: {
    sky: ['#a9cdea', '#d8e9f6', '#fbf1ee'], hills: ['#dfebf6', '#eef5fc'], ground: ['#fafdff', '#d9e8f5'],
    tree: ['#6f9f86', '#83b398', '#5d8d75'], flecks: ['#ffffff', '#e3f0fa'],
    bush: ['#7fae92', '#93bfa3', '#6c9c81'], specks: ['#ffffff', '#e9f3fc', '#cfe2f3'],
  },
};
export const SEASONS = Object.keys(SEASON);

// A soft heap of snow lying on something round.
const cap = (x, y, r) => `<path d="M${f1(x - r * 0.88)},${f1(y - r * 0.42)} Q${f1(x - r * 0.72)},${f1(y - r * 1.12)} ${f1(x)},${f1(y - r * 1.1)} Q${f1(x + r * 0.72)},${f1(y - r * 1.12)} ${f1(x + r * 0.88)},${f1(y - r * 0.42)} Q${f1(x + r * 0.6)},${f1(y - r * 0.2)} ${f1(x + r * 0.34)},${f1(y - r * 0.48)} Q${f1(x + r * 0.08)},${f1(y - r * 0.18)} ${f1(x - r * 0.22)},${f1(y - r * 0.48)} Q${f1(x - r * 0.56)},${f1(y - r * 0.16)} ${f1(x - r * 0.88)},${f1(y - r * 0.42)} Z" fill="#fbfdff" ${ink(1.8, 0.28)}/>`;

function pine(x, y, s) {
  const tier = (top, half, low) => `<path d="M${f1(x)},${f1(y - top * s)} L${f1(x + half * s)},${f1(y - low * s)} Q${f1(x)},${f1(y - (low - 9) * s)} ${f1(x - half * s)},${f1(y - low * s)} Z" fill="#6f9f86" ${ink(2.2, 0.45)}/><path d="M${f1(x)},${f1(y - top * s)} L${f1(x + half * 0.5 * s)},${f1(y - (top + low) / 2 * s)} Q${f1(x + half * 0.2 * s)},${f1(y - ((top + low) / 2 - 9) * s)} ${f1(x)},${f1(y - ((top + low) / 2 - 1) * s)} Q${f1(x - half * 0.25 * s)},${f1(y - ((top + low) / 2 - 10) * s)} ${f1(x - half * 0.5 * s)},${f1(y - (top + low) / 2 * s)} Z" fill="#fbfdff"/>`;
  return `<path d="M${f1(x - 6 * s)},${f1(y)} V${f1(y - 26 * s)} h${f1(12 * s)} V${f1(y)} Z" fill="#a8774f" ${ink(2)}/>` + tier(96, 50, 20) + tier(132, 41, 56) + tier(164, 31, 92);
}

export function meadow(w, h, horizon, season, night) {
  const S = SEASON[season], r = rng(23), star = rng(7), u = Math.min(w, h) / 390;
  const [a, b, c] = night ? ['#24346f', '#4b5aa3', '#9a8fce'] : S.sky;
  let high = '';
  if (night) {
    for (let i = 0; i < 60; i++) high += `<circle cx="${f1(star() * w)}" cy="${f1(star() * horizon * 1.1)}" r="${f1((0.9 + star() * 2) * u)}" fill="#fff6c9" opacity="${f1(0.4 + star() * 0.6)}"/>`;
    if (w > h) {     // on a tall screen the wish cloud is where the moon would be
      const mx = w * 0.7, my = horizon * 0.36, m = 24 * u;
      high += `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(m * 1.8)}" fill="#fff6c9" opacity="0.14"/><circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(m)}" fill="#fff1b8" ${ink(2.2, 0.5)}/><circle cx="${f1(mx - m * 0.3)}" cy="${f1(my - m * 0.2)}" r="${f1(m * 0.2)}" fill="#f3df97"/>`;
    }
  }
  const tree = (x, y, s) => (season === 'winter' ? pine(x, y, s) : leafyTree(x, y, s, r, S.tree, S.flecks));
  const woods = [[0.05, 6, 0.78], [0.2, -4, 0.56], [0.36, -10, 0.42], [0.64, -10, 0.44], [0.8, -3, 0.6], [0.95, 8, 0.84]]
    .map(([x, y, s]) => tree(w * x, horizon + y * u, s * u)).join('');
  // A path wanders down between the hiding places.
  const steps = h > w ? 5 : 2, deep = h - horizon;
  let left = '', right = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, y = horizon + 8 * u + deep * t, half = (7 + 34 * t) * u, x = w / 2 + Math.sin(i * 2.4 + 0.6) * w * 0.1 * (0.3 + t);
    left += i ? ` Q${f1(x - half + (i % 2 ? 16 : -16) * u)},${f1(y - deep / steps / 2)} ${f1(x - half)},${f1(y)}` : `M${f1(x - half)},${f1(y)}`;
    right = (i ? `${f1(x + half)},${f1(y)} Q${f1(x + half + (i % 2 ? 16 : -16) * u)},${f1(y - deep / steps / 2)} ` : `${f1(x + half)},${f1(y)}`) + right;
  }
  const sand = season === 'winter' ? '#e6eef8' : season === 'autumn' ? '#efd9a4' : '#f3e2b6';
  let floor = '';
  for (let i = 0; i < 7; i++) floor += `<ellipse cx="${f1(r() * w)}" cy="${f1(horizon + deep * (0.12 + i * 0.13))}" rx="${f1((60 + r() * 70) * u)}" ry="${f1((9 + r() * 9) * u)}" fill="#ffffff" opacity="${season === 'winter' ? 0.5 : 0.16}"/>`;
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = horizon + deep * (0.06 + r() * 0.92), k = (0.6 + 0.6 * (y - horizon) / deep) * u;
    if (season === 'winter') floor += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(13 * k)}" ry="${f1(4 * k)}" fill="#c9dcee" opacity="0.6"/>`;
    else if (season === 'autumn') floor += `<path transform="translate(${f1(x)},${f1(y)}) rotate(${f1(r() * 360)}) scale(${f1(k * 10) / 10})" d="M-9,0 Q0,-8 10,0 Q0,8 -9,0 Z" fill="${S.specks[i % 3]}" ${ink(1.6, 0.4)}/>`;
    else floor += i % 2 ? flowerHead(f1(x), f1(y), 4.4 * k, S.specks[i % 3]) : `<path d="M${f1(x)},${f1(y)} q${f1(-3 * k)},${f1(-9 * k)} ${f1(-8 * k)},${f1(-13 * k)} M${f1(x)},${f1(y)} q0,${f1(-11 * k)} ${f1(1 * k)},${f1(-17 * k)} M${f1(x)},${f1(y)} q${f1(4 * k)},${f1(-8 * k)} ${f1(9 * k)},${f1(-12 * k)}" stroke="#6aa958" stroke-width="${f1(2.6 * k)}" stroke-linecap="round" fill="none"/>`;
  }
  const dim = night ? `<filter id="light" color-interpolation-filters="sRGB" x="-5%" y="-5%" width="110%" height="110%"><feComponentTransfer>${[0.5, 0.6, 0.86].map((k, i) => `<feFunc${'RGB'[i]} type="linear" slope="${k}"/>`).join('')}</feComponentTransfer></filter>` : '';
  return { vb: [0, 0, w, h], body: painted(`
  <linearGradient id="airG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.65" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
  <linearGradient id="landG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${S.ground[0]}"/><stop offset="1" stop-color="${S.ground[1]}"/></linearGradient>
  ${dim}
  <rect x="-10" y="-10" width="${w + 20}" height="${f1(horizon + 60)}" fill="url(#airG)"/>
  ${high}
  <g${night ? ' filter="url(#light)"' : ''}>
  ${hill(w, horizon - 26 * u, 24 * u, 1.2, S.hills[0], horizon + 40)}
  ${hill(w, horizon - 8 * u, 16 * u, 3.4, S.hills[1], horizon + 50)}
  ${woods}
  <path d="M-10,${f1(horizon + 8 * u)} Q${f1(w * 0.35)},${f1(horizon - 10 * u)} ${f1(w + 10)},${f1(horizon + 9 * u)} V${h + 10} H-10 Z" fill="url(#landG)"/>
  <path d="${left} L${right} Z" fill="${sand}" ${ink(2.2, 0.28)}/>
  ${floor}
  </g>`) };
}

/* ---------------- places to hide ----------------
   All in one 300 x 240 space, standing on y = 226. `front` hides the animal.
   A place with a `hole` is a little house: the animal stands inside and, when
   the `doors` swing open, looks out over the low half that stays shut. Without one it ducks down behind `front`, whose top is at `top`. */

export const VB = [0, 0, 300, 240];
export const BASE = 226;
const shade = `<ellipse cx="150" cy="225" rx="136" ry="12" fill="#3c4a2a" opacity="0.2"/>`;
const def = (body, vb = VB) => ({ vb, body: painted(body) });

function bush(S, season) {
  const r = rng(5);
  const puffs = [[60, 170, 50], [110, 122, 58], [178, 108, 64], [242, 162, 50], [200, 184, 42], [96, 188, 38], [150, 172, 56]];
  let deco = '';
  for (let i = 0; i < 26; i++) {
    const [x, y, q] = puffs[i % 7], a = r() * 6.3, d = Math.sqrt(r()) * q * 0.78;
    const px = x + Math.cos(a) * d, py = Math.min(212, y + Math.sin(a) * d);
    if (i % 3) deco += `<path transform="translate(${f1(px)},${f1(py)}) rotate(${f1(r() * 360)})" d="M-10,0 Q0,-7 10,0 Q0,7 -10,0 Z" fill="${S.bush[(i + 1) % 3]}" ${ink(1.4, 0.25)}/>`;
    else if (season === 'spring') deco += flowerHead(f1(px), f1(py), 6.5, i % 2 ? '#ffd0de' : '#ffffff');
    else if (season === 'summer') deco += `<circle cx="${f1(px)}" cy="${f1(py)}" r="7" fill="#ee5f5b" ${ink(1.8, 0.5)}/><circle cx="${f1(px - 2)}" cy="${f1(py - 2.4)}" r="1.9" fill="#ffd9d2"/>`;
  }
  if (season === 'winter') deco += [puffs[0], puffs[3], puffs[1], puffs[2]].map(p => cap(...p)).join('');
  return { top: 58, front: def(shade
    + puffs.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="none" ${ink(7, 0.55)}/>`).join('')
    + puffs.map(([x, y, q], i) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${S.bush[i % 3]}"/>`).join('')
    + puffs.slice(0, 4).map(([x, y, q]) => `<ellipse cx="${x - q * 0.24}" cy="${y - q * 0.36}" rx="${q * 0.5}" ry="${q * 0.34}" fill="#ffffff" opacity="0.17"/>`).join('') + deco) };
}

function flowers(S) {
  const r = rng(12), greens = ['#6fb95c', '#86ca70', '#5fa84f'];
  let tall = '', low = '';
  for (let i = 0; i < 30; i++) {
    const x = 22 + i * 8.9, up = 74 + r() * 52 + 26 * Math.sin(i / 29 * Math.PI), lean = (x - 150) * 0.16 + (r() - 0.5) * 22;
    tall += `<path d="M${f1(x - 9)},226 Q${f1(x - 5 + lean * 0.3)},${f1(226 - up * 0.6)} ${f1(x + lean)},${f1(226 - up)} Q${f1(x + 9 + lean * 0.3)},${f1(226 - up * 0.5)} ${f1(x + 9)},226 Z" fill="${greens[i % 3]}" ${ink(1.8, 0.35)}/>`;
  }
  const colors = ['#ff8fab', '#ffd257', '#ffffff', '#c69cf4', '#ff9b6a'];
  [[42, 124, 14], [84, 84, 17], [132, 62, 18], [182, 70, 17], [226, 92, 16], [262, 132, 14], [108, 134, 14], [158, 122, 16], [208, 146, 13], [62, 170, 12], [242, 180, 12], [134, 182, 12]]
    .forEach(([x, y, s], i) => { low += `<path d="M${x},226 Q${x - 4},${(226 + y) / 2} ${x},${y}" stroke="#5f9d4f" stroke-width="5" fill="none"/>` + flowerHead(x, y, s, colors[i % 5]); });
  return { top: 82, front: def(shade + tall + low) };
}

function log(S, season) {
  return { top: 96, front: def(`${shade}
  <path d="M232,112 q26,-26 20,-48 q20,8 22,30 q-4,18 -18,30 Z" fill="#a8774f" ${ink(3)}/>
  <path d="M46,104 Q26,106 24,164 Q26,216 48,220 H252 Q282,214 282,162 Q282,108 250,102 Z" fill="#b07d50" ${ink(3.5)}/>
  <path d="M60,124 H196 M44,146 H140 M160,150 H214 M54,172 H186 M44,198 H120 M146,200 H216" stroke="#8a5a35" stroke-width="4.5" stroke-linecap="round" opacity="0.65"/>
  <ellipse cx="106" cy="172" rx="15" ry="11" fill="#8a5a35" ${ink(2, 0.5)}/><ellipse cx="106" cy="172" rx="7" ry="5" fill="#6d4427"/>
  <ellipse cx="250" cy="161" rx="32" ry="57" fill="#f0cf98" ${ink(3.5)}/><ellipse cx="250" cy="161" rx="21" ry="39" fill="none" stroke="#c99a5f" stroke-width="4"/><ellipse cx="250" cy="161" rx="10" ry="20" fill="none" stroke="#c99a5f" stroke-width="4"/>
  ${season === 'winter'
    ? `<path d="M34,118 Q46,90 78,96 Q120,84 160,95 Q214,84 252,100 Q242,122 218,112 Q196,130 170,114 Q140,132 112,114 Q84,132 66,114 Q48,128 34,118 Z" fill="#fbfdff" ${ink(2, 0.3)}/>`
    : `<path d="M44,108 Q66,92 96,102 Q128,90 160,103 Q150,118 132,111 Q112,126 92,112 Q66,126 44,108 Z" fill="${S.bush[1]}" ${ink(2, 0.4)}/>
  <g ${ink(2.2, 0.6)}><path d="M186,104 v-20 h12 v20 Z" fill="#fff4df"/><path d="M172,86 Q176,62 192,62 Q210,62 212,86 Q192,94 172,86 Z" fill="#ee6a5a"/></g><circle cx="186" cy="76" r="3.6" fill="#fff"/><circle cx="198" cy="80" r="3" fill="#fff"/><circle cx="197" cy="70" r="2.6" fill="#fff"/>`}
  ${[[30, 1], [62, 0.8], [150, 0.9], [206, 1]].map(([x, s]) => [-34, -12, 10, 32].map(a => `<path transform="translate(${x},228) rotate(${a}) scale(${s})" d="M-6,0 Q-8,-24 0,-40 Q8,-24 6,0 Z" fill="${S.bush[0]}" ${ink(1.8, 0.4)}/>`).join('')).join('')}`) };
}

function hay() {
  const r = rng(31);
  let straw = '';
  for (let i = 0; i < 90; i++) {
    const t = r(), y = 70 + t * 148, half = 34 + 92 * Math.sqrt(t), x = 150 + (r() * 2 - 1) * half;
    straw += `<path d="M${f1(x)},${f1(y)} l${f1((r() - 0.5) * 22)},${f1(10 + r() * 13)}" stroke="${['#d59a30', '#fbe08c', '#e0ab3e'][i % 3]}" stroke-width="3.6" stroke-linecap="round"/>`;
  }
  return { top: 64, front: def(`${shade}<path d="M20,224 Q16,170 52,128 Q70,74 118,58 Q150,40 186,60 Q232,76 250,130 Q284,172 280,224 Q150,238 20,224 Z" fill="#f2c14f" ${ink(3.5)}/>${straw}
  <path d="M46,142 Q150,176 256,140" stroke="#b5793a" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M150,164 q-26,-20 -30,2 q4,18 30,-2 q26,-20 30,2 q-4,18 -30,-2 Z" fill="#e5705c" ${ink(2.4, 0.6)}/>`) };
}

function snow() {
  return { top: 66, front: def(`${shade}<path d="M16,224 Q14,166 58,136 Q66,78 118,60 Q152,42 188,62 Q236,80 244,138 Q288,168 284,224 Q150,238 16,224 Z" fill="#f7fbff" ${ink(3.5, 0.5)}/>
  <path d="M40,212 Q96,190 150,206 Q216,190 262,212 Q150,232 40,212 Z M196,84 Q226,104 226,136 Q214,116 196,84 Z" fill="#cfe1f2" opacity="0.8"/>
  <circle cx="122" cy="126" r="9" fill="#4a3b46"/><circle cx="178" cy="126" r="9" fill="#4a3b46"/><circle cx="119" cy="123" r="3" fill="#fff"/><circle cx="175" cy="123" r="3" fill="#fff"/>
  <path d="M146,138 L200,152 L148,158 Q140,148 146,138 Z" fill="#f59a45" ${ink(2.4, 0.6)}/><path d="M116,166 Q148,192 184,168" stroke="#4a3b46" stroke-width="6" stroke-linecap="round" fill="none"/>
  <circle cx="98" cy="150" r="10" fill="#ffc3cf" opacity="0.8"/><circle cx="206" cy="146" r="10" fill="#ffc3cf" opacity="0.8"/>`) };
}

function barn(S, season) {
  return {
    hole: [62, 106, 238, BASE],
    back: def(`<path d="M56,100 H244 V224 H56 Z" fill="#5b3226"/><path d="M56,224 V200 Q104,182 150,196 Q200,182 244,200 V224 Z" fill="#d9a63f"/>`),
    front: def(`${shade}<path fill-rule="evenodd" d="M32,224 V104 L66,48 L150,16 L234,48 L268,104 V224 Z M62,226 V106 H238 V226 Z" fill="#d95f4d" ${ink(3.5)}/>
  <path d="M45,120 V222 M255,120 V222" stroke="#a63f33" stroke-width="3" opacity="0.55"/>
  <path d="M62,224 V106 H238 V224" fill="none" stroke="#fff4e0" stroke-width="10" stroke-linejoin="round"/>
  <path d="M14,110 L54,40 L150,4 L246,40 L286,110 L262,120 L230,60 L150,30 L70,60 L38,120 Z" fill="#8f7d74" ${ink(3.5)}/>
  <circle cx="150" cy="68" r="19" fill="#6b3a2a" stroke="#fff4e0" stroke-width="7"/><path d="M150,51 V85 M133,68 H167" stroke="#fff4e0" stroke-width="5"/>
  ${[62, 150].map(x => `<rect x="${x + 2}" y="190" width="84" height="34" fill="#e0725f" ${ink(3)}/><path d="M${x + 10},197 H${x + 78} V218 H${x + 10} Z M${x + 10},197 L${x + 78},218 M${x + 78},197 L${x + 10},218" fill="none" stroke="#fff4e0" stroke-width="6" stroke-linejoin="round"/>`).join('')}
  ${season === 'winter' ? `<path d="M22,98 L56,38 L150,3 L244,38 L278,98 Q262,104 252,84 Q236,74 232,54 Q206,52 192,38 Q170,40 150,22 Q130,40 108,38 Q94,54 68,54 Q64,76 48,84 Q38,104 22,98 Z" fill="#fbfdff" ${ink(2, 0.3)}/>` : ''}`),
    doors: ['left', 'right'].map((side, i) => ({
      box: [62 + i * 88, 106, 88, 84], side,
      art: def(`<rect x="2" y="2" width="84" height="80" fill="#e0725f" ${ink(3)}/><path d="M11,11 H77 V73 H11 Z M11,11 L77,73 M77,11 L11,73" fill="none" stroke="#fff4e0" stroke-width="6" stroke-linejoin="round"/>`, [0, 0, 88, 84]),
    })),
  };
}

function mushroom(S, season) {
  const dots = [[70, 66, 15], [120, 36, 14], [178, 58, 20], [232, 74, 14], [126, 84, 12], [208, 30, 9], [40, 92, 8]];
  return {
    hole: [74, 108, 226, BASE],
    back: def(`<path d="M70,104 H230 V224 H70 Z" fill="#6a4632"/><path d="M70,224 V206 Q150,192 230,206 V224 Z" fill="#8a5f42"/>`),
    front: def(`${shade}<path fill-rule="evenodd" d="M54,96 Q54,170 38,224 H262 Q246,170 246,96 Z M74,226 V146 Q74,108 112,108 H188 Q226,108 226,146 V226 Z" fill="#fff0d8" ${ink(3.5)}/>
  <path d="M74,224 V146 Q74,108 112,108 H188 Q226,108 226,146 V224" fill="none" stroke="#d9b98c" stroke-width="7"/>
  <path d="M77,224 V194 H223 V224 Z" fill="#b98450" ${ink(3)}/><path d="M113,196 V222 M150,196 V222 M187,196 V222" stroke="#8a5a35" stroke-width="3" opacity="0.6"/><rect x="70" y="187" width="160" height="10" rx="5" fill="#cf9a62" ${ink(2.4, 0.6)}/>
  <path d="M10,98 Q150,132 290,98 Q250,116 150,118 Q50,116 10,98 Z" fill="#f3d9b3" ${ink(3)}/>
  <path d="M8,100 Q8,8 150,4 Q292,8 292,100 Q230,116 150,116 Q70,116 8,100 Z" fill="${season === 'autumn' ? '#e08a3f' : '#ea6353'}" ${ink(3.5)}/>
  ${dots.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#fff8ee" ${ink(1.8, 0.3)}/>`).join('')}
  ${season === 'winter' ? `<path d="M28,58 Q58,4 150,2 Q242,4 272,58 Q250,72 232,50 Q212,72 190,46 Q170,66 146,44 Q122,68 100,46 Q78,72 60,52 Q44,72 28,58 Z" fill="#fbfdff" ${ink(2, 0.3)}/>` : ''}
  ${[44, 60, 242, 258].map((x, i) => `<path d="M${x},228 q${i % 2 ? 6 : -8},-16 ${i % 2 ? 12 : -12},-26 M${x},228 q0,-20 2,-32" stroke="${S.bush[0]}" stroke-width="5" stroke-linecap="round" fill="none"/>`).join('')}`),
    doors: [{
      box: [74, 108, 152, 80], side: 'left',
      art: def(`<path d="M3,78 V38 Q3,3 38,3 H114 Q149,3 149,38 V78 Z" fill="#b98450" ${ink(3)}/><path d="M39,5 V76 M76,5 V76 M113,5 V76" stroke="#8a5a35" stroke-width="3" opacity="0.6"/>
      <path d="M76,36 q-16,-19 -22,-5 q-1,12 22,26 q23,-14 22,-26 q-6,-14 -22,5 Z" fill="#ffe9a8" ${ink(2.4, 0.6)}/><circle cx="130" cy="48" r="6" fill="#f3c65b" ${ink(2, 0.6)}/>`, [0, 0, 152, 80]),
    }],
  };
}

export const PLACES = { bush, flowers, log, hay, snow, barn, mushroom };
// No flowers or hay in the snow, no snow heap in summer.
export const placesIn = season => (season === 'winter' ? ['bush', 'log', 'snow', 'barn', 'mushroom'] : ['bush', 'log', 'hay', 'flowers', 'barn', 'mushroom']);
export const makePlace = (kind, season) => PLACES[kind](SEASON[season], season);
// What flies up when something is found there, and how that sounds.
export const PUFF = {
  bush: season => [SEASON[season].bush[0], 'rustle'], flowers: () => ['#ffb3c7', 'rustle'], log: () => ['#b07d50', 'thud'],
  hay: () => ['#f2c14f', 'rustle'], snow: () => ['#ffffff', 'crunch'], barn: () => ['#f2c14f', 'click'], mushroom: () => ['#ffd9a0', 'click'],
};

// The cloud that shows who to look for.
export function wishCloud() {
  const puffs = [[58, 104, 40], [98, 66, 46], [152, 58, 48], [196, 92, 42], [168, 124, 42], [98, 128, 40], [130, 96, 56]];
  return { vb: [0, 0, 240, 180], body: painted(puffs.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="none" ${ink(6, 0.4)}/>`).join('')
    + puffs.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#ffffff"/>`).join(''), { grain: false }) };
}
