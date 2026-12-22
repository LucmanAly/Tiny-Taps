// The festival, drawn in code: four evenings with a stage in them. Lamps, floor
// lights and loudspeaker cones move, so lights.js draws those on top.

import { barnShape, hill, palm, pine } from '../../engine/scenery.js';
import { f1, painted, rng } from '../../engine/storybook.js';
import { INK } from './instruments.js';

const line = (w = 3, o = 1) => `stroke="${INK}" stroke-width="${f1(w)}" stroke-opacity="${o}" stroke-linejoin="round" stroke-linecap="round"`;
const stars = (r, w, h, n, u) => Array.from({ length: n }, () => `<circle cx="${f1(r() * w)}" cy="${f1(r() * h)}" r="${f1((0.7 + r() * 1.7) * u)}" fill="#fff" opacity="${f1(0.35 + r() * 0.6)}"/>`).join('');

// What can be seen behind the stage.
function view(show, L) {
  const { w, u, tall } = L, H = L.horizon, r = rng(5);
  if (show.id === 'night') {
    const R = Math.min(H * 0.26, w * 0.24), cx = w * (tall ? 0.7 : 0.76), cy = H - R * 1.06;
    let wheel = '';
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; wheel += `<path d="M${f1(cx)} ${f1(cy)}L${f1(x)} ${f1(y)}" stroke="#b79af0" stroke-width="${f1(1.6 * u)}" opacity=".7"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(6 * u)}" fill="${['#ff5fa8', '#ffd84a', '#5fd0ff', '#8ae06a'][i % 4]}" ${line(1.6 * u)}/>`; }
    const tent = (x, s, a, b) => `<path d="M${f1(x - 52 * s)} ${f1(H + 8 * u)}V${f1(H - 34 * s)}L${f1(x)} ${f1(H - 92 * s)}L${f1(x + 52 * s)} ${f1(H - 34 * s)}V${f1(H + 8 * u)}Z" fill="${a}" ${line(2.4 * u)}/><path d="M${f1(x - 18 * s)} ${f1(H + 8 * u)}V${f1(H - 34 * s)}L${f1(x)} ${f1(H - 92 * s)}L${f1(x + 18 * s)} ${f1(H - 34 * s)}V${f1(H + 8 * u)}Z" fill="${b}"/><path d="M${f1(x)} ${f1(H - 92 * s)}V${f1(H - 112 * s)}L${f1(x + 17 * s)} ${f1(H - 105 * s)}L${f1(x)} ${f1(H - 99 * s)}" fill="#ffd84a" ${line(2 * u)}/>`;
    return stars(r, w, H * 0.8, 70, u) + `<path transform="translate(${f1(w * 0.2)} ${f1(H * (tall ? 0.4 : 0.34))}) scale(${f1(u * 10) / 10}) rotate(-24)" d="M6 -26A27 27 0 1 1 6 26A21 21 0 1 0 6 -26Z" fill="#fff3b8"/>`
      + `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="none" stroke="#d6c2ff" stroke-width="${f1(3 * u)}"/>${wheel}<path d="M${f1(cx - R * 0.5)} ${f1(H + 6 * u)}L${f1(cx)} ${f1(cy)}L${f1(cx + R * 0.5)} ${f1(H + 6 * u)}" fill="none" stroke="#8a6bd0" stroke-width="${f1(5 * u)}"/>${tent(w * 0.26, 0.9 * u, '#ff6f91', '#fff0e0')}${tent(w * 0.46, 0.66 * u, '#5fb8f0', '#fff0e0')}`;
  }
  if (show.id === 'beach') {
    const sea = H - 34 * u; let shine = '';
    for (let i = 0; i < 9; i++) shine += `<rect x="${f1(w / 2 - (60 - i * 4 + r() * 24) * u)}" y="${f1(sea + (3 + i * 4.4) * u)}" width="${f1((100 - i * 6 + r() * 40) * u)}" height="${f1(2.4 * u)}" rx="1.500" fill="#ffe9a8" opacity=".8"/>`;
    return `<circle cx="${w / 2}" cy="${f1(sea)}" r="${f1(66 * u)}" fill="#ffe08a"/><circle cx="${w / 2}" cy="${f1(sea)}" r="${f1(92 * u)}" fill="#ffe08a" opacity=".28"/><rect x="-9" y="${f1(sea)}" width="${w + 18}" height="${f1(60 * u)}" fill="#6a3f8e"/>${shine}<g fill="none" stroke="#5a2f5e" stroke-width="${f1(3 * u)}" stroke-linecap="round"><path d="M${f1(w * 0.3)} ${f1(H * 0.52)}q${8 * u} ${-8 * u} ${16 * u} 0q${8 * u} ${-8 * u} ${16 * u} 0M${f1(w * 0.62)} ${f1(H * 0.42)}q${6 * u} ${-6 * u} ${12 * u} 0q${6 * u} ${-6 * u} ${12 * u} 0"/></g>${palm(w * 0.13, H + 12 * u, H * 0.52, 14 * u, 1.05 * u)}${palm(w * 0.88, H + 12 * u, H * 0.44, -16 * u, 0.95 * u)}`;
  }
  if (show.id === 'barn') {
    const s = (tall ? 0.74 : 0.62) * u, n = tall ? 9 : 16; let bulbs = '';
    for (let i = 0; i <= n; i++) { const k = i / n; bulbs += `<circle cx="${f1(k * w)}" cy="${f1(H * 0.4 + 4 * k * (1 - k) * 26 * u)}" r="${f1(4.6 * u)}" fill="${['#fff0b0', '#ffb03a', '#ff7a5a'][i % 3]}" ${line(1.4 * u, 0.6)}/>`; }
    return stars(r, w, H * 0.4, 30, u) + hill(w, H - 60 * u, 18 * u, 2, '#3f8a72', H + 20) + hill(w, H - 26 * u, 12 * u, 5, '#5fa56a', H + 20)
      + `<g transform="translate(${f1(w * (tall ? 0.6 : 0.68) - 170 * s)} ${f1(H + 6 * u - 250 * s)}) scale(${f1(s * 100) / 100})">${barnShape()}</g>`
      + [[0.14, 24], [0.27, 19]].map(([x, q]) => `<circle cx="${f1(w * x)}" cy="${f1(H - q * 0.7 * u)}" r="${f1(q * u)}" fill="#f2c14f" ${line(2.4 * u)}/><path d="M${f1(w * x)} ${f1(H - q * 0.7 * u)}m${f1(-q * 0.55 * u)} 0a${f1(q * 0.55 * u)} ${f1(q * 0.55 * u)} 0 1 1 ${f1(q * 0.6 * u)} ${f1(q * 0.5 * u)}" fill="none" stroke="#c98a2c" stroke-width="${f1(2.6 * u)}" stroke-linecap="round"/>`).join('')
      + `<path d="M0 ${f1(H * 0.4)}Q${w / 2} ${f1(H * 0.4 + 52 * u)} ${w} ${f1(H * 0.4)}" fill="none" ${line(1.8 * u, 0.7)}/>${bulbs}`;
  }
  const peak = (x, s, c) => `<path d="M${f1(x - 120 * s)} ${f1(H + 10 * u)}L${f1(x)} ${f1(H - 170 * s)}L${f1(x + 120 * s)} ${f1(H + 10 * u)}Z" fill="${c}" ${line(2.2 * u, 0.6)}/><path d="M${f1(x)} ${f1(H - 170 * s)}L${f1(x + 46 * s)} ${f1(H - 104 * s)}L${f1(x + 20 * s)} ${f1(H - 114 * s)}L${f1(x + 2 * s)} ${f1(H - 94 * s)}L${f1(x - 18 * s)} ${f1(H - 114 * s)}L${f1(x - 44 * s)} ${f1(H - 106 * s)}Z" fill="#fff"/>`;
  const ribbon = (y, c, o) => `<path d="M-9 ${f1(y)}Q${f1(w * 0.25)} ${f1(y - 50 * u)} ${f1(w * 0.5)} ${f1(y)}T${w + 9} ${f1(y - 18 * u)}V${f1(y + 40 * u)}Q${f1(w * 0.75)} ${f1(y + 70 * u)} ${f1(w * 0.5)} ${f1(y + 44 * u)}T-9 ${f1(y + 50 * u)}Z" fill="${c}" opacity="${o}"/>`;
  return stars(r, w, H * 0.75, 60, u) + ribbon(H * 0.36, '#6af0c0', 0.42) + ribbon(H * 0.5, '#b48aff', 0.34) + peak(w * 0.24, 0.95 * u, '#5a8cc8') + peak(w * 0.74, 1.15 * u, '#6a9cd8') + peak(w * 0.5, 0.7 * u, '#7fb0e4')
    + hill(w, H - 12 * u, 8 * u, 3, '#e8f4ff', H + 20) + [[0.08, 0.95], [0.2, 0.66], [0.9, 1], [0.78, 0.62]].map(([x, s]) => pine(w * x, H + 6 * u, s * u)).join('');
}

// A length of scaffold, `d` thick.
function truss(x0, y0, x1, y1, d, c, u) {
  const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / (d * 1.15))), up = Math.abs(y1 - y0) > Math.abs(x1 - x0); let zig = '';
  for (let i = 0; i <= n; i++) { const k = i / n, s = i % 2 ? d / 2 : -d / 2; zig += `${i ? 'L' : 'M'}${f1(x0 + (x1 - x0) * k + (up ? s : 0))} ${f1(y0 + (y1 - y0) * k + (up ? 0 : s))}`; }
  const rail = s => up ? `M${f1(x0 + s)} ${f1(y0)}V${f1(y1)}` : `M${f1(x0)} ${f1(y0 + s)}H${f1(x1)}`;
  return [[INK, 7], [c, 3.6]].map(([col, k]) => `<path d="${zig}${rail(-d / 2)}${rail(d / 2)}" fill="none" stroke="${col}" stroke-width="${f1(k * u)}" stroke-linejoin="round"/>`).join('');
}

// Everything that stands still: [0, 0, w, h] is the screen.
export function festivalArt(show, L) {
  const { w, h, u, tall } = L, H = L.horizon, [a, b, c] = show.sky, box = L.speakers;
  return {
    vb: [0, 0, w, h],
    body: painted(`
      <linearGradient id="mzS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
      <linearGradient id="mzF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${show.floor[0]}"/><stop offset="1" stop-color="${show.floor[1]}"/></linearGradient>
      <rect width="${w}" height="${f1(H + 20)}" fill="url(#mzS)"/>${view(show, L)}
      <rect x="-9" y="${f1(H)}" width="${w + 18}" height="${f1(h - H + 9)}" fill="url(#mzF)"/>
      <path d="M-9 ${f1(H)}H${w + 9}" stroke="${show.frame[0]}" stroke-width="${f1(9 * u)}"/><path d="M-9 ${f1(H + 5 * u)}H${w + 9}M-9 ${f1(H - 5 * u)}H${w + 9}" ${line(2.4 * u)}/>
      ${truss(9 * u, L.top + 4 * u, 9 * u, H, 14 * u, show.frame[0], u)}${truss(w - 9 * u, L.top + 4 * u, w - 9 * u, H, 14 * u, show.frame[0], u)}${truss(-4, L.top, w + 4, L.top, (tall ? 17 : 14) * u, show.frame[0], u)}
      ${box.map(s => `<rect x="${f1(s.x - s.w / 2)}" y="${f1(s.y - s.h)}" width="${f1(s.w)}" height="${f1(s.h)}" rx="${f1(7 * u)}" fill="${show.frame[1]}" ${line(3 * u)}/><rect x="${f1(s.x - s.w / 2 + 5 * u)}" y="${f1(s.y - s.h + 5 * u)}" width="${f1(s.w - 10 * u)}" height="${f1(s.h - 10 * u)}" rx="${f1(5 * u)}" fill="#241a44"/>`).join('')}`, { wobble: false, grain: 0.2 }),
  };
}

// The box that only lets an instrument be heard, 100 units wide, foot at 0.
export const BOX = { vb: [-60, -112, 120, 120], body: painted(`<rect x="-46" y="-78" width="92" height="78" rx="8" fill="#ff6f91" ${line(3.4)}/><path d="M-12 -78H12V0H-12Z" fill="#ffe08a" ${line(2.4)}/><rect x="-53" y="-94" width="106" height="24" rx="7" fill="#ff8fab" ${line(3.4)}/><path d="M-12 -94H12V-70H-12Z" fill="#ffe9a8" ${line(2.4)}/><path d="M0 -94Q-34 -120 -36 -100Q-34 -88 0 -94Q34 -120 36 -100Q34 -88 0 -94Z" fill="#ffe08a" ${line(3)}/><circle cy="-36" r="25" fill="#fffaf0" ${line(3)}/><path d="M-6 -25V-50L10 -54V-29" fill="none" ${line(4.6)}/><ellipse cx="-11" cy="-25" rx="6.500" ry="5" fill="${INK}"/><ellipse cx="5" cy="-29" rx="6.500" ry="5" fill="${INK}"/>`, { wobble: false, grain: 0.2 }) };
