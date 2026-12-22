// Everything in Numbers that is painted in code: the launch meadow in three
// lights, the rockets, the big red button, planets and who lives there.
// Drawings follow engine/storybook.js: { vb, body }.

import { barnShape, hill, leafyTree } from '../../engine/scenery.js';
import { PALETTE as C, f1, flowerHead, ink, painted, rng } from '../../engine/storybook.js';

export const MOODS = ['day', 'sunset', 'night'];
// The sky from the meadow up to the stars, bottom first.
export const SKY = {
  day: ['#e9f8f2', '#9adcf8', '#4b9be6', '#3150ae', '#1c1c58', '#121036'],
  sunset: ['#ffe9b8', '#ffb99a', '#c883c4', '#5c4ba8', '#241f60', '#121036'],
  night: ['#8391d2', '#4c5bab', '#2c3a86', '#1f2766', '#171a4c', '#0f0e30'],
};
const GROUND = {
  day: { hills: ['#b9e2a4', '#9bd383', '#83c56c'], leaf: C.leaf },
  sunset: { hills: ['#d9cf8c', '#b9c26f', '#9bb25c'], leaf: ['#c3a94e', '#d9bb5f', '#a99344'] },
  night: { hills: ['#5f7fa6', '#4e7291', '#40647f'], leaf: ['#3f6f73', '#4b7f80', '#356066'] },
};

// The meadow around the launch pad. The sky above it stays empty: the real
// sky moves on its own while the rocket climbs.
export function meadow(L, mood) {
  const { w, h, pad, tall } = L, u = Math.sqrt(w * h) / 600, r = rng(41), G = GROUND[mood];
  const flecks = [G.leaf[0], G.leaf[2]];
  const far = pad.y - h * (tall ? 0.055 : 0.45), mid = pad.y - h * (tall ? 0.012 : 0.3);
  const barn = 104 * u, bx = tall ? w * 0.2 : w * 0.8, k = barn / 300;
  let out = hill(w, far, 16 * u, 1.4, G.hills[0], h);
  out += leafyTree(tall ? w * 0.72 : w * 0.62, far + 8 * u, 0.34 * u, r, G.leaf, flecks) + leafyTree(tall ? w * 0.8 : w * 0.67, far + 12 * u, 0.46 * u, r, G.leaf, flecks);
  out += `<g transform="translate(${f1(bx - barn / 2)},${f1(far + 6 * u - 250 * k)}) scale(${f1(k * 100) / 100})">${barnShape()}</g>`;
  out += hill(w, mid, 11 * u, 3.3, G.hills[1], h);
  out += leafyTree(w * (tall ? 0.985 : 0.985), mid + 26 * u, 0.62 * u, r, G.leaf, flecks);
  if (tall) out += leafyTree(-2 * u, mid + 24 * u, 0.58 * u, r, G.leaf, flecks);
  out += hill(w, pad.y + 8 * u, 5 * u, 5.1, G.hills[2], h);
  for (let i = 0; i < 46; i++) {
    const x = r() * w, y = pad.y + (24 + r() * (h - pad.y)) , s = (5 + r() * 5) * u;
    out += `<path d="M${f1(x)},${f1(y)} q${f1(-s * 0.4)},${f1(-s)} ${f1(-s * 0.7)},${f1(-s * 1.2)} M${f1(x)},${f1(y)} q0,${f1(-s)} 0,${f1(-s * 1.6)} M${f1(x)},${f1(y)} q${f1(s * 0.4)},${f1(-s)} ${f1(s * 0.7)},${f1(-s * 1.2)}" stroke="${G.leaf[2]}" stroke-width="${f1(2 * u)}" stroke-linecap="round" fill="none" opacity="0.75"/>`;
  }
  for (let i = 0; i < 15; i++) out += flowerHead(f1(r() * w), f1(pad.y + 30 * u + r() * (h - pad.y - 34 * u)), 3.6 * u, C.flowers[i % 5]);

  // The pad: a round striped platform with a gantry of lamps.
  const pw = Math.min(w * (tall ? 0.42 : 0.23), 230 * u), py = pad.y + 5 * u;
  let stripes = '';
  for (let i = -5; i < 6; i++) stripes += `<path d="M${f1(pad.x + i * pw * 0.2)},${f1(py)} l${f1(pw * 0.1)},0 l${f1(-10 * u)},${f1(17 * u)} l${f1(-pw * 0.1)},0 Z" fill="#ffc93a"/>`;
  out += `<ellipse cx="${f1(pad.x)}" cy="${f1(py + 21 * u)}" rx="${f1(pw * 1.02)}" ry="${f1(13 * u)}" fill="#33402f" opacity="0.2"/>
    <clipPath id="edge"><path d="M${f1(pad.x - pw)},${f1(py)} A${f1(pw)},${f1(10 * u)} 0 0 0 ${f1(pad.x + pw)},${f1(py)} V${f1(py + 14 * u)} A${f1(pw)},${f1(10 * u)} 0 0 1 ${f1(pad.x - pw)},${f1(py + 14 * u)} Z"/></clipPath>
    <path d="M${f1(pad.x - pw)},${f1(py)} A${f1(pw)},${f1(10 * u)} 0 0 0 ${f1(pad.x + pw)},${f1(py)} V${f1(py + 14 * u)} A${f1(pw)},${f1(10 * u)} 0 0 1 ${f1(pad.x - pw)},${f1(py + 14 * u)} Z" fill="#5d5670" ${ink(3)}/>
    <g clip-path="url(#edge)" transform="translate(0,${f1(5 * u)})">${stripes}</g>
    <ellipse cx="${f1(pad.x)}" cy="${f1(py)}" rx="${f1(pw)}" ry="${f1(10 * u)}" fill="#e8e2ee" ${ink(3)}/>
    <ellipse cx="${f1(pad.x)}" cy="${f1(py)}" rx="${f1(pw * 0.62)}" ry="${f1(5.6 * u)}" fill="#a9a1ba" ${ink(2, 0.4)}/>`;
  return { vb: [0, 0, w, h], body: painted(out) };
}

/* ---------------- the rocket ---------------- */

// Every part but the animals, the numbers and the face, which change.
export function rocketArt(p, paint) {
  const { W, fin, foot, nose, noseY, plateY, plate, H } = p, half = W / 2, edge = -foot + 6;
  const bulge = 10 + W * 0.02, tip = -H + 6;
  const body = `M${f1(-half * 0.86)},${edge} C${f1(-half - bulge)},${f1(edge - 60)} ${f1(-half - bulge)},${f1(noseY + 60)} ${f1(-half)},${f1(noseY)} L${f1(half)},${f1(noseY)} C${f1(half + bulge)},${f1(noseY + 60)} ${f1(half + bulge)},${f1(edge - 60)} ${f1(half * 0.86)},${edge} Z`;
  const dome = `M${f1(-half)},${f1(noseY)} C${f1(-half * 0.98)},${f1(noseY - nose * 0.62)} ${f1(-half * 0.42)},${f1(tip + nose * 0.06)} 0,${f1(tip)} C${f1(half * 0.42)},${f1(tip + nose * 0.06)} ${f1(half * 0.98)},${f1(noseY - nose * 0.62)} ${f1(half)},${f1(noseY)} Z`;
  const wing = s => `<path d="M${f1(s * half * 0.93)},${f1(edge - 150 - W * 0.18)} C${f1(s * (half + fin * 0.75))},${f1(edge - 110 - W * 0.1)} ${f1(s * (half + fin))},${f1(edge - 40)} ${f1(s * (half + fin * 0.94))},10 C${f1(s * (half + fin * 0.6))},-20 ${f1(s * (half * 1.02))},-34 ${f1(s * half * 0.8)},${edge} Z" fill="${paint.fin}" ${ink(5)}/>
    <path d="M${f1(s * (half + fin * 0.3))},${f1(edge - 92 - W * 0.08)} Q${f1(s * (half + fin * 0.82))},${f1(edge - 60)} ${f1(s * (half + fin * 0.8))},-14" stroke="#ffffff" stroke-width="7" stroke-linecap="round" fill="none" opacity="0.35"/>`;
  let rings = '';
  for (const { x, y } of p.windows) {
    rings += `<circle cx="${f1(x)}" cy="${f1(y + 3)}" r="46" fill="#3b2b4c" opacity="0.22"/><circle cx="${f1(x)}" cy="${f1(y)}" r="45" fill="#fff3dc" ${ink(4)}/><circle cx="${f1(x)}" cy="${f1(y)}" r="37" fill="#2b3a78" ${ink(3, 0.6)}/>
      <path d="M${f1(x - 27)},${f1(y - 8)} A28,28 0 0 1 ${f1(x - 4)},${f1(y - 28)}" stroke="#bcd6ff" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.8"/>`;
  }
  const pw = Math.min(W * 0.72, plate * 1.5), ph = plate - 18;
  const rivets = [-0.5, 0.5].map(k => `<circle cx="${f1(k * W * 0.86)}" cy="${f1(plateY)}" r="6" fill="#fff3dc" ${ink(2.5, 0.6)}/>`).join('');
  return {
    vb: [-p.wide / 2 - 16, -H - 34, p.wide + 32, H + 60],
    body: painted(`
      <path d="M${f1(-half * 0.5)},${edge - 6} L${f1(-half * 0.62)},4 Q0,16 ${f1(half * 0.62)},4 L${f1(half * 0.5)},${edge - 6} Z" fill="#7b7391" ${ink(5)}/>
      <path d="M${f1(-half * 0.55)},-13 Q0,0 ${f1(half * 0.55)},-13" stroke="#b9b2cb" stroke-width="7" fill="none" stroke-linecap="round"/>
      ${wing(-1)}${wing(1)}
      <path d="${body}" fill="${paint.body}" ${ink(5)}/>
      <clipPath id="hull"><path d="${body}"/></clipPath>
      <g clip-path="url(#hull)"><rect x="${f1(half * 0.72)}" y="${f1(-H)}" width="${f1(half)}" height="${f1(H)}" fill="${paint.dark}" opacity="0.55"/><rect x="${f1(-half * 0.93)}" y="${f1(-H)}" width="${f1(9 + W * 0.02)}" height="${f1(H)}" fill="#fff" opacity="0.4"/>
        <rect x="${f1(-W)}" y="${edge - 14}" width="${f1(W * 2)}" height="22" fill="${paint.dark}"/></g>
      ${rings}
      <rect x="${f1(-pw / 2)}" y="${f1(plateY - ph / 2)}" width="${f1(pw)}" height="${f1(ph)}" rx="${f1(ph * 0.42)}" fill="#fffaf0" ${ink(5)}/>${rivets}
      <path d="M0,${f1(tip + 8)} V${f1(tip - 14)}" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><circle cx="0" cy="${f1(tip - 20)}" r="13" fill="${paint.fin}" ${ink(4)}/>
      <path d="${dome}" fill="#fff0d6" ${ink(5)}/>
      <clipPath id="cap"><path d="${dome}"/></clipPath>
      <g clip-path="url(#cap)"><path d="M${f1(-half)},${f1(tip - 10)} H${f1(half)} V${f1(tip + nose * 0.24)} Q0,${f1(tip + nose * 0.34)} ${f1(-half)},${f1(tip + nose * 0.24)} Z" fill="${paint.body}" ${ink(4, 0.6)}/>
        <rect x="${f1(half * 0.74)}" y="${f1(-H)}" width="${f1(half)}" height="${f1(nose + 10)}" fill="#e4b98a" opacity="0.4"/></g>
      <path d="M${f1(-half - 4)},${f1(noseY)} H${f1(half + 4)}" stroke="#fff3dc" stroke-width="13" stroke-linecap="round"/><path d="M${f1(-half - 5)},${f1(noseY + 7)} H${f1(half + 5)}" ${ink(4, 0.6)}/>
    `),
  };
}

/* ---------------- the big red button ---------------- */

// `down` is the pressed picture. Drawn around (0, 0) with radius 100.
export function buttonArt(down) {
  const y = down ? 14 : -16;
  let stripes = '';
  for (let i = -5; i < 6; i++) stripes += `<path d="M${i * 46},20 h23 l-24,70 h-23 Z" fill="#ffc93a"/>`;
  return {
    vb: [-150, -110, 300, 220],
    body: painted(`
      <ellipse cx="0" cy="78" rx="138" ry="26" fill="#33402f" opacity="0.22"/>
      <clipPath id="base"><path d="M-132,14 V52 A132,42 0 0 0 132,52 V14 Z"/></clipPath>
      <path d="M-132,14 V52 A132,42 0 0 0 132,52 V14 Z" fill="#554d6b" ${ink(4)}/><g clip-path="url(#base)">${stripes}</g>
      <ellipse cx="0" cy="14" rx="132" ry="42" fill="#efe9f5" ${ink(4)}/>
      <path d="M-104,${y + 2} V14 A104,34 0 0 0 104,14 V${y + 2} Z" fill="#b52b2b" ${ink(4)}/>
      <ellipse cx="0" cy="${y}" rx="104" ry="${down ? 34 : 44}" fill="#f0403c" ${ink(4)}/>
      <ellipse cx="0" cy="${y - 5}" rx="88" ry="${down ? 25 : 34}" fill="#ff6a5c"/>
      <path d="M-70,${y - (down ? 12 : 20)} Q-44,${y - (down ? 24 : 35)} -14,${y - (down ? 25 : 37)}" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none" opacity="0.7"/>`),
  };
}

/* ---------------- out in space ---------------- */

function pattern(look, r) {
  const { kind, spot, low } = look;
  if (kind === 'holes') {
    return [[-48, -30, 17], [38, -52, 13], [58, 14, 19], [-22, 52, 21], [-66, 26, 10], [22, 74, 11], [6, -80, 9]]
      .map(([x, y, s]) => `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * 0.82}" fill="${spot}" opacity="0.75"/><path d="M${x - s * 0.8},${y + s * 0.3} a${s},${s * 0.8} 0 0 0 ${s * 1.6},0" stroke="#fff" stroke-width="3" fill="none" opacity="0.45"/>`).join('');
  }
  if (kind === 'swirl') {
    return [0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a})" d="M0,0 Q40,-52 104,-34 L104,8 Q50,-18 0,0 Z" fill="${spot}" opacity="0.62"/>`).join('');
  }
  if (kind === 'stripes') {
    return [-74, -40, -4, 34, 70].map((x, i) => `<path d="M${x},-110 q${i % 2 ? 22 : -20},52 0,108 q${i % 2 ? -20 : 22},56 0,110" stroke="${spot}" stroke-width="15" fill="none" opacity="0.6"/>`).join('');
  }
  if (kind === 'caps') {
    return `<path d="M-110,-56 Q-60,-34 -30,-58 Q0,-34 34,-60 Q66,-38 110,-58 V-120 H-110 Z M-110,74 Q-50,54 -12,78 Q34,56 110,76 V120 H-110 Z" fill="${spot}" opacity="0.92"/>`;
  }
  if (kind === 'icing') {
    let bits = '';
    for (let i = 0; i < 22; i++) {
      const a = r() * 6.28, d = 20 + r() * 66;
      bits += `<path transform="translate(${f1(Math.cos(a) * d)},${f1(Math.sin(a) * d - 10)}) rotate(${f1(r() * 180)})" d="M-6,0 H6" stroke="${['#fff', '#ffd93c', '#6fd3f5', '#9be36f'][i % 4]}" stroke-width="6" stroke-linecap="round"/>`;
    }
    return `<path d="M-104,-6 Q-84,34 -60,16 Q-40,56 -14,28 Q14,64 36,26 Q62,48 78,14 Q96,30 104,-8 Q92,-104 0,-106 Q-92,-104 -104,-6 Z" fill="${spot}" ${ink(2.5, 0.3)}/>${bits}`;
  }
  return `<path d="M-100,-30 Q0,-6 100,-34" stroke="${low}" stroke-width="16" fill="none" opacity="0.5"/><path d="M-96,28 Q0,54 96,24" stroke="${low}" stroke-width="12" fill="none" opacity="0.5"/>`;
}

// A planet with radius 100 around (0, 0).
export function planetArt(look) {
  const ring = look.kind === 'ring';
  const arc = up => `<path d="M-146,18 A150,40 -10 0 ${up ? 1 : 0} 146,-18" stroke="${look.spot}" stroke-width="19" fill="none" stroke-linecap="round"/><path d="M-146,18 A150,40 -10 0 ${up ? 1 : 0} 146,-18" stroke="#fff" stroke-width="5" fill="none" opacity="0.6"/>`;
  return {
    vb: [-165, -120, 330, 240],
    body: `<defs><radialGradient id="ball" cx="0.36" cy="0.3" r="0.85"><stop offset="0" stop-color="${look.top}"/><stop offset="1" stop-color="${look.low}"/></radialGradient><clipPath id="disc"><circle r="100"/></clipPath></defs>`
      + painted(`${ring ? arc(true) : ''}<circle r="100" fill="url(#ball)" ${ink(4)}/><g clip-path="url(#disc)">${pattern(look, rng(9))}<path d="M-20,98 A100,100 0 0 0 92,-40 A118,118 0 0 1 -20,98 Z" fill="#2c1a4a" opacity="0.2"/></g>${ring ? arc(false) : ''}`),
  };
}

// The same planet from close up: solid ground from `y` down.
export function surfaceArt(look, w, h, y, R, craters) {
  const u = Math.sqrt(w * h) / 600, r = rng(17);
  let bits = '';
  for (let i = 0; i < 24; i++) {
    const x = r() * w, at = y + 26 * u + r() * (h - y), s = (4 + r() * 11) * u;
    bits += `<ellipse cx="${f1(x)}" cy="${f1(at)}" rx="${f1(s * 1.5)}" ry="${f1(s * 0.55)}" fill="${look.kind === 'icing' ? ['#fff', '#ffd93c', '#6fd3f5', '#9be36f'][i % 4] : look.spot}" opacity="0.6"/>`;
  }
  const holes = craters.map(c => `<ellipse cx="${f1(c.x)}" cy="${f1(c.y)}" rx="${f1(c.r * 1.12)}" ry="${f1(c.r * 0.4)}" fill="${look.top}" ${ink(3, 0.5)}/><ellipse cx="${f1(c.x)}" cy="${f1(c.y + c.r * 0.02)}" rx="${f1(c.r * 0.88)}" ry="${f1(c.r * 0.27)}" fill="#3a2350" opacity="0.75"/>`).join('');
  return {
    vb: [0, 0, w, h],
    body: `<defs><linearGradient id="soil" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(y)}" x2="0" y2="${f1(h)}"><stop offset="0" stop-color="${look.top}"/><stop offset="1" stop-color="${look.low}"/></linearGradient></defs>`
      + painted(`<circle cx="${f1(w / 2)}" cy="${f1(y + R)}" r="${f1(R)}" fill="url(#soil)" ${ink(4)}/>${bits}${holes}`),
  };
}

const ALIENS = [['#8fe06a', '#5cb544'], ['#ff9fd0', '#e0669f'], ['#7fd8f5', '#3fa3d0']];
// Somebody small who lives in a crater: feet at (0, 0), 120 tall.
export function alienArt(i) {
  const [skin, dark] = ALIENS[i % 3], eyes = i % 3 === 0 ? [[0, -74, 19]] : i % 3 === 1 ? [[-17, -76, 13], [17, -76, 13]] : [[-25, -74, 10], [0, -82, 12], [25, -74, 10]];
  const horns = i % 3 === 0 ? [-18, 18] : i % 3 === 1 ? [0] : [-26, 26];
  return {
    vb: [-70, -140, 140, 150],
    body: painted(`
      ${horns.map(x => `<path d="M${x * 0.6},-100 Q${x},-116 ${x * 1.3},-122" stroke="${dark}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="${x * 1.3}" cy="-125" r="8" fill="#ffd93c" ${ink(2.5)}/>`).join('')}
      <path d="M-42,2 C-54,-54 -44,-106 0,-106 C44,-106 54,-54 42,2 Q0,10 -42,2 Z" fill="${skin}" ${ink(4)}/>
      <ellipse cx="0" cy="-22" rx="24" ry="20" fill="#fff" opacity="0.4"/>
      ${eyes.map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s}" fill="#fff" ${ink(3)}/><circle cx="${x + 2}" cy="${y + 1}" r="${s * 0.52}" fill="#33264d"/><circle cx="${x - s * 0.1}" cy="${y - s * 0.25}" r="${s * 0.2}" fill="#fff"/>`).join('')}
      <path d="M-17,-51 Q0,-30 17,-51 Z" fill="#7a2f4a" ${ink(3)}/>
      <circle cx="-31" cy="-55" r="6" fill="#ff8fab" opacity="0.6"/><circle cx="31" cy="-55" r="6" fill="#ff8fab" opacity="0.6"/>`),
  };
}

export const UFO = {
  vb: [-100, -80, 200, 130],
  body: painted(`
    <path d="M-44,-14 A44,52 0 0 1 44,-14 Z" fill="#c8f1ff" fill-opacity="0.85" ${ink(4)}/>
    <path d="M-19,-14 C-26,-52 26,-52 19,-14 Z" fill="#8fe06a" ${ink(3)}/><circle cx="-7" cy="-34" r="6" fill="#fff"/><circle cx="7" cy="-34" r="6" fill="#fff"/><circle cx="-6" cy="-33" r="3" fill="#33264d"/><circle cx="8" cy="-33" r="3" fill="#33264d"/><path d="M-6,-24 q6,6 12,0" stroke="#33264d" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="2" rx="90" ry="25" fill="#b58df0" ${ink(4)}/><ellipse cx="0" cy="-6" rx="70" ry="13" fill="#d9c2ff"/>
    ${[-58, -20, 20, 58].map((x, i) => `<circle cx="${x}" cy="${i % 3 ? 12 : 7}" r="7" fill="${i % 2 ? '#ffd93c' : '#ff7db0'}" ${ink(2.5)}/>`).join('')}`),
};

export const STAR = {
  vb: [-60, -60, 120, 120],
  body: painted(`<path d="M0,-52 L15,-18 L51,-15 L24,9 L32,45 L0,26 L-32,45 L-24,9 L-51,-15 L-15,-18 Z" fill="#ffd93c" ${ink(4)}/><path d="M-9,-22 L0,-42 L7,-22" stroke="#fff6c0" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="-11" cy="-1" r="4.5" fill="#5a3a22"/><circle cx="11" cy="-1" r="4.5" fill="#5a3a22"/><path d="M-9,9 Q0,20 9,9" stroke="#5a3a22" stroke-width="4" fill="none" stroke-linecap="round"/>`),
};

export const CLOUD = {
  vb: [-150, -90, 300, 170],
  body: painted(`<g fill="#ffffff"><circle cx="-78" cy="18" r="46"/><circle cx="-26" cy="-22" r="58"/><circle cx="44" cy="-14" r="54"/><circle cx="92" cy="22" r="42"/><rect x="-104" y="10" width="222" height="54" rx="27"/></g>
    <path d="M-100,44 Q-40,66 10,50 T110,44" stroke="#c9dff0" stroke-width="13" fill="none" stroke-linecap="round" opacity="0.8"/>`, { grain: false }),
};
