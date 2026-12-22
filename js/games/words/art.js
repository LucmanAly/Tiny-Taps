// The fair, painted in code: the dragon that is also the roller coaster, its
// cars, the balloons, the fairground, the world of the ride and the bouncy
// castle it ends in.

import { hill, leafyTree, palm, pine } from '../../engine/scenery.js';
import { PALETTE as C, f1, ink, painted, rng } from '../../engine/storybook.js';

const GREEN = '#62c97a', DARK = '#3fa463', LIME = '#a4e79a', BELLY = '#fff1bd', SPIKE = '#ff9b3d', HORN = '#fff3d6';
export const CAR_COLORS = [['#ff6b6b', '#d94b52'], ['#ffb83d', '#e0942a'], ['#4fb0f5', '#2f88d0'], ['#b182f0', '#8a5cd0'], ['#ff86bd', '#dd5f99'], ['#5fcf8a', '#3ea869']];
export const BALLOONS = ['#ff5f6d', '#ffb02e', '#ffd93c', '#5ecb6b', '#45a9f5', '#a875ec', '#ff7eb6'];

const wheel = (x, r = 13) => `<circle cx="${x}" cy="${-r}" r="${r}" fill="#5a4a6b" ${ink(3)}/><circle cx="${x}" cy="${-r}" r="${r * 0.45}" fill="#ffd45e"/>`;
const spike = (x, y, s, rot) => `<path transform="translate(${x},${y}) rotate(${rot}) scale(${s})" d="M-11,2 Q-4,-12 0,-22 Q4,-12 11,2 Z" fill="${SPIKE}" ${ink(3)}/>`;

/* ---------------- the dragon, facing right, standing on y = 0 ---------------- */

// The neck turns at `NECK`, the jaw at `JAW` in the head's own space.
export const NECK = [16, -104], JAW = [30, -14], EYES = [[34, -58, 17], [64, -60, 15]];
export function dragonArt() {
  const body = painted(`
    ${spike(-44, -52, 1, -34)}${spike(-24, -76, 1.05, -44)}${spike(-10, -100, 1, -58)}
    <path d="M-58,-14 C-66,-42 -48,-58 -30,-68 C-12,-78 -12,-96 -6,-122 C8,-134 34,-134 46,-120 C62,-84 66,-44 48,-14 Z" fill="${GREEN}" ${ink(3.5)}/>
    <path d="M12,-15 C26,-46 28,-88 24,-116 C34,-124 42,-122 46,-116 C60,-82 63,-44 47,-15 Z" fill="${BELLY}" ${ink(2, 0.4)}/>
    <path d="M23,-40 Q42,-34 58,-42 M27,-64 Q44,-58 58,-66 M27,-88 Q42,-82 53,-90" fill="none" stroke="#e8c47c" stroke-width="4" stroke-linecap="round"/>
    <g fill="${DARK}" opacity=".5"><circle cx="-30" cy="-44" r="6"/><circle cx="-12" cy="-58" r="5"/><circle cx="-14" cy="-32" r="5"/><circle cx="4" cy="-82" r="5"/></g>
    <rect x="-62" y="-24" width="116" height="13" rx="6.5" fill="#8a5cd0" ${ink(3)}/>${wheel(-36)}${wheel(28)}`);
  const head = painted(`
    <path d="M-26,-66 C-40,-86 -38,-104 -30,-112 C-18,-104 -10,-92 -8,-76 Z" fill="${HORN}" ${ink(3)}/>
    <path d="M2,-76 C-4,-98 4,-114 14,-120 C22,-108 26,-94 22,-78 Z" fill="${HORN}" ${ink(3)}/>
    ${spike(-44, -32, 0.95, -74)}${spike(-40, -56, 0.9, -56)}
    <path d="M-36,-2 C-54,-34 -40,-78 2,-80 C22,-81 34,-76 46,-66 C62,-68 104,-66 112,-42 C118,-24 104,-14 84,-13 L30,-11 C16,4 -16,10 -36,-2 Z" fill="${GREEN}" ${ink(3.5)}/>
    <path d="M52,-60 C72,-62 100,-60 106,-44 C96,-50 74,-52 56,-48 Z" fill="${LIME}" opacity=".9"/>
    <g fill="#2f7d4b"><ellipse cx="98" cy="-46" rx="5" ry="4"/><ellipse cx="82" cy="-50" rx="5" ry="4"/></g>
    <circle cx="8" cy="-20" r="13" fill="#ff9fb0" opacity=".75"/>
    <g fill="${DARK}" opacity=".45"><circle cx="-20" cy="-50" r="6"/><circle cx="-8" cy="-64" r="4.5"/><circle cx="-26" cy="-26" r="5"/></g>
    <path d="M44,-13 l7,10 8,-10.5 M64,-13.5 l7,10 8,-10.5 M83,-14 l6,8.5 7,-11" fill="#fff" ${ink(2, 0.5)}/>`);
  const jaw = painted(`
    <path d="M-8,-10 C20,-14 72,-14 96,-12 C102,4 86,16 60,17 C30,20 4,18 -8,-10 Z" fill="${LIME}" ${ink(3.5)}/>
    <path d="M6,-8 C30,-12 70,-12 88,-9 C82,2 50,6 30,5 C18,4 10,0 6,-8 Z" fill="#8c3047"/><path d="M34,2 C44,-8 66,-8 72,-2 C62,5 46,6 34,2 Z" fill="#ff8f9c"/>
    <path d="M30,-10 l5,-7 6,7 M54,-11 l5,-7 6,7" fill="#fff" ${ink(1.8, 0.5)}/>`);
  const wing = painted(`<path d="M0,0 C-12,-34 -40,-62 -84,-70 C-78,-58 -80,-48 -86,-38 C-74,-38 -68,-32 -66,-20 C-54,-24 -46,-18 -42,-6 C-30,-10 -16,-6 0,0 Z" fill="#ffc45c" ${ink(3.5)}/><path d="M-4,-6 C-22,-34 -44,-54 -78,-66 M-8,-6 C-28,-24 -46,-32 -78,-39 M-10,-4 C-28,-14 -40,-18 -62,-21" fill="none" stroke="#e0843a" stroke-width="3.5" stroke-linecap="round"/>`);
  const tail = painted(`
    ${spike(18, -48, 0.85, 14)}${spike(-4, -44, 0.8, 0)}${spike(-26, -46, 0.75, -18)}
    <path d="M50,-14 C20,-12 -22,-10 -44,-34 C-54,-46 -56,-64 -50,-78 L-38,-76 C-42,-60 -34,-50 -20,-46 C2,-40 28,-52 50,-54 Z" fill="${GREEN}" ${ink(3.5)}/>
    <path d="M-44,-72 C-62,-72 -70,-86 -60,-96 C-52,-103 -45,-98 -43,-92 C-41,-98 -32,-103 -25,-95 C-17,-84 -27,-73 -44,-72 Z" fill="#ff6b8a" ${ink(3)}/>
    <rect x="4" y="-24" width="50" height="13" rx="6.5" fill="#8a5cd0" ${ink(3)}/>${wheel(28)}`);
  return { body: { vb: [-80, -142, 156, 150], body }, head: { vb: [-74, -128, 200, 150], body: head }, jaw: { vb: [-20, -26, 130, 52], body: jaw }, wing: { vb: [-96, -80, 104, 90], body: wing }, tail: { vb: [-80, -112, 144, 120], body: tail } };
}

// One car: what is behind the rider and what is in front.
export function carArt([light, deep]) {
  return {
    back: { vb: [-60, -104, 120, 100], body: painted(`<path d="M-44,-20 V-78 Q-44,-96 -26,-96 Q-12,-96 -12,-80 V-20 Z" fill="${deep}" ${ink(3.5)}/><path d="M-36,-30 V-76 Q-36,-88 -27,-88 Q-20,-88 -20,-77 V-30 Z" fill="${light}" opacity=".8"/>`) },
    front: { vb: [-64, -76, 128, 84], body: painted(`
      <path d="M-62,-26 H62" stroke="#8a5cd0" stroke-width="9" stroke-linecap="round"/>
      <path d="M-50,-60 C-54,-34 -48,-14 -34,-13 H34 C48,-14 54,-34 50,-60 C30,-50 -30,-50 -50,-60 Z" fill="${light}" ${ink(3.5)}/>
      <g fill="none" stroke="${deep}" stroke-width="3.5" opacity=".8"><path d="M-36,-34 a9,9 0 0 0 18,0 a9,9 0 0 0 18,0 a9,9 0 0 0 18,0 a9,9 0 0 0 18,0"/><path d="M-27,-24 a9,8 0 0 0 18,0 a9,8 0 0 0 18,0 a9,8 0 0 0 18,0"/></g>
      <path d="M-51,-60 C-30,-49 30,-49 51,-60" fill="none" stroke="#6b4a3a" stroke-width="12" stroke-linecap="round" opacity=".75"/><path d="M-51,-60 C-30,-49 30,-49 51,-60" fill="none" stroke="#ffd45e" stroke-width="7.5" stroke-linecap="round"/>
      ${wheel(-26)}${wheel(26)}`) },
  };
}

export const balloonArt = color => ({ vb: [-42, -54, 84, 112], body: `<path d="M-6,50 L0,41 L6,50 Z" fill="${color}" ${ink(2.5)}/><path d="M0,-50 C27,-50 38,-30 38,-8 C38,18 16,42 0,42 C-16,42 -38,18 -38,-8 C-38,-30 -27,-50 0,-50 Z" fill="${color}" ${ink(3)}/><path d="M-25,-14 C-26,-28 -18,-38 -8,-41" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".75"/><circle cx="-24" cy="1" r="4" fill="#fff" opacity=".7"/><path d="M30,2 C27,16 18,28 8,34" fill="none" stroke="#3a3357" stroke-width="6" stroke-linecap="round" opacity=".12"/>` });

/* ---------------- the fairground ---------------- */

// A striped tent, foot at (0, 0), about 150 wide.
function tent(x, y, s, a, b, flag) {
  const top = -150, eave = -84;
  let roof = '', wall = '';
  for (let i = 0; i < 6; i++) {
    const x0 = -84 + i * 28, x1 = x0 + 28, c = i % 2 ? a : b;
    roof += `<path d="M0,${top} L${x0},${eave} Q${(x0 + x1) / 2},${eave + 20} ${x1},${eave} Z" fill="${c}"/>`;
    wall += `<path d="M${x0 * 0.82},${eave} H${x1 * 0.82} L${x1 * 0.9},0 H${x0 * 0.9} Z" fill="${i % 2 ? b : a}"/>`;
  }
  return `<g transform="translate(${f1(x)},${f1(y)}) scale(${f1(s * 100) / 100})">${wall}<path d="M-69,${eave} L-76,0 H76 L69,${eave} Z" fill="none" ${ink(3, 0.6)}/><path d="M-22,0 Q-24,-46 0,-62 Q24,-46 22,0 Z" fill="#5b3a63" ${ink(3, 0.6)}/>
    ${roof}<path d="M0,${top} L-84,${eave} ${Array.from({ length: 6 }, (_, i) => `Q${-70 + i * 28},${eave + 20} ${-56 + i * 28},${eave}`).join(' ')} Z" fill="none" ${ink(3, 0.65)}/><path d="M0,${top} V-178" stroke="#8a5733" stroke-width="4"/><path d="M1,-178 Q14,-184 28,-174 Q16,-168 1,-162 Z" fill="${flag}" ${ink(2.2, 0.6)}/></g>`;
}

// A wooden coaster far away.
function skyline(w, y, s, color) {
  const at = q => y - s * (46 + 34 * Math.sin(q / w * 9 + 0.6) + 22 * Math.sin(q / w * 17));
  let d = '', posts = '';
  for (let x = -20; x <= w + 20; x += 9) d += `${d ? 'L' : 'M'}${f1(x)},${f1(at(x))} `;
  for (let x = -10; x <= w + 20; x += 20 * s) posts += `M${f1(x)},${f1(at(x))} V${f1(y + 10)} M${f1(x)},${f1(y)} L${f1(x + 20 * s)},${f1(at(x + 20 * s) + 6)} `;
  return `<g fill="none" stroke="${color}" stroke-linecap="round"><path d="${posts}" stroke-width="${f1(1.8 * s)}" opacity=".8"/><path d="${d}" stroke-width="${f1(5 * s)}"/></g>`;
}

export function fairArt(place, L) {
  const { w, h, u, tall, rail, ground } = L, r = rng(40 + place.id.length), far = ground - (tall ? 74 : 34) * u, big = tall ? 1 : 0.8;
  const tree = (x, y, s) => place.id === 'snow' ? pine(x, y, s * 1.35) : place.id === 'sunset' ? palm(x, y, 120 * s, 10 * s, s * 0.9) : leafyTree(x, y, s, r, place.dark ? ['#3f6f73', '#4b7f80', '#356066'] : C.leaf, place.dark ? ['#5a9290', '#2f5a60'] : undefined);
  let out = '';
  out += hill(w, far - 26 * u, 24 * u, 1.4, place.far, h);
  out += skyline(w, far - 8 * u, u * big * 0.95, place.dark ? '#7f7fc6' : place.id === 'sunset' ? '#f7c9c9' : '#ffffff');
  out += hill(w, far + 12 * u, 14 * u, 3.1, place.dark ? '#3a6f7a' : place.near, h);
  const tents = tall ? [[0.13, -4, 0.92, 0], [0.5, -20, 0.66, 1], [0.88, 0, 1, 2]] : [[0.09, 0, 0.8, 0], [0.33, -10, 0.56, 1], [0.93, 2, 0.84, 2]];
  const paint = [['#fff6ea', '#ff6b6b', '#ffd45e'], ['#fff6ea', '#4fb0f5', '#ff7eb6'], ['#fff6ea', '#b182f0', '#5ecb6b']], dim = c => place.dark ? { '#fff6ea': '#d9cdea', '#ff6b6b': '#c9507a', '#4fb0f5': '#3f7fd0', '#b182f0': '#8058c8' }[c] || c : c;
  for (const [x, y] of tall ? [[0.3, 0.62], [0.7, 0.6]] : [[0.2, 0.62], [0.46, 0.56], [0.6, 0.6]]) out += tree(w * x, far + 24 * u, y * u * big);
  for (const [x, y, s, c] of tents) out += tent(w * x, ground + y * u + 4 * u, s * u * (tall ? 0.86 : 0.72), dim(paint[c][0]), dim(paint[c][1]), paint[c][2]);
  out += hill(w, ground + 8 * u, 5 * u, 2.2, place.deep, h + 20);
  for (let i = 0; i < 26; i++) { const x = r() * w, y = ground + (18 + r() * 60) * u; out += `<path d="M${f1(x)},${f1(y)} q${f1(-3 * u)},${f1(-7 * u)} ${f1(-6 * u)},${f1(-8 * u)} M${f1(x)},${f1(y)} q0,${f1(-8 * u)} ${f1(1 * u)},${f1(-11 * u)} M${f1(x)},${f1(y)} q${f1(3 * u)},${f1(-6 * u)} ${f1(7 * u)},${f1(-7 * u)}" stroke="${place.id === 'snow' ? '#fff' : place.near}" stroke-width="${f1(2.6 * u)}" fill="none" stroke-linecap="round"/>`; }
  // The rails of the dragon's station.
  for (let x = 6; x < w + 20; x += 25 * u) out += `<rect x="${f1(x)}" y="${f1(rail - 1 * u)}" width="${f1(10 * u)}" height="${f1(12 * u)}" rx="${f1(3 * u)}" fill="#a9713f" ${ink(1.8 * u, 0.5)}/>`;
  out += `<rect x="-20" y="${f1(rail - 1.5 * u)}" width="${w + 40}" height="${f1(6 * u)}" fill="#e6ecf7" ${ink(2 * u, 0.6)}/>`;
  // Nothing above the treetops: empty sky costs time in every frame.
  const top = Math.max(0, Math.floor(far - 120 * u));
  return { vb: [0, top, w, h - top], body: painted(out) };
}

// The big wheel turns in the back, its cabins always upright.
export function wheelArt(dark) {
  let spokes = '', bulbs = '';
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    spokes += `<path d="M0,0 L${f1(c * 96)},${f1(s * 96)}" stroke="${dark ? '#8f8fd8' : '#ffffff'}" stroke-width="5"/>`;
    for (const q of [0, 1, 2]) { const b = a + q * Math.PI / 12; bulbs += `<circle cx="${f1(Math.cos(b) * 96)}" cy="${f1(Math.sin(b) * 96)}" r="4.4" fill="${['#ffd45e', '#ff7eb6', '#7fd8ff'][q]}"/>`; }
  }
  return { vb: [-110, -110, 220, 220], body: `<g><circle r="96" fill="none" ${ink(11, 0.35)}/><circle r="96" fill="none" stroke="${dark ? '#8f8fd8' : '#fff'}" stroke-width="7"/><circle r="58" fill="none" stroke="${dark ? '#8f8fd8' : '#fff'}" stroke-width="4"/>${spokes}${bulbs}<circle r="14" fill="#ff6b6b" ${ink(3)}/></g>` };
}
export const cabinArt = color => ({ vb: [-20, -8, 40, 42], body: `<path d="M0,-2 L-14,10 M0,-2 L14,10" stroke="#8a7aa0" stroke-width="2.5"/><path d="M-17,14 Q0,-6 17,14 Z" fill="${color}" ${ink(2.2)}/><path d="M-15,18 H15 L12,32 H-12 Z" fill="${color}" ${ink(2.2)}/>` });

/* ---------------- the ride ---------------- */

// A strip of fairground that repeats under the track, `w` wide.
export function stripArt(place, w, u) {
  const r = rng(9), dark = place.dark, h = 210 * u, y = h - 8 * u;
  const dim = c => dark ? { '#fff6ea': '#d9cdea', '#ff6b6b': '#c9507a', '#4fb0f5': '#3f7fd0', '#b182f0': '#8058c8', '#ffb83d': '#c98f4a' }[c] || c : c;
  const tree = (x, s) => place.id === 'snow' ? pine(x, y, s * 1.4) : place.id === 'sunset' ? palm(x, y, 120 * s, 10 * s, s) : leafyTree(x, y, s, r, dark ? ['#3f6f73', '#4b7f80', '#356066'] : C.leaf);
  const items = [[0.08, 0], [0.24, 1], [0.38, 2], [0.55, 3], [0.7, 4], [0.88, 5]].map(([x, i]) => i % 2 ? tree(w * x, 0.75 * u) + tree(w * x + 50 * u, 0.56 * u) : tent(w * x, y, 0.9 * u, dim('#fff6ea'), dim(['#ff6b6b', '#4fb0f5', '#b182f0'][i / 2]), ['#ffd45e', '#ff7eb6', '#5ecb6b'][i / 2])).join('');
  return { vb: [0, 0, w, h], body: painted(items, { wobble: false }) };
}

// A sleeping mountain with its mouth open: the tunnel. Foot at y = 0; the
// opening is 190 high and runs all the way through.
export const TUNNEL = { wide: 620, high: 430, eyes: [[-72, -268, 40], [72, -268, 40]] };
export function tunnelArt(dark) {
  const rock = dark ? '#6b62a8' : '#b08bd6', shade = dark ? '#534a8c' : '#9470bf', snow = dark ? '#cfd0f5' : '#ffffff';
  return {
    front: { vb: [-330, -450, 660, 462], body: painted(`
      <path fill-rule="evenodd" d="M-318,6 C-300,-120 -236,-190 -196,-280 C-160,-364 -84,-436 0,-438 C86,-436 160,-364 198,-280 C238,-190 300,-120 318,6 Z M-196,6 H196 C200,-110 150,-190 0,-192 C-150,-190 -200,-110 -196,6 Z" fill="${rock}" ${ink(5)}/>
      <path d="M-118,-376 C-86,-420 -44,-437 0,-438 C46,-437 88,-420 120,-374 C96,-392 82,-352 58,-372 C40,-388 24,-344 0,-366 C-22,-384 -40,-346 -60,-370 C-80,-390 -98,-356 -118,-376 Z" fill="${snow}" ${ink(3.5, 0.5)}/>
      <path d="M-206,4 C-210,-120 -150,-202 0,-204 C150,-202 210,-120 206,4" fill="none" stroke="#ff8fa6" stroke-width="16" opacity=".95"/>
      <g fill="#fff" ${ink(3, 0.5)}><path d="M-70,-180 l16,34 20,-40 Z"/><path d="M36,-186 l18,40 18,-32 Z"/></g>
      <g fill="${shade}" opacity=".7"><ellipse cx="-248" cy="-60" rx="26" ry="15"/><ellipse cx="252" cy="-90" rx="22" ry="13"/><ellipse cx="-226" cy="-150" rx="17" ry="11"/><ellipse cx="168" cy="-316" rx="18" ry="11"/></g>
      <g fill="#ff9fb0" opacity=".7"><circle cx="-142" cy="-226" r="24"/><circle cx="142" cy="-226" r="24"/></g>`) },
    back: { vb: [-210, -204, 420, 214], body: `<path d="M-200,8 C-206,-114 -150,-196 0,-198 C150,-196 206,-114 200,8 Z" fill="${dark ? '#262251' : '#3d2b5e'}"/>` },
  };
}

// The bouncy castle, 400 wide, its mattress at y = 0.
export const CASTLE = { wide: 400, soft: [-150, 150] };
export function castleArt() {
  const tower = (x, c, d) => `<path d="M${x - 34},40 V-168 Q${x},-182 ${x + 34},-168 V40 Z" fill="${c}" ${ink(4)}/><path d="M${x - 20},24 V-156" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".4"/>
    <path d="M${x - 44},-164 Q${x - 26},-196 ${x},-252 Q${x + 26},-196 ${x + 44},-164 Q${x},-146 ${x - 44},-164 Z" fill="${d}" ${ink(4)}/><path d="M${x},-250 v-26 q14,-8 26,2 q-12,6 -24,14" fill="#ffd45e" ${ink(2.6)}/>`;
  const teeth = Array.from({ length: 5 }, (_, i) => `<rect x="${-118 + i * 51}" y="-120" width="32" height="40" rx="11" fill="${i % 2 ? '#7fd8ff' : '#ffe07a'}" ${ink(3.5)}/>`).join('');
  return {
    back: { vb: [-206, -290, 412, 360], body: painted(`${teeth}<path d="M-140,30 V-88 Q0,-70 140,-88 V30 Z" fill="#ff9ecb" ${ink(4)}/>${[-90, -30, 30, 90].map(x => `<path d="M${x},-80 V20" stroke="#f277ae" stroke-width="5" opacity=".6"/>`).join('')}${tower(-160, '#5cc0f5', '#ff6b8a')}${tower(160, '#5cc0f5', '#ff6b8a')}`) },
    front: { vb: [-206, -40, 412, 130], body: painted(`<path d="M-196,-8 Q-200,-30 -176,-28 Q0,8 176,-28 Q200,-30 196,-8 L190,62 Q0,88 -190,62 Z" fill="#ffd45e" ${ink(4.5)}/>${[-130, -65, 0, 65, 130].map((x, i) => `<path d="M${x},${i % 4 ? -4 : -10} V${70 - Math.abs(x) * 0.03}" stroke="#f0a935" stroke-width="6" opacity=".7"/>`).join('')}<path d="M-170,-14 Q0,18 170,-14" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".55"/>`) },
  };
}
