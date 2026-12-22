// The world of Animal Homes in one picture: sky above, a farm on the left, a
// jungle on the right and the sea below, composed for this screen shape.

import { barnShape, frond, hill, leafyTree, palm } from '../../engine/scenery.js';
import { PALETTE as C, f1, flowerHead, ink, painted, rng } from '../../engine/storybook.js';
import { layout } from './layout.js';

// The light changes each time the world fills up.
export const MOODS = ['day', 'sunset', 'night'];
const LIGHT = {
  // `land` dims red, green and blue on everything below the sky.
  day: { sky: ['#8fd0f5', '#c9ebfb', '#fdf3d8'], land: null },
  sunset: { sky: ['#8fa6e8', '#f7b6b0', '#ffe0a0'], land: [1.04, 0.91, 0.8] },
  night: { sky: ['#24346f', '#4b5aa3', '#8d86c4'], land: [0.52, 0.62, 0.86] },
};
const RAINBOW = ['#f58b83', '#f9b769', '#f8e27c', '#a6d98b', '#8fc9ee', '#c3a5e6'];

function sky(L, mood, u, r) {
  const { w, horizon } = L;
  let extra = '';
  if (mood === 'night') {
    for (let i = 0; i < 46; i++) {
      const s = (1 + r() * 2.2) * u;
      extra += `<circle cx="${f1(r() * w)}" cy="${f1(r() * horizon * 0.95)}" r="${f1(s)}" fill="#fff6c9" opacity="${f1(0.5 + r() * 0.5)}"/>`;
    }
    const m = 27 * u, y = Math.max(38 * u, horizon * 0.2);
    extra += `<circle cx="${f1(w / 2)}" cy="${f1(y)}" r="${f1(m * 1.7)}" fill="#fff6c9" opacity="0.14"/><circle cx="${f1(w / 2)}" cy="${f1(y)}" r="${f1(m)}" fill="#fff1b8" ${ink(2.5, 0.5)}/>
      <path d="M${f1(w / 2 - m * 0.45)},${f1(y - m * 0.05)} q${f1(m * 0.16)},${f1(m * 0.16)} ${f1(m * 0.32)},0 M${f1(w / 2 + m * 0.13)},${f1(y - m * 0.05)} q${f1(m * 0.16)},${f1(m * 0.16)} ${f1(m * 0.32)},0 M${f1(w / 2 - m * 0.22)},${f1(y + m * 0.32)} q${f1(m * 0.22)},${f1(m * 0.22)} ${f1(m * 0.44)},0" stroke="${C.ink}" stroke-width="${f1(2.6 * u)}" fill="none" stroke-linecap="round" opacity="0.75"/>`;
  } else {
    const rx = w * (L.tall ? 0.44 : 0.33), ry = horizon * (L.tall ? 0.74 : 0.85), band = 8.5 * u;
    extra = RAINBOW.map((c, i) => `<path d="M${f1(w / 2 - rx + i * band)},${f1(horizon)} A${f1(rx - i * band)},${f1(ry - i * band)} 0 0 1 ${f1(w / 2 + rx - i * band)},${f1(horizon)}" fill="none" stroke="${c}" stroke-width="${f1(band + 0.6)}" opacity="0.55"/>`).join('');
  }
  return extra;
}

function farm(L, u, r) {
  const { w, h, tall, horizon, shore } = L;
  const right = tall ? w * 0.5 : L.bay[0], bottom = tall ? shore : h;
  let out = '';
  // Rows of a field, a barn, hay, a fence and sunflowers.
  for (let i = 0; i < 6; i++) {
    const y = horizon + (bottom - horizon) * (0.4 + i * 0.105);
    out += `<path d="M0,${f1(y)} Q${f1(right * 0.45)},${f1(y - 13 * u)} ${f1(right * (0.95 - i * 0.02))},${f1(y + 5 * u)}" stroke="${i % 2 ? '#8cc763' : '#d5ec9f'}" stroke-width="${f1(7 * u)}" stroke-linecap="round" fill="none" opacity="0.7"/>`;
  }
  const bw = tall ? w * 0.46 : L.bay[0] * 0.72, k = bw / 300;
  const foot = horizon + (tall ? 0.055 : 0.17) * h;
  out = leafyTree(tall ? w * 0.43 : L.bay[0] * 0.86, foot - 2 * u, (tall ? 0.72 : 0.82) * u, r) + out;
  out += `<g transform="translate(${f1(tall ? -10 * u : 8 * u)},${f1(foot - 250 * k)}) scale(${f1(k * 100) / 100})">${barnShape()}</g>`;
  const hayBale = (x, y, s) => {
    let straw = '';
    for (let i = 0; i < 12; i++) straw += `<path d="M${f1(x + (r() - 0.5) * 34 * s)},${f1(y - r() * 24 * s)} l${f1((r() - 0.5) * 12 * s)},${f1(-4 * s)}" stroke="${r() < 0.5 ? '#d9a137' : '#fbe08c'}" stroke-width="${f1(2.4 * s)}" stroke-linecap="round"/>`;
    return `<rect x="${f1(x - 24 * s)}" y="${f1(y - 30 * s)}" width="${f1(48 * s)}" height="${f1(32 * s)}" rx="${f1(12 * s)}" fill="#f2c14f" ${ink(2.2, 0.55)}/>${straw}`;
  };
  out += hayBale(tall ? w * 0.4 : L.bay[0] * 0.86, foot + 16 * u, 0.8 * u);
  const fy = bottom - (tall ? 9 : 12) * u;
  out += `<rect x="-6" y="${f1(fy - 21 * u)}" width="${f1(right * 0.93)}" height="${f1(5.5 * u)}" fill="#f2e4cf" ${ink(1.8, 0.45)}/><rect x="-6" y="${f1(fy - 8 * u)}" width="${f1(right * 0.93)}" height="${f1(5.5 * u)}" fill="#f2e4cf" ${ink(1.8, 0.45)}/>`;
  for (let x = 6 * u; x < right * 0.92; x += 22 * u) out += `<path d="M${f1(x)},${f1(fy)} V${f1(fy - 28 * u)} l${f1(4.5 * u)},${f1(-6 * u)} l${f1(4.5 * u)},${f1(6 * u)} V${f1(fy)} Z" fill="#fff7ea" ${ink(1.8, 0.5)}/>`;
  for (let i = 0; i < 5; i++) {
    const x = right * (0.08 + i * 0.2), y = fy - (30 + r() * 12) * u;
    out += `<path d="M${f1(x)},${f1(fy + 2)} V${f1(y)}" stroke="#5f9d4f" stroke-width="${f1(3 * u)}"/>` + flowerHead(f1(x), f1(y), 7.5 * u, '#ffc83d');
  }
  return out;
}

function jungle(L, u, r) {
  const { w, h, tall, horizon, shore } = L;
  const left = tall ? w * 0.5 : L.bay[1], bottom = tall ? shore : h, wide = w - left;
  const greens = ['#3f8a4a', '#4f9a48', '#5fae52', '#72bf5e'];
  const bush = (y, rad, step, shades) => {
    let s = '';
    for (let x = left + rad * 0.9; x < w + rad; x += step) s += `<circle cx="${f1(x)}" cy="${f1(y - r() * rad * 0.4)}" r="${f1(rad * (0.85 + r() * 0.35))}" fill="${shades[Math.floor(r() * shades.length)]}" ${ink(2, 0.3)}/>`;
    return s;
  };
  const high = tall ? 1 : 1.15;
  let out = `<path d="M${f1(left + wide * 0.02)},${f1(horizon + 8 * u)} C${f1(left + wide * 0.1)},${f1(horizon - 54 * u * high)} ${f1(left + wide * 0.4)},${f1(horizon - 66 * u * high)} ${f1(left + wide * 0.62)},${f1(horizon - 52 * u * high)} S${f1(w)},${f1(horizon - 74 * u * high)} ${f1(w + 20)},${f1(horizon - 40 * u)} V${f1(bottom)} H${f1(left + wide * 0.1)} Q${f1(left - wide * 0.05)},${f1(horizon + 60 * u)} ${f1(left + wide * 0.02)},${f1(horizon + 8 * u)} Z" fill="${tall ? '#5aa653' : '#58a452'}" ${ink(2.5, 0.35)}/>`;
  out += bush(horizon + 2 * u, 26 * u, 30 * u, greens.slice(0, 2));
  // A leafy floor under big trees; animals stand on its lighter middle.
  out += `<path d="M${f1(left + wide * 0.04)},${f1(horizon + 26 * u)} Q${f1(left + wide * 0.5)},${f1(horizon + 8 * u)} ${f1(w + 10)},${f1(horizon + 24 * u)} V${f1(bottom)} H${f1(left)} Z" fill="#6cb457"/>`;
  out += palm(left + wide * 0.22, horizon + 44 * u, 116 * u * high, -7 * u, 0.86 * u);
  // One great tree with vines, partly out of the picture.
  const tx = w - 14 * u, ty = horizon + 74 * u, top = horizon - 86 * u * high;
  out += `<path d="M${f1(tx - 22 * u)},${f1(ty + 8 * u)} Q${f1(tx - 6 * u)},${f1(ty - 20 * u)} ${f1(tx - 11 * u)},${f1(top)} H${f1(tx + 40 * u)} V${f1(ty + 12 * u)} Z" fill="#94704c" ${ink(3)}/><path d="M${f1(tx + 1 * u)},${f1(ty - 12 * u)} V${f1(top + 40 * u)}" stroke="#7b5a3a" stroke-width="${f1(3 * u)}" stroke-linecap="round" opacity="0.6"/>`;
  for (const [dx, dy, rad, c] of [[-46, 14, 25, 0], [-26, -6, 32, 1], [8, -18, 36, 0], [-8, 18, 27, 2], [28, 12, 30, 1]]) out += `<circle cx="${f1(tx + dx * u)}" cy="${f1(top + dy * u)}" r="${f1(rad * u)}" fill="${greens[c]}" ${ink(2.2, 0.35)}/>`;
  for (const [dx, len] of [[-52, 58], [-34, 82], [-16, 50]]) {
    const vx = tx + dx * u, vy = top + 30 * u;
    out += `<path d="M${f1(vx)},${f1(vy)} q${f1(7 * u)},${f1(len * 0.5 * u)} 0,${f1(len * u)}" stroke="#3f8a4a" stroke-width="${f1(3.4 * u)}" fill="none" stroke-linecap="round"/>`;
    for (let k = 1; k < 4; k++) out += `<ellipse cx="${f1(vx + (k % 2 ? 8 : -2) * u)}" cy="${f1(vy + len * u * k * 0.27)}" rx="${f1(6 * u)}" ry="${f1(3.6 * u)}" fill="${greens[3]}" ${ink(1.4, 0.35)}/>`;
  }
  out += palm(left + wide * 0.56, horizon + 58 * u, 92 * u * high, 6 * u, 0.7 * u);
  // Broad banana leaves and ferns fill the undergrowth.
  const plant = (x, y, s, n, c) => {
    let p = '';
    for (let i = 0; i < n; i++) p += frond(x, y, -160 + i * (140 / (n - 1)), (30 + (i % 2) * 9) * s, greens[(c + i) % 4]);
    return p;
  };
  const deep = bottom - horizon;
  for (const [fx, fy, s, n, c] of [[0.12, 0.42, 0.9, 5, 1], [0.94, 0.52, 1.1, 5, 0], [0.24, 0.66, 1, 6, 2], [0.62, 0.74, 0.9, 5, 0], [0.98, 0.84, 1.2, 6, 1], [0.1, 0.9, 1.15, 6, 0], [0.46, 0.94, 1, 5, 2]]) {
    out += plant(left + wide * fx, horizon + deep * fy, s * u, n, c);
  }
  out += bush(bottom - 4 * u, 14 * u, 19 * u, greens.slice(0, 3));
  for (const [fx, col] of [[0.14, '#ff8fb0'], [0.36, '#ffd257'], [0.62, '#ff9b6a'], [0.88, '#d79bff']]) out += flowerHead(f1(left + wide * fx), f1(bottom - (12 + r() * 10) * u), 7 * u, col);
  return out;
}

function sea(L, u, r) {
  const { w, h, tall, shore, bay } = L;
  const edge = drop => (tall
    ? `M-10,${f1(shore + drop)} Q${f1(w * 0.17)},${f1(shore + drop - 13 * u)} ${f1(w * 0.36)},${f1(shore + drop + 4 * u)} T${f1(w * 0.7)},${f1(shore + drop)} T${f1(w + 10)},${f1(shore + drop - 5 * u)} V${h + 10} H-10 Z`
    : `M${f1(bay[0] - 34 * u + drop * 1.1)},${h + 10} Q${f1(bay[0] - 4 * u + drop)},${f1(shore + drop + 4 * u)} ${f1(w * 0.41)},${f1(shore + drop)} Q${f1(w * 0.5)},${f1(shore + drop - 9 * u)} ${f1(w * 0.59)},${f1(shore + drop)} Q${f1(bay[1] + 4 * u - drop)},${f1(shore + drop + 4 * u)} ${f1(bay[1] + 34 * u - drop * 1.1)},${h + 10} Z`);
  let out = `<path d="${edge(-16 * u)}" fill="#f3dfae" ${ink(2.5, 0.4)}/><path d="${edge(3 * u)}" fill="#ffffff" opacity="0.95"/><path d="${edge(9 * u)}" fill="url(#seaG)"/><path d="${edge(20 * u)}" fill="none" stroke="#fff" stroke-width="${f1(3 * u)}" stroke-dasharray="${f1(30 * u)} ${f1(24 * u)}" opacity="0.55"/>`;
  const x0 = bay[0] + (tall ? 0 : 14 * u), span = bay[1] - bay[0] - (tall ? 0 : 28 * u), deep = h - shore;
  for (let i = 0; i < (tall ? 7 : 5); i++) {
    const x = x0 + r() * span * 0.9, y = shore + deep * (0.24 + r() * 0.45);
    out += `<path d="M${f1(x)},${f1(y)} q${f1(8 * u)},${f1(-7 * u)} ${f1(16 * u)},0 t${f1(16 * u)},0" stroke="#fff" stroke-width="${f1(3 * u)}" fill="none" stroke-linecap="round" opacity="0.5"/>`;
  }
  const floor = h - (tall ? 24 : 12) * u;
  out += `<path d="M${f1(x0 - 30 * u)},${h + 10} V${f1(floor + 4 * u)} Q${f1(x0 + span * 0.25)},${f1(floor - 12 * u)} ${f1(x0 + span * 0.5)},${f1(floor)} T${f1(x0 + span + 30 * u)},${f1(floor)} V${h + 10} Z" fill="#ecd9a6" ${ink(2, 0.3)}/>`;
  const weed = (x, s, c) => `<path d="M${f1(x)},${f1(floor + 6 * u)} q${f1(-10 * s)},${f1(-16 * s)} 0,${f1(-30 * s)} t${f1(2 * s)},${f1(-28 * s)}" stroke="${c}" stroke-width="${f1(7 * s)}" fill="none" stroke-linecap="round"/>`;
  const coral = (x, s, c) => `<path d="M${f1(x)},${f1(floor + 8 * u)} v${f1(-34 * s)} M${f1(x)},${f1(floor - 8 * s)} q${f1(-17 * s)},${f1(-4 * s)} ${f1(-17 * s)},${f1(-23 * s)} M${f1(x)},${f1(floor - 14 * s)} q${f1(17 * s)},${f1(-4 * s)} ${f1(16 * s)},${f1(-22 * s)}" stroke="${c}" stroke-width="${f1(8 * s)}" fill="none" stroke-linecap="round"/>`;
  const s = (tall ? 1 : 0.7) * u;
  out += weed(x0 + span * 0.05, s, '#4fae78') + weed(x0 + span * 0.1, s * 0.8, '#6cc489') + coral(x0 + span * 0.5, s, '#ff8fa0') + coral(x0 + span * 0.57, s * 0.7, '#ffb36a') + weed(x0 + span * 0.95, s, '#4fae78') + weed(x0 + span * 0.9, s * 0.75, '#6cc489');
  out += `<g transform="translate(${f1(x0 + span * 0.33)},${f1(floor + 8 * u)}) scale(${f1(s * 10) / 10})"><path d="M0,-13 L4,-4 L13,-3 L6,3 L8,12 L0,7 L-8,12 L-6,3 L-13,-3 L-4,-4 Z" fill="#ffa25e" ${ink(1.8, 0.5)}/></g>`;
  return out;
}

// A sandy track winds down to a round clearing, where each animal waits, and
// on to the beach. Outline first, then sand, so the pieces melt together.
function track(L, u) {
  const { w, h, horizon, shore, wait } = L;
  const x = w / 2, y = wait.y + wait.size * 0.4, rx = wait.size * 0.6, ry = wait.size * 0.17;
  const far = horizon + 6 * u, bend = (y - far) * 0.5;
  const way = grow => `<path d="M${f1(x + 5 * u - grow)},${f1(far)} C${f1(x + 40 * u - grow)},${f1(far + bend * 0.7)} ${f1(x - 52 * u - grow)},${f1(far + bend)} ${f1(x - 26 * u - grow)},${f1(y)} H${f1(x + 26 * u + grow)} C${f1(x - 6 * u + grow)},${f1(far + bend)} ${f1(x + 62 * u + grow)},${f1(far + bend * 0.7)} ${f1(x + 15 * u + grow)},${f1(far)} Z"/>`
    + `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx + grow)}" ry="${f1(ry + grow)}"/>`
    + `<path d="M${f1(x - 30 * u - grow)},${f1(y)} C${f1(x - 16 * u - grow)},${f1(y + (shore - y) * 0.5)} ${f1(x + 26 * u - grow)},${f1(y + (shore - y) * 0.6)} ${f1(x + 8 * u - grow)},${f1(shore + 6 * u)} H${f1(x + 84 * u + grow)} C${f1(x + 74 * u + grow)},${f1(y + (shore - y) * 0.6)} ${f1(x + 36 * u + grow)},${f1(y + (shore - y) * 0.6)} ${f1(x + 34 * u + grow)},${f1(y)} Z"/>`;
  return `<g fill="#b99a66">${way(1.6)}</g><g fill="#f1deb2">${way(0)}</g><ellipse cx="${f1(x)}" cy="${f1(y + 2 * u)}" rx="${f1(rx * 0.78)}" ry="${f1(ry * 0.66)}" fill="#e4cc95" opacity="0.8"/>`;
}

export function scene(w, h, mood = 'day') {
  const L = layout(w, h), r = rng(17);
  const u = Math.min(w, h) / 390;
  const { sky: [a, b, c], land } = LIGHT[mood];
  const { horizon } = L;
  const body = `
  <linearGradient id="airG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.65" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
  <linearGradient id="fieldG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9e89a"/><stop offset="1" stop-color="#a0d274"/></linearGradient>
  <linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd3ee"/><stop offset="1" stop-color="#3b93cf"/></linearGradient>
  <rect x="-10" y="-10" width="${w + 20}" height="${f1(horizon + 60)}" fill="url(#airG)"/>
  ${sky(L, mood, u, r)}
  ${land ? `<filter id="light" color-interpolation-filters="sRGB" x="-5%" y="-5%" width="110%" height="110%"><feComponentTransfer>${land.map((k, i) => `<feFunc${'RGB'[i]} type="linear" slope="${k}"/>`).join('')}</feComponentTransfer></filter>` : ''}
  <g${land ? ' filter="url(#light)"' : ''}>
  ${hill(w, horizon - 12 * u, 20 * u, 2.1, '#b5dcb4', horizon + 30)}
  <path d="M-10,${f1(horizon + 6 * u)} Q${f1(w * 0.3)},${f1(horizon - 12 * u)} ${f1(w + 10)},${f1(horizon + 6 * u)} V${h + 10} H-10 Z" fill="url(#fieldG)"/>
  ${jungle(L, u, r)}
  ${farm(L, u, r)}
  ${track(L, u)}
  ${sea(L, u, r)}
  </g>`;
  return { vb: [0, 0, w, h], body: painted(body) };
}
