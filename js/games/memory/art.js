// The picnic, painted in code: five places to spread a blanket, the blanket,
// everything an animal can hide in, the food, and the cake.

import { barnShape, hill, leafyTree, palm, pine } from '../../engine/scenery.js';
import { PALETTE as C, f1, flowerHead, ink, painted, rng } from '../../engine/storybook.js';

/* ---------------- places ---------------- */

const LEAVES = {
  autumn: ['#ee9a3e', '#f6b84a', '#d9743a', '#f8cf6a'],
  night: ['#3f6f73', '#4b7f80', '#356066', '#5a9290'],
};

// Everything between the sky (painted live, so it can go on forever) and the
// blanket. `L.top` is where the blanket begins.
export function placeArt(place, L) {
  const { w, h, u, tall } = L, r = rng(11 + place.id.length), H = L.top - 6 * u;
  const [light, deep] = place.ground, leaf = LEAVES[place.id];
  const tree = (x, y, s) => leafyTree(x, y, s, r, leaf || C.leaf, leaf && [leaf[3], leaf[2]]);
  let out = '';
  const far = { meadow: '#c3e6c4', beach: '#58bfe6', autumn: '#ecc98a', night: '#6476b4', snow: '#dbe9f7' }[place.id];
  const near = { meadow: '#a9db92', beach: '#f6dea2', autumn: '#dcb45e', night: '#4f7fa0', snow: '#eef6fd' }[place.id];
  const big = tall ? 1 : 0.86;
  if (place.id === 'beach') {
    const sea = H - 74 * u;
    out += `<rect x="-20" y="${f1(sea)}" width="${w + 40}" height="${f1(120 * u)}" fill="${far}"/>`;
    for (let i = 0; i < 15; i++) { const x = r() * w, y = sea + (12 + r() * 44) * u; out += `<path d="M${f1(x)},${f1(y)} q${f1(9 * u)},${f1(-6 * u)} ${f1(18 * u)},0 t${f1(18 * u)},0" stroke="#d9f4ff" stroke-width="${f1(3 * u)}" fill="none" stroke-linecap="round" opacity=".8"/>`; }
    out += `<g transform="translate(${f1(w * 0.62)},${f1(sea + 10 * u)}) scale(${f1(u * 0.95)})"><path d="M-34,0 H34 L24,17 H-24 Z" fill="#e5645a" ${ink(3)}/><path d="M0,-4 V-62" stroke="${C.woodDeep}" stroke-width="4"/><path d="M4,-60 Q34,-40 36,-8 H4 Z" fill="#fff" ${ink(2.5, 0.6)}/><path d="M-4,-50 Q-24,-30 -26,-8 H-4 Z" fill="#ffd45e" ${ink(2.5, 0.6)}/></g>`;
    out += hill(w, H - 6 * u, 7 * u, 2, near, h + 20);
    out += palm(w * 0.09, H + 10 * u, 118 * u * big, 12 * u, 0.95 * u) + palm(w * 0.93, H + 8 * u, 96 * u * big, -10 * u, 0.85 * u);
    out += `<g transform="translate(${f1(w * (tall ? 0.78 : 0.8))},${f1(H + 6 * u)}) scale(${f1(u * 0.85)})"><path d="M-40,0 V-30 h8 v-7 h8 v7 h8 v-7 h6 V-58 h7 v-7 h7 v7 h7 v-7 h7 v7 V-37 h6 v7 h8 v-7 h8 v7 h8 V0 Z" fill="#f0d49a" ${ink(2.5, 0.6)}/><path d="M-8,0 v-12 a8,9 0 0 1 16,0 v12 Z" fill="#a9825a"/><path d="M0,-64 v-22 l20,7 -20,8" fill="#ff7eb6" ${ink(2.2, 0.6)}/></g>`;
  } else {
    out += hill(w, H - 62 * u, 20 * u, 1.3, far, h);
    if (place.id === 'snow') {
      for (const [x, s] of [[0.2, 0.9], [0.55, 1.15], [0.86, 0.8]]) out = `<path d="M${f1(w * x - 120 * s * u)},${f1(H - 30 * u)} L${f1(w * x)},${f1(H - (30 + 96 * s) * u)} L${f1(w * x + 120 * s * u)},${f1(H - 30 * u)} Z" fill="#b9d3ee" ${ink(2.5 * u, 0.25)}/><path d="M${f1(w * x - 40 * s * u)},${f1(H - (30 + 64 * s) * u)} L${f1(w * x)},${f1(H - (30 + 96 * s) * u)} L${f1(w * x + 40 * s * u)},${f1(H - (30 + 64 * s) * u)} Q${f1(w * x)},${f1(H - (30 + 46 * s) * u)} ${f1(w * x - 40 * s * u)},${f1(H - (30 + 64 * s) * u)} Z" fill="#fff"/>` + out;
    }
    if (place.id === 'meadow') out += `<g transform="translate(${f1(w * 0.56)},${f1(H - 134 * u * 0.82)}) scale(${f1(0.42 * u)})">${barnShape()}</g>`;
    out += hill(w, H - 26 * u, 14 * u, 3.4, near, h);
    const trees = tall ? [[0.07, 0.98], [0.3, 0.6], [0.95, 0.9], [0.8, 0.55]] : [[0.05, 0.95], [0.2, 0.7], [0.34, 0.5], [0.68, 0.55], [0.82, 0.75], [0.96, 0.95]];
    for (const [x, s] of trees) out += place.id === 'snow' ? pine(w * x, H - (2 + s * 6) * u, s * 1.25 * u * big) : tree(w * x, H - (2 + s * 5) * u, s * u * big);
    if (place.id === 'meadow' || place.id === 'autumn') {
      const y = H - 5 * u;
      out += `<path d="M${f1(w * 0.36)},${f1(y - 15 * u)} H${f1(w * 0.7)} M${f1(w * 0.36)},${f1(y - 6 * u)} H${f1(w * 0.7)}" stroke="#f7ead4" stroke-width="${f1(4.5 * u)}"/>`;
      for (let x = w * 0.37; x < w * 0.7; x += 21 * u) out += `<path d="M${f1(x - 4 * u)},${f1(y)} v${f1(-22 * u)} l${f1(4 * u)},${f1(-5 * u)} l${f1(4 * u)},${f1(5 * u)} v${f1(22 * u)} Z" fill="#fff7ea" ${ink(1.8 * u, 0.45)}/>`;
    }
    if (place.id === 'night') {
      // A string of lanterns from tree to tree.
      const a = [w * 0.06, H - 92 * u * big], b = [w * 0.95, H - 86 * u * big], at = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 34 * u];
      out += `<path d="M${Array.from({ length: 21 }, (_, i) => at(i / 20).map(f1).join(',')).join(' L')}" fill="none" stroke="#2f3560" stroke-width="${f1(2.6 * u)}"/>`;
      ['#ffd45e', '#ff8fa0', '#9fe08a', '#8fd3f5', '#ffb36a', '#d9b0ff', '#ffd45e'].forEach((c, i) => { const [x, y] = at((i + 0.7) / 7.4); out += `<circle cx="${f1(x)}" cy="${f1(y + 13 * u)}" r="${f1(23 * u)}" fill="${c}" opacity=".22"/><ellipse cx="${f1(x)}" cy="${f1(y + 13 * u)}" rx="${f1(10 * u)}" ry="${f1(12 * u)}" fill="${c}" ${ink(2 * u, 0.6)}/><rect x="${f1(x - 5 * u)}" y="${f1(y - u)}" width="${f1(10 * u)}" height="${f1(4 * u)}" rx="2" fill="#6b4a3a"/>`; });
    }
    if (place.id === 'snow') out += `<g transform="translate(${f1(w * 0.52)},${f1(H - 4 * u)}) scale(${f1(0.92 * u)})"><circle cy="-20" r="25" fill="#fff" ${ink(2.5, 0.4)}/><circle cy="-56" r="18" fill="#fff" ${ink(2.5, 0.4)}/><path d="M-19,-44 Q0,-34 19,-44 L18,-37 Q0,-27 -18,-37 Z" fill="#f0605a" ${ink(2, 0.6)}/><path d="M-3,-56 l-19,4 19,3 Z" fill="#ff8f3a"/><g fill="#3a3357"><circle cx="-7" cy="-62" r="2.6"/><circle cx="7" cy="-62" r="2.6"/><circle cy="-22" r="2.6"/><circle cy="-11" r="2.6"/></g><path d="M-19,-70 H19 M-12,-71 V-90 H12 V-71 Z" fill="#5a6488" stroke="#3f4767" stroke-width="5" stroke-linejoin="round"/></g>`;
    if (place.id === 'autumn') for (const [x, s] of [[0.2, 1], [0.26, 0.7]]) out += `<g transform="translate(${f1(w * x)},${f1(H - 2 * u)}) scale(${f1(s * u)})"><path d="M0,-30 q2,-10 9,-11" stroke="#6f9a4a" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="-13" cy="-14" rx="14" ry="16" fill="#f0852f" ${ink(2, 0.6)}/><ellipse cx="13" cy="-14" rx="14" ry="16" fill="#f0852f" ${ink(2, 0.6)}/><ellipse cy="-14" rx="12" ry="18" fill="#ff9a40" ${ink(2, 0.6)}/></g>`;
  }
  // The ground the blanket lies on.
  out += `<defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${deep}"/></linearGradient></defs>`
    + hill(w, H + 1 * u, 4 * u, 5, 'url(#gr)', h + 20);
  const speck = place.id === 'beach' ? '#d9b06a' : place.id === 'snow' ? '#b9d3ee' : deep;
  for (let i = 0; i < 26; i++) {
    const y = L.top + r() * (h - L.top), side = r() < 0.5 ? 0 : 1, gap = (w - L.wide(y)) / 2 + 6 * u, x = side ? w - r() * gap : r() * gap;
    out += place.id === 'beach' || place.id === 'snow' ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1((1.5 + r() * 2.5) * u)}" fill="${speck}"/>`
      : i % 3 ? `<path d="M${f1(x)},${f1(y)} q${f1(-3 * u)},${f1(-8 * u)} ${f1(-5 * u)},${f1(-11 * u)} M${f1(x)},${f1(y)} V${f1(y - 13 * u)} M${f1(x)},${f1(y)} q${f1(3 * u)},${f1(-8 * u)} ${f1(6 * u)},${f1(-10 * u)}" stroke="${speck}" stroke-width="${f1(2.6 * u)}" fill="none" stroke-linecap="round"/>`
        : flowerHead(f1(x), f1(y), 5 * u, ['#fff', '#ffd6e0', '#fff0a8'][i % 9 / 3 | 0]);
  }
  return { vb: [0, -170 * u, w, h + 170 * u], body: painted(out, { wobble: false }) };
}

/* ---------------- the blanket ---------------- */

export function blanketArt(place, L) {
  const [base, color, kind] = place.cloth, { top: T, bottom: B, mid, u, wide } = L;
  const x = (k, y) => mid + (k - 0.5) * wide(y), quad = (a, b, y0, y1) => `M${f1(x(a, y0))},${f1(y0)} L${f1(x(b, y0))},${f1(y0)} L${f1(x(b, y1))},${f1(y1)} L${f1(x(a, y1))},${f1(y1)} Z`;
  let out = '';
  // Its thickness and fringe, seen from the front.
  const fringe = Math.max(16, Math.round(wide(B) / (15 * u)));
  for (let i = 0; i < fringe; i++) { const a = x((i + 0.5) / fringe, B); out += `<path d="M${f1(a - 4 * u)},${f1(B)} L${f1(a - 3 * u)},${f1(B + 11 * u)} M${f1(a + 4 * u)},${f1(B)} L${f1(a + 3 * u)},${f1(B + 10 * u)}" stroke="${base}" stroke-width="${f1(3.4 * u)}" stroke-linecap="round"/>`; }
  out += `<path d="${quad(-0.006, 1.006, T - 1, B + 5 * u)}" fill="${color}" ${ink(2.5 * u, 0.6)}/><path d="${quad(0, 1, T, B)}" fill="${base}"/>`;
  const cols = Math.max(9, Math.round(wide(B) / (48 * u)) | 1), step = 1 / cols;
  for (let i = 0; i < cols; i += 2) out += `<path d="${quad(i * step, (i + 1) * step, T, B)}" fill="${color}" opacity="${kind === 'stripe' ? 0.92 : 0.55}"/>`;
  if (kind === 'check') {
    // Rows get taller toward the front.
    const n = Math.max(5, Math.round((B - T) / (40 * u)) | 1), at = k => T + (B - T) * (k * 0.82 + k * k * 0.18);
    for (let i = 0; i < n; i += 2) out += `<path d="${quad(0, 1, at(i / n), at((i + 1) / n))}" fill="${color}" opacity=".55"/>`;
  }
  out += `<path d="${quad(0.012, 0.988, T + 5 * u, B - 6 * u)}" fill="none" stroke="#fff" stroke-width="${f1(2 * u)}" stroke-dasharray="${f1(8 * u)} ${f1(7 * u)}" opacity=".8"/>`;
  return { vb: [-0.06 * L.w, T - 6 * u, L.w * 1.12, B - T + 26 * u], body: painted(out, { wobble: false }) };
}

/* ---------------- hiding places ---------------- */

// All of them stand on (0, 0) and are about 100 wide. `rim` is how high the
// opening is; a lid's origin sits on it.
const shine = d => `<path d="${d}" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".6"/>`;
const hole = (y, rx, ry, col = '#5b3a2c') => `<ellipse cy="${y}" rx="${rx}" ry="${ry}" fill="${col}" ${ink(3, 0.9)}/>`;
const KIND = {
  basket(c, d) {
    let weave = '';
    for (let row = 0; row < 4; row++) for (let i = 0; i < 7; i++) weave += `<path d="M${-42 + i * 13 + (row % 2) * 6},${-40 + row * 11} q5,4 10,0" stroke="${C.woodDark}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
    return {
      rim: 48,
      back: hole(-48, 45, 11) + `<path d="M-43,-50 A44,50 0 0 1 43,-50" fill="none" stroke="${C.ink}" stroke-width="11" opacity=".8"/><path d="M-43,-50 A44,50 0 0 1 43,-50" fill="none" stroke="${C.woodLight}" stroke-width="6.5"/>`,
      front: `<path d="M-46,-48 Q0,-30 46,-48 L37,-5 Q0,6 -37,-5 Z" fill="${C.woodLight}" ${ink(3, 0.9)}/>${weave}<path d="M-47,-48 Q0,-29 47,-48" fill="none" stroke="${C.ink}" stroke-width="12" stroke-linecap="round" opacity=".85"/><path d="M-47,-48 Q0,-29 47,-48" fill="none" stroke="${C.wood}" stroke-width="7.5" stroke-linecap="round"/>`,
      lid: `<path d="M-49,3 Q-44,-22 -20,-27 Q0,-35 20,-27 Q44,-22 49,3 L40,14 L30,7 L20,17 L10,10 L0,20 L-10,10 L-20,17 L-30,7 L-40,14 Z" fill="${c}" ${ink(3, 0.9)}/>${[[-28, -8], [-8, -16], [12, -14], [31, -6], [-18, 5], [2, 2], [21, 4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4" fill="#fff" opacity=".9"/>`).join('')}${flowerHead(0, -30, 6, '#fff')}`,
    };
  },
  pot(c, d) {
    return {
      rim: 52,
      back: hole(-52, 41, 9, '#4a4058'),
      front: `<path d="M-42,-38 h-9 a7,7 0 0 0 0,14 h10 M42,-38 h9 a7,7 0 0 1 0,14 h-10" fill="none" stroke="${C.ink}" stroke-width="11" stroke-linecap="round" opacity=".85"/><path d="M-42,-38 h-9 a7,7 0 0 0 0,14 h10 M42,-38 h9 a7,7 0 0 1 0,14 h-10" fill="none" stroke="${d}" stroke-width="6" stroke-linecap="round"/><path d="M-42,-52 Q0,-37 42,-52 V-16 Q42,3 22,3 H-22 Q-42,3 -42,-16 Z" fill="${c}" ${ink(3, 0.9)}/><path d="M-39,-14 Q-34,1 -20,1 H20 Q34,1 39,-14 Q0,-4 -39,-14 Z" fill="${d}" opacity=".7"/>${shine('M-30,-34 V-20')}`,
      lid: `<path d="M-45,2 Q-43,-25 0,-27 Q43,-25 45,2 Q0,18 -45,2 Z" fill="${c}" ${ink(3, 0.9)}/><path d="M-45,2 Q0,18 45,2 Q46,7 42,9 Q0,23 -42,9 Q-46,7 -45,2 Z" fill="${d}" ${ink(2.5, 0.8)}/><circle cy="-32" r="9" fill="#fff4dc" ${ink(3, 0.9)}/>${shine('M-28,-9 Q-22,-17 -10,-19')}`,
    };
  },
  egg(c, d) {
    const zig = y => [-38, -25, -13, 0, 13, 25, 38].map((x, i) => `${x},${y + (i % 2 ? -7 : 5)}`);
    return {
      rim: 44,
      back: `<path d="M-38,-44 Q0,-62 38,-44 Q0,-26 -38,-44 Z" fill="#fff3d6" ${ink(3, 0.9)}/>`,
      front: `<path d="M${zig(-44).join(' L')} Q42,-2 0,2 Q-42,-2 -38,-39 Z" fill="${c}" ${ink(3, 0.9)}/><path d="M-37,-26 Q0,-13 37,-26 L34,-14 Q0,-2 -34,-14 Z" fill="${d}" opacity=".75"/><g fill="#fff" opacity=".9"><circle cx="-20" cy="-17" r="3.6"/><circle cx="0" cy="-13" r="3.6"/><circle cx="20" cy="-17" r="3.6"/></g>`,
      lid: `<path d="M${zig(0).join(' L')} Q38,-52 0,-54 Q-38,-52 -38,5 Z" fill="${c}" ${ink(3, 0.9)}/><g fill="#fff" opacity=".9"><circle cx="-15" cy="-22" r="6"/><circle cx="14" cy="-30" r="6"/><circle cx="3" cy="-11" r="4.6"/><circle cx="26" cy="-11" r="4"/></g>${shine('M-24,-30 Q-20,-40 -11,-44')}`,
    };
  },
  present(c, d) {
    const bow = c === '#f7f2ea' ? '#f0605a' : '#fff6e0';
    return {
      rim: 52,
      back: `<path d="M-42,-52 L-33,-61 H33 L42,-52 Z" fill="#6d4a5c" ${ink(3, 0.9)}/>`,
      front: `<rect x="-42" y="-52" width="84" height="54" rx="4" fill="${c}" ${ink(3, 0.9)}/><path d="M-40,-52 H40 V-43 H-40 Z" fill="${d}" opacity=".6"/><rect x="-9" y="-51" width="18" height="52" fill="${bow}" ${ink(2, 0.5)}/><g fill="#fff" opacity=".55"><circle cx="-26" cy="-29" r="4"/><circle cx="26" cy="-29" r="4"/><circle cx="-20" cy="-11" r="4"/><circle cx="21" cy="-11" r="4"/></g>`,
      lid: `<rect x="-48" y="-13" width="96" height="20" rx="5" fill="${c}" ${ink(3, 0.9)}/><path d="M-45,1 H45" stroke="${d}" stroke-width="5" opacity=".7"/><rect x="-10" y="-13" width="20" height="20" fill="${bow}" ${ink(2, 0.5)}/><path d="M0,-13 C-34,-14 -34,-44 0,-14 C34,-44 34,-14 0,-13 Z" fill="${bow}" ${ink(3, 0.9)}/><circle cy="-15" r="6.5" fill="${bow}" ${ink(2.6, 0.9)}/>`,
    };
  },
  dome(c, d) {
    return {
      rim: 12, polished: true,
      back: `<ellipse cy="-5" rx="50" ry="11" fill="${d}" ${ink(3, 0.9)}/><ellipse cy="-9" rx="50" ry="11" fill="${c}" ${ink(3, 0.9)}/><ellipse cy="-10" rx="39" ry="7.5" fill="#fffaf0"/>`,
      front: '',
      lid: `<path d="M-41,2 Q-42,-54 0,-56 Q42,-54 41,2 Q0,14 -41,2 Z" fill="#dfe5ee" ${ink(3, 0.9)}/><path d="M12,-54 Q42,-46 41,2 Q26,8 10,8 Q34,-14 12,-54 Z" fill="#b4bfd0" opacity=".8"/><path d="M-41,2 Q0,14 41,2" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/><circle cy="-62" r="8.5" fill="${c}" ${ink(3, 0.9)}/>${shine('M-28,-14 Q-28,-36 -13,-43')}`,
    };
  },
};
export function hideout(kind, [color, dark]) {
  const { rim, back, front, lid, polished } = KIND[kind](color, dark), cut = body => body && painted(body, { wobble: false, grain: !polished });
  return {
    rim,
    back: { vb: [-60, -108, 120, 120], body: cut(back) },
    front: front && { vb: [-60, -66, 120, 76], body: cut(front) },
    lid: { vb: [-56, -76, 112, 104], body: cut(lid) },
  };
}

/* ---------------- food ---------------- */

const seeds = list => list.map(([x, y]) => `<path d="M${x},${y} q3,4 0,6 q-3,-2 0,-6" fill="#ffe9a0"/>`).join('');
const FOOD = [
  // strawberry, watermelon, cupcake, sandwich, donut, banana, cheese, grapes
  `<path d="M0,26 Q-28,4 -20,-12 Q-10,-22 0,-15 Q10,-22 20,-12 Q28,4 0,26 Z" fill="#f04a50" ${ink(3, 0.9)}/>${seeds([[-10, -5], [2, -7], [11, -2], [-4, 5], [6, 8]])}<path d="M0,-13 L-15,-19 L-6,-23 L0,-30 L6,-23 L15,-19 Z" fill="#5fb053" ${ink(2.5, 0.8)}/>`,
  `<path d="M-29,-10 A29,30 0 0 0 29,-10 Z" fill="#4aa64d" ${ink(3, 0.9)}/><path d="M-24,-9 A24,24 0 0 0 24,-9 Z" fill="#eafad0"/><path d="M-21,-9 A21,20 0 0 0 21,-9 Z" fill="#ff6169"/><g fill="#4b3040"><ellipse cx="-9" cy="-2" rx="2.2" ry="3.4"/><ellipse cx="2" cy="3" rx="2.2" ry="3.4"/><ellipse cx="11" cy="-3" rx="2.2" ry="3.4"/></g>`,
  `<path d="M-18,2 L-13,26 H13 L18,2 Z" fill="#7cc4f2" ${ink(3, 0.9)}/><path d="M-8,4 L-6,25 M0,4 V25 M8,4 L6,25" stroke="#4f97cc" stroke-width="3"/><path d="M-23,4 Q-28,-8 -14,-11 Q-12,-24 0,-24 Q12,-24 14,-11 Q28,-8 23,4 Q0,12 -23,4 Z" fill="#ffb1d0" ${ink(3, 0.9)}/><circle cy="-25" r="6" fill="#f04a50" ${ink(2.4, 0.9)}/><g stroke-width="3" stroke-linecap="round"><path d="M-10,-6 l3,3" stroke="#fff"/><path d="M4,-12 l3,-2" stroke="#ffe36a"/><path d="M10,-2 l3,1" stroke="#8fd3f5"/></g>`,
  `<path d="M-27,14 L0,-22 L27,14 Z" fill="#f3cf95" ${ink(3, 0.9)}/><path d="M-27,14 H27 V20 H-27 Z" fill="#6cbf55" ${ink(2.5, 0.9)}/><path d="M-25,20 H25 V24 H-25 Z" fill="#ff7a6a"/><path d="M-27,24 H27 V30 H-27 Z" fill="#f3cf95" ${ink(2.5, 0.9)}/><path d="M-13,7 L0,-11 L13,7 Z" fill="#fff0d0" opacity=".8"/>`,
  `<circle r="25" fill="#d99a58" ${ink(3, 0.9)}/><path d="M0,-22 A22,22 0 1 1 -1,-22 Z M0,-8 A8,8 0 1 0 1,-8 Z" fill="#ff8fc0" fill-rule="evenodd"/><circle r="8" fill="#a9713c" ${ink(2.5, 0.8)}/><g stroke-width="3.4" stroke-linecap="round"><path d="M-14,-8 l4,-3" stroke="#fff"/><path d="M8,-15 l4,2" stroke="#ffe36a"/><path d="M14,5 l-1,5" stroke="#8fd3f5"/><path d="M-8,14 l5,1" stroke="#ffe36a"/><path d="M-17,5 l1,4" stroke="#8fd3f5"/></g>`,
  `<path d="M-24,-14 Q-16,18 20,14 L25,6 Q-4,8 -14,-20 Z" fill="#ffd93c" ${ink(3, 0.9)}/><path d="M-24,-14 L-20,-23 L-14,-20 Z M20,14 L28,13 L25,6 Z" fill="#8a5733"/><path d="M-19,-10 Q-10,10 18,10" stroke="#e8b01e" stroke-width="3" fill="none"/>`,
  `<path d="M-27,8 L18,-20 Q28,-8 27,8 Z" fill="#ffe07a" ${ink(3, 0.9)}/><path d="M-27,8 H27 V24 H-27 Z" fill="#ffc93a" ${ink(3, 0.9)}/><g fill="#e8a51e"><circle cx="-12" cy="16" r="4.6"/><circle cx="8" cy="14" r="3.4"/><circle cx="18" cy="19" r="2.8"/><circle cx="8" cy="-3" r="3.6"/></g>`,
  `<path d="M0,-18 q2,-9 9,-11" stroke="#8a5733" stroke-width="4" fill="none" stroke-linecap="round"/>${[[-12, -10], [2, -12], [14, -8], [-8, 3], [7, 3], [0, 15]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.5" fill="#9a68e4" ${ink(2.5, 0.8)}/><circle cx="${x - 3}" cy="${y - 3}" r="2.4" fill="#e8d6ff"/>`).join('')}`,
];
export const foodArt = () => FOOD.map(body => ({ vb: [-33, -33, 66, 66], body }));
export const FOOD_COLORS = ['#f04a50', '#ff6169', '#ffb1d0', '#f3cf95', '#ff8fc0', '#ffd93c', '#ffe07a', '#9a68e4'];

export const pieArt = () => ({ vb: [-40, -40, 80, 80], body: `<circle r="35" fill="#d99a58" ${ink(3, 0.9)}/><circle r="29" fill="#fffaf0"/><path d="M-16,4 q8,-20 18,-6 q14,-4 10,10 q-6,14 -18,8 q-14,0 -10,-12" fill="#ffeef6" stroke="#f2c9dc" stroke-width="3"/><circle r="7" cx="3" cy="-3" fill="#f04a50" ${ink(2.4, 0.9)}/>` });

// Three tiers, standing on (0, 0), 200 wide and 210 high.
export function cakeArt() {
  const tier = (y, w, h, col, dark, cream) => {
    const n = Math.round(w / 21), step = w * 2 / n;
    let drip = `M${-w},${y - h}`;
    for (let i = 0; i < n; i++) drip += ` q0,${f1(12 + (i * 7) % 9)} ${f1(step / 2)},${f1(12 + (i * 7) % 9)} t${f1(step / 2)},${f1(-12 - (i * 7) % 9)}`;
    let dots = '';
    for (let i = 0; i < n; i++) dots += `<circle cx="${f1(-w + step * (i + 0.5))}" cy="${y - 4}" r="${f1(step * 0.36)}" fill="${cream}" ${ink(2, 0.4)}/>`;
    return `<path d="M${-w},${y - h} V${y - 4} Q0,${y + 12} ${w},${y - 4} V${y - h} Z" fill="${col}" ${ink(3.5, 0.9)}/><path d="M${w * 0.45},${y + 3} Q${w},${y} ${w},${y - 6} V${y - h} H${w * 0.6} Z" fill="${dark}" opacity=".5"/>${dots}<ellipse cy="${y - h}" rx="${w}" ry="${f1(w * 0.15)}" fill="${cream}" ${ink(3, 0.8)}/><path d="${drip}" fill="${cream}"/>`;
  };
  const candle = (x, y, c) => `<rect x="${x - 4}" y="${y - 28}" width="8" height="28" rx="3" fill="${c}" ${ink(2.2, 0.8)}/><path d="M${x - 4},${y - 10} l8,-6 M${x - 4},${y - 19} l8,-6" stroke="#fff" stroke-width="2.6"/><path d="M${x},${y - 46} q9,11 0,17 q-9,-6 0,-17" fill="#ffb52e"/><path d="M${x},${y - 39} q4,6 0,9 q-4,-3 0,-9" fill="#fff3a0"/>`;
  const berries = [-26, 0, 26].map(x => `<circle cx="${x}" cy="${-154 + Math.abs(x) * 0.06}" r="9" fill="#f04a50" ${ink(2.4, 0.9)}/>`).join('');
  return { vb: [-112, -222, 224, 240], body: painted(`<ellipse cy="2" rx="108" ry="13" fill="#fffaf0" ${ink(3, 0.8)}/>${tier(0, 96, 56, '#ff9cc4', '#e0689c', '#fffaf0')}${tier(-60, 68, 50, '#8fd3f5', '#5fa9d8', '#fffaf0')}${tier(-113, 42, 38, '#ffe07a', '#e8b23c', '#fffaf0')}${candle(-18, -160, '#f0605a')}${candle(0, -163, '#4cb860')}${candle(18, -160, '#9a68e4')}${berries}`, { wobble: false }) };
}
