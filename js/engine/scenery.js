// Pieces of storybook landscape that more than one scene uses. Each returns
// plain SVG markup in the scene's own coordinates; wrap a finished scene in
// painted() from storybook.js to give it the wobble and grain.

import { PALETTE as C, f1, ink } from './storybook.js';

// A round tree with its foot at (x, y). `leaf` are its three greens (or pinks,
// or oranges) and `flecks` two colors for single leaves.
export function leafyTree(x, y, s, r, leaf = C.leaf, flecks = [C.leaf[3], '#5f9d4f']) {
  const blobs = [[-34, -118, 34], [30, -122, 36], [0, -152, 40], [-52, -84, 28], [50, -86, 30], [0, -96, 42]];
  const at = ([bx, by, br]) => `cx="${f1(x + bx * s)}" cy="${f1(y + by * s)}" r="${f1(br * s)}"`;
  let leaves = '';
  for (let i = 0; i < 16; i++) {
    const [bx, by, br] = blobs[Math.floor(r() * blobs.length)];
    const a = r() * 6.3, d = r() * br * 0.7;
    leaves += `<path transform="translate(${f1(x + (bx + Math.cos(a) * d) * s)},${f1(y + (by + Math.sin(a) * d) * s)}) rotate(${f1(r() * 360)}) scale(${f1(s)})" d="M-7,0 Q0,-5 7,0 Q0,5 -7,0 Z" fill="${flecks[r() < 0.5 ? 0 : 1]}" opacity="0.8"/>`;
  }
  return `<path d="M${f1(x - 10 * s)},${f1(y)} Q${f1(x - 5 * s)},${f1(y - 50 * s)} ${f1(x - 8 * s)},${f1(y - 96 * s)} H${f1(x + 8 * s)} Q${f1(x + 5 * s)},${f1(y - 50 * s)} ${f1(x + 11 * s)},${f1(y)} Z" fill="#a8774f" ${ink(2.5)}/>`
    + blobs.map(b => `<circle ${at(b)} fill="none" ${ink(5, 0.5)}/>`).join('')
    + blobs.map((b, i) => `<circle ${at(b)} fill="${leaf[i % 3]}"/>`).join('') + leaves;
}

// A band of rolling ground from `y` down to `bottom`, across a scene `w` wide.
export function hill(w, y, amp, seed, fill, bottom) {
  let d = `M0,${f1(bottom)} L0,${f1(y)}`;
  const step = w / 12;
  for (let x = step; x <= w + 1; x += step) {
    const px = x - step;
    const at = q => y - amp * (Math.sin(q / w * 7 + seed) * 0.6 + Math.sin(q / w * 3.1 + seed * 2) * 0.5);
    d += ` Q${f1(px + step / 2)},${f1(at(px + step / 2) - amp * 0.12)} ${f1(x)},${f1(at(x))}`;
  }
  return `<path d="${d} L${f1(w)},${f1(bottom)} Z" fill="${fill}" ${ink(2.5, 0.35)}/>`;
}

export function frond(x, y, angle, len, fill) {
  return `<path transform="translate(${f1(x)},${f1(y)}) rotate(${angle})" d="M0,0 Q${f1(len * 0.5)},${f1(-len * 0.34)} ${f1(len)},0 Q${f1(len * 0.5)},${f1(len * 0.12)} 0,0 Z" fill="${fill}" ${ink(2.5, 0.55)}/>`;
}

// A palm standing on (x, foot), its crown `tall` above; s scales the leaves.
export function palm(x, foot, tall, lean, s = 1) {
  const top = foot - tall, cx = x + lean * 1.4;
  return `<path d="M${f1(x - 9 * s)},${f1(foot)} Q${f1(x - 6 * s + lean)},${f1((top + foot) / 2)} ${f1(cx - 6 * s)},${f1(top)} h${f1(12 * s)} Q${f1(x + 9 * s + lean)},${f1((top + foot) / 2)} ${f1(x + 11 * s)},${f1(foot)} Z" fill="#b98450" ${ink(3)}/>`
    + [-168, -128, -76, -40, 2, 30, 158].map((a, i) => frond(cx, top, a, (58 + (i % 3) * 7) * s, C.leaf[i % 3])).join('')
    + `<g fill="#8a5733" ${ink(2, 0.6)}><circle cx="${f1(cx - 9 * s)}" cy="${f1(top + 9 * s)}" r="${f1(9 * s)}"/><circle cx="${f1(cx + 9 * s)}" cy="${f1(top + 10 * s)}" r="${f1(9 * s)}"/></g>`;
}

// A fir with its foot at (x, y), white with snow if asked for.
export const pine = (x, y, s, snow = true) => `<g transform="translate(${f1(x)},${f1(y)}) scale(${s})"><rect x="-6" y="-14" width="12" height="18" fill="#8a5733"/>${[[0, 40], [-26, 33], [-50, 25]].map(([dy, r]) => `<path d="M0,${dy - 52} L${r},${dy - 10} Q0,${dy - 2} ${-r},${dy - 10} Z" fill="#5f9f78" ${ink(2.5, 0.5)}/>${snow ? `<path d="M0,${dy - 52} L${r * 0.55},${dy - 29} Q${r * 0.2},${dy - 22} 0,${dy - 29} T${-r * 0.55},${dy - 29} Z" fill="#fff"/>` : ''}`).join('')}</g>`;

// A whole cloud drawing, light on top and shaded below, about 210 wide.
export function cloud(light, shade) {
  const p = [[-70, 6, 34], [-34, -20, 42], [16, -30, 50], [62, -10, 40], [88, 10, 28]];
  const at = grow => p.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + grow}"/>`).join('') + `<rect x="${-96 - grow}" y="${2 - grow}" width="${206 + grow * 2}" height="${36 + grow * 2}" rx="${18 + grow}"/>`;
  return { vb: [-125, -95, 260, 150], body: `<g fill="${C.ink}" opacity=".3">${at(2.5)}</g><g fill="${light}">${at(0)}</g><path d="M-82,30 Q-50,14 -26,28 Q10,8 44,28 Q74,14 98,28 Q100,38 90,38 H-78 Q-90,38 -82,30 Z" fill="${shade}"/>` };
}

// The red barn, in its own 340 x 300 space with its foot at y = 250.
export function barnShape() {
  const boards = [74, 96, 244, 266].map(x => `<path d="M${x},134 V244" stroke="#a63f33" stroke-width="2.5" opacity="0.6"/>`).join('');
  return `<path d="M52,128 L52,250 H288 V128 Z" fill="#d95f4d" ${ink(3.5)}/>${boards}
  <path d="M36,136 L84,60 L170,18 L256,60 L304,136 L284,146 L244,76 L170,42 L96,76 L56,146 Z" fill="#8f7d74" ${ink(3.5)}/>
  <path d="M58,140 L98,78 L170,44 L242,78 L282,140 Z" fill="#e56f5b" ${ink(2.5, 0.5)}/>
  <rect x="142" y="78" width="56" height="44" rx="6" fill="#6b3a2a" stroke="#fff4e0" stroke-width="7"/>
  <path d="M146,118 Q156,98 170,106 Q184,96 194,118 Z" fill="#f2c14f" ${ink(2, 0.5)}/>
  <rect x="106" y="146" width="128" height="104" fill="#5b3226" ${ink(3)}/>
  <path d="M110,250 Q134,220 170,232 Q206,218 230,250 Z" fill="#f2c14f" ${ink(2, 0.4)}/>
  <g fill="#e0725f" stroke="#fff4e0" stroke-width="7" stroke-linejoin="round"><path d="M104,146 L72,154 V252 L104,250 Z"/><path d="M236,146 L268,154 V252 L236,250 Z"/></g>
  <path d="M100,144 H240" stroke="#fff4e0" stroke-width="9" stroke-linecap="round"/>`;
}
