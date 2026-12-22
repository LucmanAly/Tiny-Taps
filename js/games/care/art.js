// Everything drawn in code for Animal Care: the garden, the wash tub, the
// picnic blanket and the three homes, in the shared storybook style.

import { barnShape, hill, leafyTree, palm } from '../../engine/scenery.js';
import { PALETTE as C, f1, flowerHead, ink, painted, rng } from '../../engine/storybook.js';

/* ---------------- the garden ---------------- */

// Where the lawn starts, as a share of the screen height.
export const HORIZON = { portrait: 0.4, landscape: 0.46 };

// The whole backdrop, composed for this exact screen shape so that nothing
// is cropped or stretched on any phone or tablet.
export function garden(w, h) {
  const r = rng(11);
  const u = Math.min(w, h) / 390;
  const hy = h * (h > w ? HORIZON.portrait : HORIZON.landscape);
  let pickets = '';
  const gap = 25 * u, ph = 56 * u;
  for (let x = -gap / 2; x < w + gap; x += gap) {
    pickets += `<path d="M${f1(x)},${f1(hy + 10 * u)} V${f1(hy + 10 * u - ph)} l${f1(8 * u)},${f1(-9 * u)} l${f1(8 * u)},${f1(9 * u)} V${f1(hy + 10 * u)} Z" fill="#fff7ea" ${ink(2.2, 0.55)}/>`;
  }
  let hedge = '';
  for (let x = -20 * u; x < w + 30 * u; x += 34 * u) {
    hedge += `<circle cx="${f1(x)}" cy="${f1(hy - 24 * u - r() * 12 * u)}" r="${f1((25 + r() * 9) * u)}" fill="${C.leaf[Math.floor(r() * 3)]}" ${ink(2, 0.3)}/>`;
  }
  let border = '';
  for (let x = 4 * u; x < w; x += (13 + r() * 16) * u) {
    const y = hy + (4 + r() * 12) * u, tall = (15 + r() * 12) * u;
    border += `<path d="M${f1(x)},${f1(y)} v${f1(tall)}" stroke="#6aa958" stroke-width="${f1(2.4 * u)}"/>`
      + flowerHead(f1(x), f1(y), (4 + r() * 2.6) * u, C.flowers[Math.floor(r() * C.flowers.length)]);
  }
  let tufts = '', daisies = '', bands = '';
  const lawn = h - hy;
  for (let i = 0, n = Math.round(w * lawn / (2600 * u * u)); i < n; i++) {
    const x = r() * w, y = hy + 34 * u + r() * lawn, s = (0.5 + (y - hy) / lawn * 0.7) * u;
    tufts += `M${f1(x)},${f1(y)} q${f1(-3 * s)},${f1(-13 * s)} ${f1(-9 * s)},${f1(-19 * s)} M${f1(x)},${f1(y)} q0,${f1(-15 * s)} ${f1(s)},${f1(-23 * s)} M${f1(x)},${f1(y)} q${f1(4 * s)},${f1(-12 * s)} ${f1(10 * s)},${f1(-18 * s)} `;
  }
  for (let i = 0, n = Math.round(w * lawn / (11500 * u * u)); i < n; i++) {
    daisies += flowerHead(f1(r() * w), f1(hy + 50 * u + r() * lawn), (3.4 + r() * 2.6) * u, r() < 0.65 ? '#ffffff' : '#ffd6e0');
  }
  for (let i = 0; i < 4; i++) {
    const y = hy + lawn * (0.12 + i * 0.25);
    bands += `<path d="M0,${f1(y)} Q${f1(w / 2)},${f1(y - 26 * u)} ${f1(w)},${f1(y + 8 * u)} V${f1(y + lawn * 0.13)} Q${f1(w / 2)},${f1(y + lawn * 0.09)} 0,${f1(y + lawn * 0.14)} Z" fill="#fff" opacity="0.1"/>`;
  }
  const body = `
  <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd8f6"/><stop offset="0.7" stop-color="#d3effb"/><stop offset="1" stop-color="#fff3d6"/></linearGradient>
  <linearGradient id="lawnG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe398"/><stop offset="1" stop-color="#86c265"/></linearGradient>
  <rect x="-10" y="-10" width="${w + 20}" height="${h + 20}" fill="url(#skyG)"/>
  ${hill(w, hy - 74 * u, 30 * u, 1.2, '#b9dcc0', hy + 20)}
  ${hill(w, hy - 40 * u, 24 * u, 3.6, '#9fd08c', hy + 20)}
  ${leafyTree(w * 0.09, hy + 2 * u, 1.05 * u, r)}
  ${leafyTree(w * 0.93, hy + 4 * u, 1.2 * u, r)}
  ${hedge}
  <rect x="-10" y="${f1(hy)}" width="${w + 20}" height="${f1(lawn + 20)}" fill="url(#lawnG)"/>
  ${bands}
  <rect x="-10" y="${f1(hy - 34 * u)}" width="${w + 20}" height="${f1(9 * u)}" fill="#f2e4cf" ${ink(2, 0.45)}/>
  <rect x="-10" y="${f1(hy - 10 * u)}" width="${w + 20}" height="${f1(9 * u)}" fill="#f2e4cf" ${ink(2, 0.45)}/>
  ${pickets}
  <rect x="-10" y="${f1(hy + 9 * u)}" width="${w + 20}" height="${f1(9 * u)}" fill="#4f7a34" opacity="0.14"/>
  ${border}
  <path d="${tufts}" stroke="#6fab54" stroke-width="${f1(2.4 * u)}" stroke-linecap="round" fill="none" opacity="0.7"/>
  ${daisies}`;
  return { vb: [0, 0, w, h], body: painted(body) };
}

/* ---------------- wash time ---------------- */

// The far rim and the water: drawn behind the animal.
export function tubBack() {
  return { vb: [0, 0, 420, 92], body: painted(`
  <ellipse cx="210" cy="48" rx="196" ry="40" fill="#8a5733" ${ink(3.5)}/>
  <ellipse cx="210" cy="54" rx="182" ry="33" fill="#7cc8ea"/>
  <ellipse cx="210" cy="60" rx="170" ry="26" fill="#a5def5"/>
  <path d="M70,52 q14,-8 28,0 M322,50 q14,-8 28,0 M130,38 q12,-6 24,0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.8"/>`) };
}

// The near side, with foam along its rim: drawn in front of the animal.
export function tubFront() {
  const r = rng(5);
  let planks = '', foam = '';
  for (let i = 1; i < 9; i++) {
    const x = 14 + i * 43.5;
    planks += `<path d="M${f1(x)},${f1(56 + 30 * Math.sin(i / 9 * Math.PI))} L${f1(210 + (x - 210) * 0.84)},${f1(176 + 13 * Math.sin(i / 9 * Math.PI))}" stroke="${C.woodDeep}" stroke-width="3" opacity="0.55"/>`;
  }
  for (let i = 0; i < 40; i++) {
    const t = i / 39, x = 22 + t * 376;
    const y = 50 + 31 * Math.sin(t * Math.PI) - r() * 13;
    foam += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(9 + r() * 12)}" fill="${r() < 0.3 ? '#e6f6ff' : '#ffffff'}" stroke="#a9d8ee" stroke-width="1.6"/>`;
  }
  return { vb: [0, 0, 420, 200], body: painted(`
  <linearGradient id="tubG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.wood}"/><stop offset="0.4" stop-color="${C.woodLight}"/><stop offset="1" stop-color="${C.woodDark}"/></linearGradient>
  <ellipse cx="210" cy="188" rx="176" ry="11" fill="#3f6b2b" opacity="0.3"/>
  <path d="M13,46 Q210,122 407,46 L376,172 Q210,206 44,172 Z" fill="url(#tubG)" ${ink(3.5)}/>
  ${planks}
  <path d="M22,84 Q210,154 398,84 L394,100 Q210,170 26,100 Z" fill="#8f97a8" ${ink(2.5, 0.6)}/>
  <path d="M37,144 Q210,196 383,144 L379,158 Q210,208 41,158 Z" fill="#8f97a8" ${ink(2.5, 0.6)}/>
  <path d="M60,99 Q130,124 190,128" stroke="#fff" stroke-width="4" opacity="0.45" fill="none" stroke-linecap="round"/>
  ${foam}`) };
}

export function shower() {
  return { vb: [0, 0, 180, 190], body: painted(`
  <path d="M90,-10 V104" stroke="${C.ink}" stroke-width="20" stroke-opacity="0.75"/><path d="M90,-10 V104" stroke="#f3c65b" stroke-width="14"/>
  <path d="M86,-10 V100" stroke="#fff" stroke-width="3" opacity="0.6"/>
  <path d="M62,108 Q90,92 118,108 L152,152 Q90,172 28,152 Z" fill="#f3c65b" ${ink(3.5)}/>
  <ellipse cx="90" cy="153" rx="62" ry="15" fill="#d99f38" ${ink(3)}/>
  <g fill="#8a5a1d"><circle cx="54" cy="153" r="4"/><circle cx="72" cy="158" r="4"/><circle cx="90" cy="153" r="4"/><circle cx="108" cy="158" r="4"/><circle cx="126" cy="153" r="4"/></g>
  <path d="M64,120 Q56,132 48,142" stroke="#fff" stroke-width="5" opacity="0.6" stroke-linecap="round" fill="none"/>`) };
}

export function sponge() {
  return { vb: [0, 0, 150, 120], body: painted(`
  <path d="M22,42 Q18,16 48,18 Q76,6 102,16 Q132,14 130,44 Q138,72 122,88 Q96,100 74,94 Q44,102 26,86 Q12,68 22,42 Z" fill="#ffd257" ${ink(3.5)}/>
  <path d="M26,74 Q50,88 76,82 Q104,88 126,72 L122,88 Q96,100 74,94 Q44,102 26,86 Z" fill="#f0a93c"/>
  <g fill="#e0982f"><ellipse cx="48" cy="38" rx="8" ry="6"/><ellipse cx="82" cy="32" rx="6" ry="5"/><ellipse cx="106" cy="48" rx="9" ry="7"/><ellipse cx="66" cy="60" rx="8" ry="6"/><ellipse cx="38" cy="62" rx="5" ry="4"/><ellipse cx="94" cy="70" rx="5" ry="4"/></g>
  <g fill="#fff" stroke="#a9d8ee" stroke-width="2"><circle cx="24" cy="92" r="13"/><circle cx="46" cy="102" r="14"/><circle cx="72" cy="104" r="12"/><circle cx="96" cy="102" r="14"/><circle cx="120" cy="92" r="12"/></g>`) };
}

/* ---------------- lunch time ---------------- */

export function blanket(w, h) {
  const n = Math.max(6, Math.round(w / 44)), cw = w / n, rows = Math.max(2, Math.round(h / cw));
  let checks = '';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < n; x++) {
      if ((x + y) % 2) checks += `<rect x="${f1(x * cw)}" y="${f1(y * h / rows)}" width="${f1(cw)}" height="${f1(h / rows)}" fill="#f2796b" opacity="0.85"/>`;
    }
  }
  return { vb: [-6, -6, w + 12, h + 16], body: painted(`
  <rect x="2" y="8" width="${w - 4}" height="${h - 2}" rx="18" fill="#3f6b2b" opacity="0.25"/>
  <clipPath id="bl"><rect width="${w}" height="${h}" rx="16"/></clipPath>
  <g clip-path="url(#bl)"><rect width="${w}" height="${h}" fill="#fff4e4"/>${checks}</g>
  <rect width="${w}" height="${h}" rx="16" fill="none" ${ink(3, 0.6)}/>
  <rect x="7" y="7" width="${w - 14}" height="${h - 14}" rx="11" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="9 7" opacity="0.9"/>`) };
}

export function plate() {
  return { vb: [0, 0, 160, 160], body: painted(`
  <ellipse cx="80" cy="86" rx="72" ry="70" fill="${C.ink}" opacity="0.2"/>
  <circle cx="80" cy="80" r="70" fill="#fffdf8" ${ink(3)}/>
  <circle cx="80" cy="80" r="51" fill="#eaf5fb" stroke="#bcdcec" stroke-width="3"/>
  <circle cx="80" cy="80" r="61" fill="none" stroke="#8cc7e4" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round"/>`) };
}

/* ---------------- home time ----------------
   Four places, all 340 x 300 with the ground along the bottom. */

const VB = [0, 0, 340, 300];

function island(fill, extra = '') {
  return `<ellipse cx="170" cy="282" rx="164" ry="15" fill="#3f6b2b" opacity="0.28"/>
  <path d="M8,262 Q30,226 170,224 Q310,226 332,262 Q326,288 170,290 Q14,288 8,262 Z" fill="${fill}" ${ink(3, 0.5)}/>${extra}`;
}

export function barn() {
  let hay = '';
  const r = rng(9);
  for (let i = 0; i < 26; i++) hay += `<path d="M${f1(262 + r() * 58)},${f1(238 + r() * 30)} l${f1(-9 + r() * 18)},${f1(-9 + r() * 6)}" stroke="${r() < 0.5 ? '#d9a137' : '#fbe08c'}" stroke-width="3" stroke-linecap="round"/>`;
  return { vb: VB, body: painted(`
  ${island('#a9d880')}
  ${barnShape()}
  <path d="M250,258 Q250,226 290,226 Q330,226 330,258 Q330,272 290,272 Q250,272 250,258 Z" fill="#f2c14f" ${ink(2.5, 0.6)}/>${hay}
  <g ${ink(2.5, 0.55)} fill="#fff7ea"><rect x="8" y="232" width="62" height="8" rx="3"/><rect x="8" y="250" width="62" height="8" rx="3"/><path d="M14,264 V224 l7,-7 l7,7 V264 Z M42,264 V224 l7,-7 l7,7 V264 Z"/></g>`) };
}

export function pond() {
  const lily = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0 L30,-6 A32,13 0 1 0 28,8 Z" fill="#6fbf5b" ${ink(2.5, 0.55)}/></g>`;
  const reed = (x, y, h, lean) => `<path d="M${x},${y} q${lean},${-h / 2} ${lean * 1.6},${-h}" stroke="#5f9d4f" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="${f1(x + lean * 1.6 - 6)}" y="${y - h - 22}" width="12" height="32" rx="6" fill="#9a6238" ${ink(2, 0.6)}/>`;
  return { vb: VB, body: painted(`
  <ellipse cx="170" cy="282" rx="164" ry="15" fill="#3f6b2b" opacity="0.28"/>
  <path d="M58,190 Q52,66 118,46 Q168,14 224,44 Q292,62 284,190 Z" fill="#b8aea6" ${ink(3.5)}/>
  <path d="M74,120 Q96,104 112,122 M228,92 Q248,82 262,100 M84,166 Q104,152 122,168" stroke="#8d8179" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M96,52 Q120,28 140,44 M206,44 Q232,34 246,56" stroke="${C.leaf[0]}" stroke-width="16" stroke-linecap="round" fill="none"/>
  <path d="M136,50 Q170,36 204,50 L214,212 H126 Z" fill="#8fd6f4" ${ink(2.5, 0.45)}/>
  <path d="M146,60 L140,200 M164,54 L162,204 M182,54 L184,204 M197,60 L203,200" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.75" stroke-dasharray="34 16"/>
  <ellipse cx="170" cy="232" rx="162" ry="52" fill="#e6d2a4" ${ink(3, 0.5)}/>
  <ellipse cx="170" cy="232" rx="148" ry="43" fill="#5cb6e2" ${ink(2.5, 0.4)}/>
  <ellipse cx="170" cy="238" rx="132" ry="32" fill="#83cff0"/>
  <g fill="#fff" opacity="0.9"><circle cx="128" cy="206" r="11"/><circle cx="146" cy="212" r="13"/><circle cx="168" cy="214" r="12"/><circle cx="192" cy="212" r="13"/><circle cx="212" cy="206" r="11"/></g>
  <path d="M60,240 q12,-7 24,0 M250,232 q12,-7 24,0 M150,258 q14,-7 28,0" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" opacity="0.85"/>
  ${lily(76, 258, 0.95)}${lily(262, 256, 1.05)}
  ${flowerHead(262, 246, 8, '#ff9fc6')}
  ${reed(28, 236, 84, -5)}${reed(48, 226, 104, 3)}${reed(308, 232, 92, 6)}${reed(292, 222, 70, -3)}`) };
}

export function jungle() {
  const r = rng(3);
  let bush = '';
  for (let i = 0; i < 15; i++) bush += `<circle cx="${f1(24 + i * 21)}" cy="${f1(196 + Math.abs(i - 7) * 2.6 + r() * 14)}" r="${f1(22 + r() * 10)}" fill="${['#4f9a48', '#5fae52', '#72bf5e'][i % 3]}" ${ink(2, 0.35)}/>`;
  let blooms = '';
  for (const [x, y, col] of [[40, 220, '#ff8fb0'], [84, 236, '#ffd257'], [262, 234, '#ff9b6a'], [304, 214, '#d79bff']]) blooms += flowerHead(x, y, 9, col);
  return { vb: VB, body: painted(`
  ${island('#8fcf6e')}
  <path d="M46,236 Q28,96 122,72 Q170,40 222,72 Q312,96 294,236 Z" fill="#3f8a4a" ${ink(3, 0.45)}/>
  ${palm(90, 252, 160, -9)}${palm(248, 252, 178, 10)}
  ${bush}
  <path d="M112,250 Q106,150 170,146 Q234,150 228,250 Z" fill="#8a6a4e" ${ink(3.5)}/>
  <path d="M126,250 Q124,166 170,162 Q216,166 214,250 Z" fill="#33402f"/>
  <path d="M116,162 Q136,128 170,136 Q206,126 226,164 Q200,150 170,152 Q140,150 116,162 Z" fill="${C.leaf[1]}" ${ink(2.5, 0.5)}/>
  <path d="M136,150 q-3,26 5,40 M200,150 q5,20 -2,34" stroke="${C.leaf[2]}" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${blooms}`) };
}

export function treetop() {
  const puff = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"`;
  const puffs = [[52, 246, 34], [98, 228, 42], [152, 240, 46], [206, 230, 44], [256, 240, 40], [296, 252, 30]];
  const arcs = ['#f58b83', '#f9b769', '#f8e27c', '#a6d98b', '#8fc9ee', '#c3a5e6'];
  let straw = '';
  const r = rng(6);
  for (let i = 0; i < 30; i++) straw += `<path d="M${f1(104 + r() * 118)},${f1(166 + r() * 30)} l${f1(14 + r() * 16)},${f1(-8 + r() * 15)}" stroke="${r() < 0.5 ? '#8a5a2c' : '#e0ae62'}" stroke-width="3" stroke-linecap="round"/>`;
  return { vb: VB, body: painted(`
  ${arcs.map((c, i) => `<path d="M${22 + i * 11},232 A${148 - i * 11},${168 - i * 11} 0 0 1 ${318 - i * 11},232" fill="none" stroke="${c}" stroke-width="12" opacity="0.8"/>`).join('')}
  <path d="M58,190 Q120,178 170,196 Q230,184 292,168" stroke="${C.woodDark}" stroke-width="17" fill="none" stroke-linecap="round"/>
  <path d="M250,178 Q262,150 284,140" stroke="${C.woodDark}" stroke-width="9" fill="none" stroke-linecap="round"/>
  ${[[62, 180, 200], [82, 184, 250], [284, 142, 300], [296, 164, 20], [270, 156, 210], [48, 192, 160]].map(([x, y, a], i) => `<path transform="translate(${x},${y}) rotate(${a})" d="M0,0 Q18,-15 38,0 Q18,13 0,0 Z" fill="${C.leaf[i % 3]}" ${ink(2, 0.5)}/>`).join('')}
  <path d="M98,164 Q168,190 238,164 Q236,216 168,220 Q100,216 98,164 Z" fill="#c08a4a" ${ink(3.5)}/>${straw}
  <path d="M98,164 Q168,144 238,164 Q168,190 98,164 Z" fill="#7a4f28" ${ink(3)}/>
  <g ${ink(2.5, 0.6)}><ellipse cx="146" cy="160" rx="15" ry="19" fill="#cfeaf7"/><ellipse cx="176" cy="157" rx="15" ry="20" fill="#ffe9c9"/><ellipse cx="204" cy="161" rx="14" ry="18" fill="#f9d4df"/></g>
  <path d="M100,166 Q168,192 236,166 Q234,184 168,194 Q102,184 100,166 Z" fill="#c08a4a"/>
  ${puffs.map(q => `${puff(...q)} fill="none" ${ink(5, 0.35)}/>`).join('')}
  ${puffs.map(q => `${puff(...q)} fill="#ffffff"/>`).join('')}
  <path d="M30,262 Q100,284 170,276 Q250,284 318,262 Q300,288 170,290 Q40,288 30,262 Z" fill="#dcebf6"/>`) };
}
