// Everything in Puzzle Fit's worlds that is painted in code: hills, snow, sea,
// reef, cloud banks and the moon as long strips that join up with themselves,
// plus the toy box, the blocks and small things by the road. Drawings follow
// engine/storybook.js: { vb, body }.

import { barnShape, leafyTree, palm } from '../../engine/scenery.js';
import { PALETTE as C, f1, flowerHead, ink, painted, rng } from '../../engine/storybook.js';
import { TOKENS } from './cast.js';

export const STRIP = 1300;         // length of a strip, in units of a 390-wide screen
export const MOODS = ['day', 'sunset', 'night'];

// Sky colors from the horizon up, on the ground, among the clouds, in space.
export const SKY = {
  day: [['#fdf6dc', '#bfe6fa', '#7cc6f2'], ['#d8f1fd', '#8fd0f6', '#4f9fe6'], ['#6f5fc0', '#34307f', '#17153f']],
  sunset: [['#ffe9b4', '#ffc3a0', '#d794c4'], ['#ffdcae', '#f7a8a8', '#9a7fd0'], ['#a75fae', '#4b3385', '#1a1442']],
  night: [['#a9a4dc', '#5a64b0', '#2f3a80'], ['#7f86cc', '#46509e', '#262c6c'], ['#5a4fae', '#2a2668', '#120f34']],
};
const LIGHT = {
  day: { far: ['#c3e3cf', '#a9d8b0'], mid: ['#9bd383', '#86c86f'], ground: ['#92cf74', '#6fb65b'], leaf: C.leaf },
  sunset: { far: ['#e3cfae', '#d5c698'], mid: ['#c3c578', '#aebb66'], ground: ['#b6c268', '#93aa55'], leaf: ['#c3a94e', '#d9bb5f', '#a99344', '#e6cf7a'] },
  night: { far: ['#6f86b8', '#5f7aa8'], mid: ['#4e7a94', '#456f86'], ground: ['#47758a', '#38606f'], leaf: ['#3f6f73', '#4b7f80', '#356066', '#5a9290'] },
};
export const groundOf = (scene, mood) => (scene === 'snow'
  ? { day: ['#ffffff', '#d5e7f6'], sunset: ['#fff1ea', '#efcfd4'], night: ['#b9c8ec', '#8ea2d2'] }[mood]
  : scene === 'under' ? { day: ['#f7e3ae', '#dcbf80'], sunset: ['#f6d3a4', '#d5a878'], night: ['#8f9ac6', '#6a76a8'] }[mood]
    : LIGHT[mood].ground);

// A band of hills that begins and ends at the same height.
function ridge(y, waves, fill, line = 0.35) {
  const at = x => y - waves.reduce((sum, [a, n, p]) => sum + a * Math.sin(x / STRIP * 2 * Math.PI * n + p), 0);
  let d = `M-4,20 L-4,${f1(at(-4))}`;
  for (let x = 22; x <= STRIP + 4; x += 26) d += ` L${x},${f1(at(x))}`;
  return { at, svg: `<path d="${d} L${STRIP + 4},${f1(at(STRIP + 4))} L${STRIP + 4},20 Z" fill="${fill}" ${ink(2.5, line)}/>` };
}
const strip = (h, body) => ({ vb: [0, -h, STRIP, h + 20], body: painted(body, { wobble: false }) });

const house = (x, y, s, wall, roof) => `<g transform="translate(${f1(x)},${f1(y)}) scale(${s})"><rect x="-24" y="-32" width="48" height="34" rx="3" fill="${wall}" ${ink(3)}/><path d="M-32,-30 L0,-58 L32,-30 Z" fill="${roof}" ${ink(3)}/><rect x="-7" y="-18" width="14" height="20" rx="3" fill="#9a6440"/><rect x="11" y="-22" width="9" height="9" rx="2" fill="#fff3b0"/></g>`;
const windmill = (x, y, s) => `<g transform="translate(${f1(x)},${f1(y)}) scale(${s})"><path d="M-17,2 L-10,-70 H10 L17,2 Z" fill="#fff4e0" ${ink(3)}/><path d="M-13,-68 Q0,-90 13,-68 Z" fill="${C.roof}" ${ink(3)}/><rect x="-6" y="-20" width="12" height="22" rx="4" fill="#9a6440"/>${[20, 110, 200, 290].map(a => `<path transform="translate(0,-68) rotate(${a})" d="M0,0 L-5,-14 V-52 H9 V-14 Z" fill="#fffaf0" ${ink(2.5)}/>`).join('')}<circle cy="-68" r="5" fill="#9a6440"/></g>`;
const pine = (x, y, s, snow = true) => `<g transform="translate(${f1(x)},${f1(y)}) scale(${s})"><rect x="-6" y="-14" width="12" height="18" fill="#8a5733"/>${[[0, 40], [-26, 33], [-50, 25]].map(([dy, r]) => `<path d="M0,${dy - 52} L${r},${dy - 10} Q0,${dy - 2} ${-r},${dy - 10} Z" fill="#5f9f78" ${ink(2.5, 0.5)}/>${snow ? `<path d="M0,${dy - 52} L${r * 0.55},${dy - 29} Q${r * 0.2},${dy - 22} 0,${dy - 29} T${-r * 0.55},${dy - 29} Z" fill="#fff"/>` : ''}`).join('')}</g>`;

function landFar(mood) {
  const c = LIGHT[mood].far, r = rng(5);
  const a = ridge(-78, [[24, 2, 0.4], [13, 5, 2]], c[0], 0.2), b = ridge(-44, [[17, 3, 2.4], [8, 7, 1]], c[1], 0.25);
  let out = a.svg;
  out += windmill(300, a.at(300) + 4, 0.8) + house(420, a.at(420) + 3, 0.6, '#fff0d8', '#e5806a') + house(890, a.at(890) + 3, 0.7, '#fbe3c4', '#8fb6e0') + house(960, a.at(960) + 4, 0.55, '#fff0d8', '#d9705a');
  out += b.svg;
  for (const x of [60, 150, 520, 590, 700, 1080, 1190, 1240]) out += leafyTree(x, b.at(x) + 3, 0.26 + r() * 0.12, r, LIGHT[mood].leaf);
  return strip(170, out);
}
function landMid(mood) {
  const L = LIGHT[mood], r = rng(23), a = ridge(-20, [[9, 3, 1], [5, 8, 0]], L.mid[0], 0.3);
  let out = '';
  out += leafyTree(90, a.at(90) + 5, 0.72, r, L.leaf) + leafyTree(1160, a.at(1160) + 5, 0.86, r, L.leaf) + leafyTree(620, a.at(620) + 5, 0.62, r, L.leaf);
  out += `<g transform="translate(330,${f1(a.at(400) - 108)}) scale(.46)">${barnShape()}</g>`;
  out += a.svg;
  const rail = (x0, x1) => {
    let f = '';
    for (const y of [-19, -9]) f += `<path d="M${x0},${f1(a.at(x0) + y + 6)} L${x1},${f1(a.at(x1) + y + 6)}" stroke="#f7ead4" stroke-width="5" stroke-linecap="round"/>`;
    for (let x = x0; x <= x1; x += 24) f += `<path d="M${x - 4},${f1(a.at(x) + 10)} v-32 l4,-6 l4,6 v32 Z" fill="#fff7ea" ${ink(2, 0.45)}/>`;
    return f;
  };
  out += rail(170, 314) + rail(700, 868);
  for (const x of [520, 548, 576]) out += `<ellipse cx="${x}" cy="${f1(a.at(x) - (x === 548 ? 22 : 5))}" rx="17" ry="13" fill="#f2c14f" ${ink(2.2, 0.5)}/><path d="M${x - 8},${f1(a.at(x) - (x === 548 ? 22 : 5))} a8,6 0 1 1 8,6" fill="none" stroke="#c98f2a" stroke-width="2"/>`;
  for (let i = 0; i < 9; i++) {
    const x = 905 + i * 20, y = a.at(x) - 26 - r() * 12;
    out += `<path d="M${x},${f1(a.at(x) + 6)} V${f1(y)}" stroke="#5f9d4f" stroke-width="3.5"/>` + flowerHead(x, f1(y), 8, '#ffc83d');
  }
  return strip(200, out);
}

function snowFar(mood) {
  const c = { day: ['#d9e8f6', '#c4dbf0'], sunset: ['#f3d9de', '#e8c5d2'], night: ['#7d90c6', '#6d80b8'] }[mood];
  const b = ridge(-30, [[12, 3, 2], [7, 6, 0]], c[0], 0.2);
  let out = '';
  for (const [x, s] of [[150, 1], [330, 0.7], [560, 1.15], [800, 0.8], [980, 1.05], [1140, 0.7]]) out += `<path d="M${x - 130 * s},10 L${x},${f1(-150 * s)} L${x + 130 * s},10 Z" fill="${c[1]}" ${ink(2.5, 0.25)}/><path d="M${x - 40 * s},${f1(-104 * s)} L${x},${f1(-150 * s)} L${x + 40 * s},${f1(-104 * s)} L${x + 18 * s},${f1(-90 * s)} L${x},${f1(-106 * s)} L${x - 18 * s},${f1(-88 * s)} Z" fill="#fff"/>`;
  return strip(190, out + b.svg);
}
function snowMid(mood) {
  const c = { day: '#eef6fd', sunset: '#fbe6e6', night: '#a3b4e0' }[mood], a = ridge(-18, [[8, 3, 1], [5, 7, 2]], c, 0.25), r = rng(9);
  let out = '';
  for (const [x, s] of [[70, 1.3], [150, 0.95], [230, 1.5], [560, 1.1], [640, 1.5], [720, 1], [1010, 1.4], [1090, 1.05], [1210, 1.55]]) out += pine(x, a.at(x) + 6, s * (0.95 + r() * 0.1));
  out += `<g transform="translate(400,${f1(a.at(400) + 6)}) scale(1.05)"><rect x="-46" y="-50" width="92" height="52" fill="#b9794c" ${ink(3)}/><path d="M-46,-36 H46 M-46,-20 H46 M-46,-6 H46" stroke="#8a5733" stroke-width="3" opacity=".7"/><path d="M-60,-46 L0,-92 L60,-46 Z" fill="#fff" ${ink(3, 0.5)}/><rect x="22" y="-96" width="15" height="30" fill="#a5644a" ${ink(2.5)}/><rect x="-14" y="-34" width="22" height="36" rx="4" fill="#d9705a" ${ink(2.5)}/><rect x="18" y="-34" width="18" height="18" rx="3" fill="#ffe27a" ${ink(2.5)}/></g>`;
  out += a.svg;
  out += `<g transform="translate(880,${f1(a.at(880) + 5)})"><path d="M-48,0 A48,44 0 0 1 48,0 Z" fill="#fff" ${ink(2.5, 0.4)}/><path d="M-40,-22 H40 M-46,-8 H46 M-20,-40 V-22 M14,-40 V-22 M-30,-22 V-8 M0,-22 V-8 M30,-22 V-8" stroke="#bcd3ea" stroke-width="3"/><path d="M-18,0 A18,22 0 0 1 18,0 Z" fill="#5d78ad" ${ink(2.5, 0.4)}/></g>`;
  return strip(190, out);
}

function seaFar(mood) {
  const sand = { day: '#f6e2b0', sunset: '#f6cfa0', night: '#8d92bc' }[mood], leaf = LIGHT[mood].leaf, r = rng(4);
  const isle = (x, s, trees) => `<ellipse cx="${x}" cy="4" rx="${f1(110 * s)}" ry="${f1(34 * s)}" fill="${sand}" ${ink(2.5, 0.35)}/>` + trees.map(([dx, t, lean]) => palm(x + dx * s, -22 * s, t * s, lean, 0.62 * s)).join('');
  let out = isle(200, 1, [[-34, 92, -7], [20, 116, 8]]) + isle(700, 0.7, [[0, 104, 6]]) + isle(1080, 1.15, [[-50, 84, -8], [58, 100, 9]]);
  out += leafyTree(1086, -26, 0.4, r, leaf);
  out += `<g transform="translate(470,2)"><path d="M-46,4 Q0,-26 46,4 Z" fill="#a9a1ba" ${ink(2.5, 0.4)}/><path d="M-15,-12 L-10,-104 H10 L15,-12 Z" fill="#fff" ${ink(3)}/><path d="M-13,-40 L-12,-62 H12 L13,-40 Z M-14.5,-14 L-14,-22 H14 L14.5,-14 Z M-11,-84 L-10,-100 H10 L11,-84 Z" fill="#e5645a"/><rect x="-13" y="-120" width="26" height="17" fill="#ffe88a" ${ink(2.5)}/><path d="M-17,-119 L0,-136 L17,-119 Z" fill="#e5645a" ${ink(2.5)}/></g>`;
  return strip(200, out);
}

function reefFar(mood) {
  const c = { day: ['#4fb2cf', '#3f9fc2'], sunset: ['#8a86c4', '#7875b8'], night: ['#34508f', '#2c4580'] }[mood];
  const a = ridge(-70, [[34, 2, 0], [16, 5, 1]], c[0], 0), b = ridge(-30, [[20, 3, 2], [10, 7, 0]], c[1], 0);
  let out = a.svg;
  for (const x of [120, 180, 500, 760, 820, 1150]) out += `<path d="M${x},${f1(a.at(x) + 10)} q-16,-34 0,-66 t4,-62" stroke="${c[1]}" stroke-width="11" fill="none" stroke-linecap="round"/>`;
  return strip(260, out + b.svg);
}
function reefMid(mood) {
  const c = groundOf('under', mood), a = ridge(-14, [[8, 3, 1], [5, 7, 2]], c[0], 0.3), r = rng(31);
  const weed = (x, s, col) => `<path d="M${x},6 q${f1(-13 * s)},${f1(-22 * s)} 0,${f1(-44 * s)} t${f1(3 * s)},${f1(-40 * s)}" stroke="${C.ink}" stroke-opacity=".5" stroke-width="${f1(13 * s)}" fill="none" stroke-linecap="round"/><path d="M${x},6 q${f1(-13 * s)},${f1(-22 * s)} 0,${f1(-44 * s)} t${f1(3 * s)},${f1(-40 * s)}" stroke="${col}" stroke-width="${f1(9 * s)}" fill="none" stroke-linecap="round"/>`;
  const coral = (x, s, col) => { const d = `M${x},6 v${f1(-54 * s)} M${x},${f1(-14 * s)} q${f1(-26 * s)},${f1(-5 * s)} ${f1(-26 * s)},${f1(-34 * s)} M${x},${f1(-24 * s)} q${f1(26 * s)},${f1(-5 * s)} ${f1(24 * s)},${f1(-34 * s)}`; return `<path d="${d}" stroke="${C.ink}" stroke-opacity=".5" stroke-width="${f1(16 * s)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${col}" stroke-width="${f1(11.5 * s)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; };
  let out = weed(60, 1.1, '#4fae78') + weed(92, 0.8, '#6cc489') + coral(180, 1.1, '#ff8fa0') + coral(600, 1.3, '#ffb36a') + weed(690, 1.2, '#4fae78') + weed(724, 0.9, '#6cc489') + coral(1010, 1, '#c79bf2') + weed(1100, 1.1, '#4fae78') + coral(1220, 1.2, '#ff8fa0');
  // A sand castle for whoever lives here.
  out += `<g transform="translate(400,4)"><path d="M-70,0 V-52 h12 v-10 h12 v10 h12 v-10 h10 V-96 h10 v-10 h10 v10 h10 v-10 h10 v10 V-62 h10 v10 h12 v-10 h12 v10 h12 V0 Z" fill="#f0d49a" ${ink(3, 0.6)}/><path d="M-14,0 v-20 a14,16 0 0 1 28,0 v20 Z" fill="#7c6a9a" ${ink(2.5, 0.5)}/><circle cx="-40" cy="-30" r="8" fill="#7c6a9a"/><circle cx="42" cy="-30" r="8" fill="#7c6a9a"/><path d="M4,-106 v-24 l22,8 l-22,8" fill="#ff7eb6" ${ink(2.5, 0.6)}/></g>`;
  out += a.svg;
  for (const [x, col] of [[250, '#ffa25e'], [860, '#ff7eb6'], [1160, '#ffd45e']]) out += `<path transform="translate(${x},${f1(a.at(x) + 8)}) scale(1.3)" d="M0,-13 L4,-4 L13,-3 L6,3 L8,12 L0,7 L-8,12 L-6,3 L-13,-3 L-4,-4 Z" fill="${col}" ${ink(1.8, 0.5)}/>`;
  for (let i = 0; i < 24; i++) out += `<circle cx="${f1(r() * STRIP)}" cy="${f1(2 + r() * 12)}" r="${f1(1.5 + r() * 2)}" fill="#c9a566" opacity=".6"/>`;
  return strip(170, out);
}

function cloudBank(mood) {
  const c = { day: ['#ffffff', '#dff0fb'], sunset: ['#fff0e6', '#f9d3d0'], night: ['#c3c8ef', '#9aa2da'] }[mood], r = rng(12);
  const row = (y, R, fill, step, line) => { let o = ''; for (let x = 0; x < STRIP; x += step) { const rad = R * (0.75 + r() * 0.45), cy = y - r() * 10; for (const q of [x, x + STRIP]) o += `<circle cx="${q}" cy="${f1(cy)}" r="${f1(rad)}" fill="${fill}" ${line ? ink(2.5, line) : ''}/>`; } return o; };
  let out = row(-34, 44, c[1], 65, 0.18);
  // A castle in the clouds.
  out += `<g transform="translate(420,-52) scale(1.05)"><rect x="-52" y="-66" width="104" height="70" fill="#fde7f2" ${ink(3, 0.6)}/>${[-52, 0, 52].map((x, i) => `<rect x="${x - 15}" y="${i === 1 ? -104 : -88}" width="30" height="${i === 1 ? 108 : 92}" fill="#fff4fa" ${ink(3, 0.6)}/><path d="M${x - 21},${i === 1 ? -102 : -86} L${x},${i === 1 ? -142 : -122} L${x + 21},${i === 1 ? -102 : -86} Z" fill="${i === 1 ? '#a875ec' : '#ff8fc0'}" ${ink(3, 0.6)}/><circle cx="${x}" cy="${i === 1 ? -78 : -64}" r="6" fill="#8fc9ee" ${ink(2, 0.5)}/>`).join('')}<path d="M-13,4 v-22 a13,15 0 0 1 26,0 v22 Z" fill="#b98aef" ${ink(2.5, 0.6)}/></g>`;
  out += row(-8, 40, c[0], 60, 0.2) + `<rect x="-4" y="-6" width="${STRIP + 8}" height="40" fill="${c[0]}"/>`;
  return strip(220, out);
}
function moon(mood) {
  const c = mood === 'sunset' ? ['#f0c4a4', '#d9a180'] : ['#d9d4ec', '#b7aed6'], a = ridge(-46, [[16, 2, 1], [8, 5, 2]], c[1], 0.3), b = ridge(-20, [[10, 3, 0], [5, 8, 1]], c[0], 0.4), r = rng(8);
  let out = a.svg;
  out += `<g transform="translate(330,${f1(a.at(330) + 6)})"><path d="M-46,0 A46,46 0 0 1 46,0 Z" fill="#a5e8df" fill-opacity=".85" ${ink(3, 0.6)}/><path d="M-30,-8 Q-28,-30 -8,-38" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="-54" y="-4" width="108" height="12" rx="6" fill="#8f86b8" ${ink(2.5, 0.6)}/></g>`;
  out += `<g transform="translate(860,${f1(a.at(860) + 6)})"><path d="M0,4 V-74" stroke="#8f86b8" stroke-width="5" stroke-linecap="round"/><path d="M3,-74 Q24,-84 48,-72 V-42 Q24,-54 3,-44 Z" fill="#ff7eb6" ${ink(2.5, 0.6)}/><path d="M25,-70 l3.5,7 7,1 -5,5 1,8 -6.5,-4 -6.5,4 1,-8 -5,-5 7,-1 Z" fill="#fff3a0"/></g>`;
  out += b.svg;
  for (let i = 0; i < 16; i++) { const x = 30 + r() * (STRIP - 60), s = 8 + r() * 16; out += `<ellipse cx="${f1(x)}" cy="${f1(b.at(x) + 10 + r() * 12)}" rx="${f1(s)}" ry="${f1(s * 0.34)}" fill="${c[1]}" ${ink(2, 0.3)}/>`; }
  return strip(150, out);
}

// Which strips a world needs. `bed` waits below the sky for toys that fly.
export function strips(scene, mood) {
  if (scene === 'snow') return { far: snowFar(mood), mid: snowMid(mood) };
  if (scene === 'sea') return { far: seaFar(mood) };
  if (scene === 'under') return { far: reefFar(mood), mid: reefMid(mood) };
  const land = { far: landFar(mood), mid: landMid(mood) };
  return scene === 'sky' ? { ...land, bed: cloudBank(mood) } : scene === 'space' ? { ...land, bed: moon(mood) } : land;
}

/* ---------------- small things ---------------- */

export function cloudArt(mood) {
  const c = { day: ['#ffffff', '#d5eaf8'], sunset: ['#fff4ea', '#f6cfcf'], night: ['#c9cdf2', '#9ba4dc'] }[mood];
  const p = [[-70, 6, 34], [-34, -20, 42], [16, -30, 50], [62, -10, 40], [88, 10, 28]];
  const at = grow => p.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + grow}"/>`).join('') + `<rect x="${-96 - grow}" y="${2 - grow}" width="${206 + grow * 2}" height="${36 + grow * 2}" rx="${18 + grow}"/>`;
  return { vb: [-125, -95, 260, 150], body: `<g fill="${C.ink}" opacity=".3">${at(2.5)}</g><g fill="${c[0]}">${at(0)}</g><path d="M-82,30 Q-50,14 -26,28 Q10,8 44,28 Q74,14 98,28 Q100,38 90,38 H-78 Q-90,38 -82,30 Z" fill="${c[1]}"/>` };
}
export function decor(scene) {
  if (scene === 'snow') return [
    { vb: [-26, -80, 52, 90], body: painted(pine(0, 4, 0.62), { wobble: false }) },
    { vb: [-26, -22, 52, 32], body: `<path d="M-24,6 Q-16,-16 0,-14 Q18,-16 24,6 Z" fill="#fff" ${ink(2, 0.35)}/>` },
  ];
  const stalk = (col, r = 6) => ({ vb: [-14, -36, 28, 44], body: `<path d="M0,6 Q-3,-8 0,-20" stroke="#5f9d4f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M0,2 q-10,-2 -11,-9 q10,0 11,9" fill="#7dbd66"/>${flowerHead(0, -23, r, col)}` });
  return [
    stalk('#ffffff'), stalk('#ffd6e0'), stalk('#fff0a8'),
    { vb: [-18, -30, 36, 38], body: `<g stroke="#5f9d4f" stroke-width="3.2" fill="none" stroke-linecap="round"><path d="M-7,6 q-3,-12 -7,-17 M-2,6 q-1,-16 -2,-26 M3,6 q1,-14 5,-22 M7,6 q3,-9 8,-13"/></g>` },
    { vb: [-20, -34, 40, 44], body: `<path d="M-6,6 Q-7,-8 -5,-14 H5 Q7,-8 6,6 Z" fill="#fff4e0" ${ink(2, 0.6)}/><path d="M-17,-10 Q-15,-30 0,-30 Q15,-30 17,-10 Q0,-4 -17,-10 Z" fill="#e5645a" ${ink(2, 0.6)}/><g fill="#fff"><circle cx="-7" cy="-18" r="3"/><circle cx="4" cy="-23" r="3.4"/><circle cx="9" cy="-14" r="2.4"/></g>` },
  ];
}
export function rampArt(scene) {
  const top = scene === 'snow' ? '#eaf4fd' : '#dcab76';
  return { vb: [-170, -84, 180, 94], body: painted(`<path d="M-164,2 Q-70,-6 0,-72 V2 Z" fill="${C.wood}" ${ink(3)}/><path d="M-120,0 V-8 M-84,0 V-20 M-48,0 V-38 M-16,0 V-60" stroke="${C.woodDark}" stroke-width="7" stroke-linecap="round"/><path d="M-164,0 Q-70,-8 0,-74" fill="none" ${ink(15, 0.9)}/><path d="M-164,0 Q-70,-8 0,-74" fill="none" stroke="${top}" stroke-width="10" stroke-linecap="round"/><path d="M-110,-11 l12,7 M-76,-27 l12,8 M-46,-46 l11,9 M-20,-66 l10,9" stroke="#ff5f5f" stroke-width="6" stroke-linecap="round"/>`, { wobble: false }) };
}
export function hayArt() {
  let straw = '';
  const r = rng(3);
  for (let i = 0; i < 34; i++) straw += `<path d="M${f1(-52 + r() * 104)},${f1(-6 - r() * 62)} l${f1(-7 + r() * 14)},${f1(-5)}" stroke="${r() < 0.5 ? '#d9a137' : '#fbe08c'}" stroke-width="3" stroke-linecap="round"/>`;
  return { vb: [-66, -84, 132, 92], body: painted(`<path d="M-60,2 Q-62,-44 -30,-66 Q0,-84 32,-64 Q62,-42 60,2 Z" fill="#f2c14f" ${ink(3, 0.7)}/>${straw}`, { wobble: false }) };
}
// A wooden block with one of the shapes on it.
export function blockArt(i) {
  const t = TOKENS[i];
  return { vb: [-26, -26, 52, 52], body: painted(`<rect x="-23" y="-23" width="46" height="46" rx="8" fill="${t.color}" ${ink(3, 0.85)}/><rect x="-17" y="-17" width="34" height="34" rx="6" fill="#fff8ea" opacity=".94"/><path transform="scale(12.5)" d="${t.d}" fill="${t.color}" stroke="${C.ink}" stroke-width=".14" stroke-linejoin="round"/>`, { wobble: false }) };
}
// The toy box, open to the front.
export function boxArt(w, h, rim) {
  const r = rim * 1.7, u = rim / 14;
  let grain = '';
  for (let x = rim * 3; x < w; x += rim * 6.5) grain += `<path d="M${f1(x)},${f1(rim * 0.35)} q${f1(rim)},${f1(rim * 0.3)} ${f1(rim * 2.4)},0 M${f1(x - rim)},${f1(h - rim * 0.4)} q${f1(rim)},${f1(-rim * 0.3)} ${f1(rim * 2.4)},0" stroke="${C.woodDark}" stroke-width="${f1(2 * u)}" fill="none" stroke-linecap="round" opacity=".6"/>`;
  const bolt = (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(3.6 * u)}" fill="#ffd45e" ${ink(1.8 * u, 0.7)}/>`;
  const c = rim * 0.62;
  return {
    vb: [-4, -4, w + 8, h + 14],
    body: painted(`<rect x="1" y="7" width="${f1(w - 2)}" height="${f1(h)}" rx="${f1(r)}" fill="#7b4e2f"/><rect x="1" y="1" width="${f1(w - 2)}" height="${f1(h - 2)}" rx="${f1(r)}" fill="${C.wood}" ${ink(3 * u, 0.85)}/>
      <rect x="${f1(rim)}" y="${f1(rim)}" width="${f1(w - rim * 2)}" height="${f1(h - rim * 2)}" rx="${f1(r * 0.62)}" fill="#fff1d8" ${ink(2.5 * u, 0.6)}/>
      <path d="M${f1(rim * 1.6)},${f1(rim * 1.3)} H${f1(w - rim * 1.6)}" stroke="#d9b98c" stroke-width="${f1(rim * 0.55)}" stroke-linecap="round" opacity=".55"/>${grain}${bolt(c, c * 1.4)}${bolt(w - c, c * 1.4)}${bolt(c, h - c * 1.4)}${bolt(w - c, h - c * 1.4)}`, { wobble: false }),
  };
}
