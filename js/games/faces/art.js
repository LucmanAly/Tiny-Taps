// The theatre, drawn in code: a painted backdrop, folds of cloth, a wooden
// stage with footlights, the curtain that closes, and the frames.

import { f1, painted, rng } from '../../engine/storybook.js';
import { WIDE } from './face.js';
import { INK } from './pen.js';

const line = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

// Folds of hanging cloth, from x to x + w. The hem is wavy.
function folds(x, y, w, h, [mid, dark, light], n, u, hem = 1) {
  let edge = `M${x} ${y}`;
  const k = w / n;
  let body = '';
  edge += `V${f1(y + h)}`;
  for (let i = 0; i < n; i++) edge += `Q${f1(x + (i + 0.5) * k)} ${f1(y + h + 11 * u * hem)} ${f1(x + (i + 1) * k)} ${f1(y + h)}`;
  edge += `V${y}Z`;
  for (let i = 0; i < n; i++) {
    const a = x + i * k;
    body += `<path d="M${f1(a + k * 0.62)} ${y}Q${f1(a + k * 0.72)} ${f1(y + h * 0.5)} ${f1(a + k * 0.64)} ${f1(y + h + 5 * u * hem)}L${f1(a + k)} ${f1(y + h)}V${y}Z" fill="${dark}" opacity=".62"/><path d="M${f1(a + k * 0.3)} ${y}Q${f1(a + k * 0.2)} ${f1(y + h * 0.5)} ${f1(a + k * 0.3)} ${f1(y + h)}" stroke="${light}" stroke-width="${f1(k * 0.13)}" fill="none" opacity=".75" stroke-linecap="round"/>`;
  }
  return `<path d="${edge}" fill="${mid}"/>${body}<path d="${edge}" fill="none" ${line(2.6 * u)}/>`;
}
const scallops = (x, y, w, n, r, color, u) => Array.from({ length: n }, (_, i) => `<path d="M${f1(x + i * w / n)} ${y}V${f1(y + r)}Q${f1(x + (i + 0.5) * w / n)} ${f1(y + r * 2.3)} ${f1(x + (i + 1) * w / n)} ${f1(y + r)}V${y}Z" fill="${color}" ${line(2.4 * u)}/>`).join('');

// What hangs behind the stage in each theatre.
function scenery(show, L, base) {
  const { w, h, u } = L, r = rng(9), at = () => `${f1(r() * w)} ${f1(h * 0.06 + r() * base * 0.8)}`;
  if (show.id === 'grand') return Array.from({ length: 26 }, () => { const s = f1((4 + r() * 6) * u); return `<path transform="translate(${at()})" d="M0 -${s}L${f1(s * 0.28)} -${f1(s * 0.28)}L${s} 0L${f1(s * 0.28)} ${f1(s * 0.28)}L0 ${s}L-${f1(s * 0.28)} ${f1(s * 0.28)}L-${s} 0L-${f1(s * 0.28)} -${f1(s * 0.28)}Z" fill="#ffe39a" opacity="${f1(0.35 + r() * 0.5)}"/>`; }).join('');
  if (show.id === 'circus') {
    const n = L.tall ? 9 : 15, flags = ['#f0453a', '#ffd54a', '#5fc25a', '#ff8fc4', '#ffffff'], row = (y0, drop) => { let out = `<path d="M0 ${y0}Q${w / 2} ${y0 + drop * 2} ${w} ${y0}" fill="none" ${line(2.4 * u)}/>`; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, y = y0 + drop * 4 * k * (1 - k), s = w / n * 0.36; out += `<path d="M${f1(k * w - s)} ${f1(y)}H${f1(k * w + s)}L${f1(k * w)} ${f1(y + s * 1.9)}Z" fill="${flags[i % 5]}" ${line(2 * u)}/>`; } return out; };
    return row(h * 0.13, h * 0.05) + row(h * 0.3, h * 0.045);
  }
  if (show.id === 'candy') return Array.from({ length: 13 }, (_, i) => { const s = f1((13 + r() * 13) * u), c = ['#ffffff', '#fff2a8', '#c9f3ee', '#ffb3d3'][i % 4]; return `<g transform="translate(${at()}) rotate(${f1(r() * 80 - 40)})" opacity=".85"><path d="M${s} 0L${f1(s * 1.8)} -${f1(s * 0.6)}V${f1(s * 0.6)}ZM-${s} 0L-${f1(s * 1.8)} -${f1(s * 0.6)}V${f1(s * 0.6)}Z" fill="${c}"/><circle r="${s}" fill="${c}"/><path d="M-${f1(s * 0.7)} ${f1(s * 0.2)}Q0 -${f1(s * 0.9)} ${f1(s * 0.7)} -${f1(s * 0.2)}M-${f1(s * 0.5)} ${f1(s * 0.62)}Q${f1(s * 0.2)} -${f1(s * 0.1)} ${f1(s * 0.9)} ${f1(s * 0.3)}" stroke="#ff6fa8" stroke-width="${f1(s * 0.22)}" fill="none" stroke-linecap="round"/></g>`; }).join('');
  const moon = [w * 0.82, h * (L.tall ? 0.2 : 0.3), 34 * u];
  return Array.from({ length: 60 }, () => `<circle cx="${f1(r() * w)}" cy="${f1(r() * base)}" r="${f1((0.8 + r() * 2) * u)}" fill="#fff" opacity="${f1(0.4 + r() * 0.6)}"/>`).join('')
    + `<circle cx="${moon[0]}" cy="${moon[1]}" r="${moon[2]}" fill="#fff3b8"/><circle cx="${moon[0] - moon[2] * 0.4}" cy="${moon[1] - moon[2] * 0.24}" r="${moon[2] * 0.95}" fill="${show.back[0]}" opacity=".88"/>`;
}

// The empty theatre: [0, 0, w, h] is the screen.
export function theatreArt(show, L) {
  const { w, h, u, tall, floor, pad } = L, base = floor - (tall ? 34 : 46) * u, front = tall ? floor + 26 * u : h + 9, side = (tall ? 27 : 34) * u, top = pad.top + (tall ? 14 : 8) * u;
  let boards = '';
  for (let i = -7; i <= 7; i++) boards += `<path d="M${f1(w / 2 + i * w * 0.075)} ${f1(base)}L${f1(w / 2 + i * w * 0.12)} ${f1(front)}" stroke="${show.floor[1]}" stroke-width="${f1(2.6 * u)}" opacity=".7"/>`;
  const n = Math.round(w / (tall ? 48 * u : 62 * u));
  return {
    vb: [0, 0, w, h],
    body: painted(`
      <linearGradient id="fcB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${show.back[0]}"/><stop offset="1" stop-color="${show.back[1]}"/></linearGradient>
      <linearGradient id="fcP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2553"/><stop offset="1" stop-color="#241536"/></linearGradient>
      <rect width="${w}" height="${h}" fill="url(#fcB)"/>
      ${scenery(show, L, base)}
      <rect x="-9" y="${f1(base)}" width="${w + 18}" height="${f1(front - base)}" fill="${show.floor[0]}" ${line(3 * u)}/>${boards}
      ${folds(-12 * u, -9, side + 12 * u, base + 26 * u, show.cloth, 2, u)}${folds(w - side, -9, side + 12 * u, base + 26 * u, show.cloth, 2, u)}
      ${tall ? `<rect y="${f1(front)}" width="${w}" height="${f1(h - front + 9)}" fill="url(#fcP)"/><rect x="-9" y="${f1(front - 4 * u)}" width="${w + 18}" height="${f1(17 * u)}" fill="${show.floor[1]}" ${line(3 * u)}/><rect x="-9" y="${f1(front + 3 * u)}" width="${w + 18}" height="${f1(3 * u)}" fill="${show.trim}"/>` : ''}
      <rect x="-9" y="-9" width="${w + 18}" height="${f1(top + 9)}" fill="${show.cloth[1]}"/>
      ${scallops(-6, top - 8 * u, w + 12, n, 13 * u, show.cloth[0], u)}
      <rect x="-9" y="${f1(top - 13 * u)}" width="${w + 18}" height="${f1(7 * u)}" fill="${show.trim}" ${line(2 * u)}/>`, { wobble: false, grain: 0.2 }),
  };
}

// One half of the curtain; the other is its mirror image.
export function curtainArt(show, L) {
  const { w, h, u } = L, half = w / 2 + 14 * u;
  return {
    vb: [0, 0, half, h],
    body: painted(`${folds(-8, -12, half + 6, h + 40, show.cloth, 5, u, 0)}
      <rect x="${f1(half - 15 * u)}" y="-9" width="${f1(8 * u)}" height="${h + 18}" fill="${show.trim}" ${line(2 * u)}/>
      ${Array.from({ length: 11 }, (_, i) => { const x = half * (0.14 + (i % 3) * 0.29), y = h * (0.06 + i * 0.09), s = f1(21 * u); return `<path transform="translate(${f1(x)} ${f1(y)})" d="M0 -${s}L${f1(s * 0.3)} -${f1(s * 0.3)}L${s} 0L${f1(s * 0.3)} ${f1(s * 0.3)}L0 ${s}L-${f1(s * 0.3)} ${f1(s * 0.3)}L-${s} 0L-${f1(s * 0.3)} -${f1(s * 0.3)}Z" fill="${show.trim}" opacity=".9"/>`; }).join('')}`, { wobble: false, grain: 0.24 }),
  };
}

// Beams of light that turn slowly behind the star.
export function beams(g, show, x, y, r, turn, strong = 1) {
  g.save();
  g.globalAlpha = 0.34 * strong; g.fillStyle = show.ray;
  g.beginPath();
  for (let i = 0; i < 12; i++) { const a = turn + i / 12 * 6.2832; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a + 0.25) * r, y + Math.sin(a + 0.25) * r); g.closePath(); }
  g.fill();
  g.restore();
}

// Two steps for the party, so that everybody can be seen.
export function drawSteps(g, L, show, y, low, back = 0) {
  const { u } = L, w = L.w * (1 - back * 0.1);
  g.save(); g.translate(L.w * back * 0.05, 0);
  g.fillStyle = show.cloth[1]; g.strokeStyle = INK; g.lineWidth = 3 * u; g.beginPath(); g.rect(w * 0.03, y, w * 0.94, low - y); g.fill(); g.stroke();
  g.fillStyle = show.cloth[0]; g.beginPath(); for (let i = 0; i < 8; i++) { const a = w * (0.03 + 0.94 * i / 8); g.rect(a, y + 12 * u, w * 0.94 / 16, low - y - 12 * u); } g.fill();
  g.fillStyle = show.trim; g.beginPath(); g.rect(w * 0.015, y - 5 * u, w * 0.97, 16 * u); g.fill(); g.stroke();
  g.restore();
}

// The row of lights along the edge of the stage. `lit(i, n)` is how bright each is.
export function footlights(g, L, show, lit) {
  if (!L.tall) return;
  const n = 9, y = L.floor + 26 * L.u, { u } = L;
  for (let i = 0; i < n; i++) {
    const x = L.w * (i + 0.5) / n, on = lit(i, n);
    if (on > 0.05) { g.globalAlpha = 0.3 * on; g.fillStyle = show.bulbs; g.beginPath(); g.arc(x, y - 7 * u, 17 * u, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = on > 0.4 ? show.bulbs : '#d9b98a'; g.strokeStyle = INK; g.lineWidth = 2.4 * u;
    g.beginPath(); g.arc(x, y - 7 * u, 7.5 * u, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#6b5a8a'; g.beginPath(); g.rect(x - 6 * u, y - 1.5 * u, 12 * u, 6 * u); g.fill(); g.stroke();
  }
}

// A golden frame with a face in it, or a pale place where one will hang.
export function drawFrame(g, L, { x, y, s }, picture, jolt = 0, time = 0) {
  const { u } = L, r = s * 0.5;
  g.save(); g.translate(x, y); g.rotate(jolt * Math.sin(time * 34) * 0.16); g.scale(1 + jolt * 0.16, 1 + jolt * 0.16);
  const box = (q, k) => { g.beginPath(); if (g.roundRect) g.roundRect(-q, -q, q * 2, q * 2, k); else g.rect(-q, -q, q * 2, q * 2); };
  box(r, 10 * u); g.fillStyle = picture ? '#ffcf4a' : 'rgba(255, 255, 255, 0.28)'; g.fill();
  g.lineWidth = 2.6 * u; g.strokeStyle = picture ? INK : 'rgba(255, 255, 255, 0.6)'; if (!picture) g.setLineDash([5 * u, 5 * u]); g.stroke(); g.setLineDash([]);
  if (picture) {
    box(r - 5 * u, 7 * u); g.fillStyle = '#eaf6ff'; g.fill(); g.stroke();
    g.save(); box(r - 6 * u, 7 * u); g.clip(); const h = s * 1.06; g.drawImage(picture, -h * WIDE / 2, -h * 0.55, h * WIDE, h); g.restore();
  }
  g.restore();
}

// The poster: whose face it has to be. What is already right gets a tick of light.
export function drawPoster(g, L, picture, k, jolt, time) {
  const { x, y, w, h } = L.poster, { u } = L;
  if (k <= 0) return;
  g.save(); g.translate(x, y - (1 - k) * h * 1.6); g.rotate(-0.05 + Math.sin(time * 1.7) * 0.02 + jolt * Math.sin(time * 30) * 0.12); g.scale(1 + jolt * 0.12, 1 + jolt * 0.12);
  g.fillStyle = 'rgba(40, 20, 60, 0.28)'; g.fillRect(-w / 2 + 4 * u, -h / 2 + 5 * u, w, h);
  g.fillStyle = '#fff8e4'; g.strokeStyle = INK; g.lineWidth = 3 * u; g.fillRect(-w / 2, -h / 2, w, h); g.strokeRect(-w / 2, -h / 2, w, h);
  g.strokeStyle = '#f0b429'; g.lineWidth = 3.4 * u; g.strokeRect(-w / 2 + 6 * u, -h / 2 + 6 * u, w - 12 * u, h - 12 * u);
  const q = Math.min(h * 0.95, w * 1.02 / WIDE); g.drawImage(picture, -q * WIDE / 2, -q * 0.485, q * WIDE, q);
  g.fillStyle = '#f0453a'; g.strokeStyle = INK; g.lineWidth = 2.4 * u; g.beginPath(); g.arc(0, -h / 2 + 2 * u, 6 * u, 0, 7); g.fill(); g.stroke();
  g.restore();
}
