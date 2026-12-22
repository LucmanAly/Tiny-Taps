// Everything that can be stuck on a face. A part is drawn around (0, 0) in face
// units; `at` is where it belongs on the 200 by 220 face and `w` is roughly how
// wide it is. Saved faces name these ids and places: never rename or move one.
//
// `s` says how the face feels right now: look [x, y], blink, open (the mouth),
// pop (eyes on springs), react (1 just after a touch, fading), t (seconds).

import { createPen, INK } from './pen.js';

const still = { look: [0.2, 0.15], blink: 0, open: 0, pop: 0, react: 0, t: 0, skin: '#ffdcbf', shade: '#e8a97e' };
export const feeling = (more = {}) => ({ ...still, ...more });

const STAR = 'M0 -18 L5 -6 L18 -5 L8 3 L11 16 L0 9 L-11 16 L-8 3 L-18 -5 L-5 -6 Z';

// One eyeball. Popped out, it hangs in front of the face on a spring.
function ball(p, s, x, y, r, { pupil = r * 0.48, iris = null, lid = null, shape = null, fill = '#ffffff', draw = null } = {}) {
  const out = s.pop, ox = x * (1 + out * 0.42), oy = y - out * 8, k = 1 + out * 0.42;
  if (out > 0.04) {
    let d = `M${x} ${y}`;
    for (let i = 1; i <= 7; i++) d += ` L${(x + (ox - x) * i / 7 + (i % 2 ? 7 : -7)).toFixed(0)} ${(y + (oy - y) * i / 7 + i * 2 * out).toFixed(0)}`;
    p.stroke(d, INK, 6.5); p.stroke(d, '#cfd6e8', 3);
  }
  p.push(ox, oy + out * 12, 0, k, k * Math.max(0.08, 1 - s.blink));
  if (shape) p.path(shape, fill); else p.ell(0, 0, r, r, fill);
  if (draw) draw(p);
  else {
    const lx = s.look[0] * (r - pupil) * 0.72, ly = s.look[1] * (r - pupil) * 0.72;
    if (iris) p.ell(lx, ly, pupil * 1.75, pupil * 1.75, iris, INK, 1.6);
    p.ell(lx, ly, pupil, pupil, INK, null, 0);
    p.ell(lx + pupil * 0.34, ly - pupil * 0.38, pupil * 0.34, pupil * 0.34, '#ffffff', null, 0);
  }
  if (lid) p.path(`M${-r - 1} ${lid.low} C${-r} ${-r * 1.45} ${r} ${-r * 1.45} ${r + 1} ${lid.low} Z`, lid.color);
  p.pop();
}
const pair = (p, s, apart, r, more) => { ball(p, s, -apart, 0, r, more); ball(p, s, apart, 0, r, more); };

// A wide open mouth, `w` across and `h` deep, with whatever teeth it has.
function gape(p, w, h, { teeth = 0, tongue = true, lips = null, fangs = false, two = false, flat = false } = {}) {
  const x = w / 2, d = `M${-x} ${-h * 0.32} C${-x} ${-h * 0.62} ${x} ${-h * 0.62} ${x} ${-h * 0.32} C${x * 1.02} ${h * 0.3} ${x * 0.6} ${h * 0.7} 0 ${h * 0.7} C${-x * 0.6} ${h * 0.7} ${-x * 1.02} ${h * 0.3} ${-x} ${-h * 0.32} Z`;
  p.push(0, Math.max(0, h - 26) * 0.24);
  if (lips) p.path(d, lips, INK, 3 + 13);
  if (lips) p.path(d, lips, lips, 10);
  p.path(d, '#7a2a3a');
  p.g.save();
  p.lay(d); p.g.clip();
  if (tongue) p.ell(0, h * 0.62, w * 0.34, h * 0.36, '#ff8fa3', '#d9607c', 2);
  if (teeth) {
    const rows = flat ? [[-h * 0.56, h * 0.3], [h * 0.42, h * 0.4]] : [[-h * 0.6, h * 0.3 + 5]];
    for (const [y, high] of rows) for (let i = 0; i < teeth; i++) p.path(`M${-x + i * w / teeth + 1} ${y} H${-x + (i + 1) * w / teeth - 1} V${y + high} H${-x + i * w / teeth + 1} Z`, '#ffffff', '#cfc5e4', 1.8);
  }
  if (fangs) for (const q of [-0.3, 0.3]) p.path(`M${q * w - 7} ${-h * 0.6} H${q * w + 7} L${q * w} ${-h * 0.1 + 7} Z`, '#ffffff', INK, 2);
  if (two) for (const q of [-1, 1]) p.path(`M${q > 0 ? 0.5 : -14} ${-h * 0.6} H${q > 0 ? 14 : -0.5} V${-h * 0.2 + 9} Q${q * 7} ${-h * 0.2 + 13} ${q > 0 ? 0.5 : -14} ${-h * 0.2 + 9} Z`, '#ffffff', INK, 2);
  p.g.restore();
  p.path(d, null, INK, 3);
  p.pop();
}
const smile = p => p.stroke('M-30 -6 Q0 24 30 -6', INK, 6);
// At rest every mouth has its own picture; laughing, eating and singing open it.
const mouth = (rest, open) => (p, s) => { if (s.open > 0.14) gape(p, (open.w || 58) * (0.86 + Math.min(1.7, s.open) * 0.24) * (s.round ? 0.62 : 1), 16 + s.open * 40, open); else rest(p, s); };

const dots = (p, list) => list.forEach(([x, y, r, c]) => p.ell(x, y, r, r, c, null, 0));
const hop = s => Math.abs(Math.sin(s.react * 9)) * s.react * 26;

export const PARTS = [
  /* ---- eyes ---- */
  { id: 'eyes-round', kind: 'eyes', at: [100, 92], w: 84, draw: (p, s) => pair(p, s, 26, 15) },
  { id: 'eyes-googly', kind: 'eyes', at: [100, 92], w: 96, draw(p, s) { const j = q => ({ ...s, look: [Math.cos(s.t * 5 * q + q) * 0.6 + s.look[0] * 0.6, Math.sin(s.t * 6.4 + q * 2) * 0.6 + s.look[1] * 0.6 + 0.2] }); ball(p, j(1), -27, 0, 20, { pupil: 9 }); ball(p, j(-1.3), 27, 0, 20, { pupil: 9 }); } },
  { id: 'eyes-sleepy', kind: 'eyes', at: [100, 92], w: 84, draw: (p, s) => pair(p, s, 26, 15, { lid: { low: s.pop > 0.1 || s.open > 0.5 ? -9 : 0, color: '#b98aef' } }) },
  { id: 'eyes-cyclops', kind: 'eyes', at: [100, 88], w: 64, draw: (p, s) => ball(p, s, 0, 0, 30, { pupil: 9, iris: '#4db84d' }) },
  { id: 'eyes-stars', kind: 'eyes', at: [100, 92], w: 90, draw: (p, s) => pair(p, s, 26, 18, { shape: STAR, fill: '#ffd54a', pupil: 5 }) },
  { id: 'eyes-three', kind: 'eyes', at: [100, 88], w: 104, draw(p, s) {
    const sway = q => Math.sin(s.t * 2.2 + q) * 4;
    [[-36, 0], [0, -20], [36, 0]].forEach(([x, y], i) => { p.stroke(`M${x * 0.5} 26 Q${x * 0.6} 10 ${x + sway(i)} ${y}`, INK, 13); p.stroke(`M${x * 0.5} 26 Q${x * 0.6} 10 ${x + sway(i)} ${y}`, '#8fdc6e', 7.5); });
    [[-36, 0], [0, -20], [36, 0]].forEach(([x, y], i) => ball(p, s, x + sway(i), y, 15, { iris: ['#f0853a', '#3d9bf0', '#c24de0'][i], pupil: 5 }));
  } },
  { id: 'eyes-hearts', kind: 'eyes', at: [100, 92], w: 92, draw(p, s) { const b = { ...s, pop: Math.max(s.pop, (Math.sin(s.t * 7) * 0.5 + 0.5) * 0.16) }; pair(p, b, 27, 18, { shape: 'M0 20 C-34 -3 -20 -27 0 -12 C20 -27 34 -3 0 20 Z', fill: '#f2435f', pupil: 5 }); } },
  { id: 'eyes-spiral', kind: 'eyes', at: [100, 92], w: 92, draw: (p, s) => pair(p, s, 27, 20, { draw(q) {
    const pts = Array.from({ length: 34 }, (_, i) => { const a = i * 0.42 + s.t * 7, r = i * 0.5; return [Math.cos(a) * r, Math.sin(a) * r]; });
    q.poly(pts, null, '#7b4bd0', 3.4, 1, false);
  } }) },
  { id: 'eyes-lashes', kind: 'eyes', at: [100, 92], w: 96, draw(p, s) {
    pair(p, s, 27, 17, { iris: '#3d9bf0', pupil: 6, lid: { low: -8, color: '#ff9fce' } });
    if (s.blink < 0.5 && s.pop < 0.1) for (const x of [-1, 1]) for (const [a, b] of [[10, -14], [16, -7], [3, -18]]) p.stroke(`M${x * (27 + a)} ${b} L${x * (27 + a * 1.75)} ${b * 1.5 - 2}`, INK, 3.4);
  } },

  /* ---- noses ---- */
  { id: 'nose-button', kind: 'nose', at: [100, 120], w: 24, draw(p) { p.ell(0, 0, 12, 9, '#ff9fb2'); p.ell(-3, -3, 3, 2.4, '#ffffff', null, 0, 0.8); } },
  { id: 'nose-clown', kind: 'nose', at: [100, 120], w: 34, draw(p, s) { const r = 17 + s.react * 9; p.ell(0, 0, r, r, '#f0453a'); p.ell(-r * 0.35, -r * 0.38, r * 0.27, r * 0.22, '#ffffff', null, 0, 0.85); } },
  { id: 'nose-carrot', kind: 'nose', at: [104, 120], w: 46, draw(p, s) { const l = 32 + s.react * 40; p.path(`M-14 -12 Q${l * 0.6} -8 ${l} 0 Q${l * 0.6} 8 -14 12 Q-20 0 -14 -12 Z`, '#ff8c2e'); for (const q of [0.05, 0.36, 0.62]) p.stroke(`M${l * q} ${-7 + q * 7} V${-1}`, '#cf5f06', 2.2); p.path('M-15 -4 L-26 -12 L-22 -2 L-30 2 L-21 5 L-22 13 L-14 5 Z', '#5fc25a', INK, 2.4); } },
  { id: 'nose-pig', kind: 'nose', at: [100, 122], w: 40, draw(p, s) { const q = 1 + s.react * 0.5; p.ell(0, 0, 21 * q, 14 * q, '#ffb6c8'); for (const x of [-8, 8]) p.ell(x * q, 0, 3.8 * q, 6 * q, '#a34a68', null, 0); } },
  { id: 'nose-trunk', kind: 'nose', at: [100, 120], w: 60, draw(p, s) {
    const up = s.react, a = Math.sin(s.t * 1.8) * 0.16, pts = [];
    let x = 0, y = -8, dir = 1.45 + a;
    for (let i = 0; i <= 14; i++) { pts.push([x, y, 15 - i * 0.55]); dir -= (0.05 + i * 0.022) * (1 + up * 1.5) + a * 0.04; x += Math.cos(dir) * 7.4; y += Math.sin(dir) * 7.4; }
    const side = (q, k) => pts.map(([px, py, r], i) => { const [nx, ny] = i < 14 ? [pts[i + 1][0] - px, pts[i + 1][1] - py] : [px - pts[i - 1][0], py - pts[i - 1][1]], l = Math.hypot(nx, ny) || 1; return [px - ny / l * r * q * k, py + nx / l * r * q * k]; });
    p.poly([...side(1, 1), ...side(-1, 1).reverse()], '#a9aed0');
    const l = side(1, 0.8), r = side(-1, 0.8);
    for (let i = 3; i < 14; i += 2) p.poly([l[i], r[i]], null, '#7c81ad', 2, 1, false);
    p.ell(pts[14][0], pts[14][1], 8.5, 8, '#f3b5c6');
  } },
  { id: 'nose-beak', kind: 'nose', at: [100, 122], w: 64, draw(p, s) { const o = s.react * 12 + (s.open > 0.3 ? 5 : 0); p.path(`M-24 ${3 + o * 0.3} Q0 ${22 + o * 1.5} 24 ${3 + o * 0.3} Q0 ${6 + o * 0.4} -24 ${3 + o * 0.3} Z`, '#f09a1e'); p.path(`M-32 ${4 - o * 0.2} Q-22 ${-22 - o * 0.5} 0 ${-22 - o * 0.5} Q22 ${-22 - o * 0.5} 32 ${4 - o * 0.2} Q0 ${14 - o * 0.4} -32 ${4 - o * 0.2} Z`, '#ffc23a'); for (const x of [-6, 6]) p.ell(x, -11 - o * 0.4, 2.2, 3.2, INK, null, 0); } },
  { id: 'nose-flower', kind: 'nose', at: [100, 120], w: 50, draw(p, s) { p.push(0, 0, s.react * 12 + Math.sin(s.t * 1.5) * 0.12, 1 + s.react * 0.35); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; p.ell(Math.cos(a) * 14, Math.sin(a) * 14, 9.5, 8, '#ff8fc4', INK, 2.6, 1, a); } p.ell(0, 0, 9.5, 9.5, '#ffd54a'); p.pop(); } },
  { id: 'nose-banana', kind: 'nose', at: [100, 122], w: 60, draw(p, s) { p.push(0, 0, -0.12 + Math.sin(s.react * 20) * s.react * 0.5); p.path('M-30 -14 C-24 16 18 22 34 -10 L28 -15 C14 2 -10 2 -22 -18 Z', '#ffdf4a'); p.path('M34 -10 L28 -15 L31 -22 L37 -18 Z', '#8a6a2a', INK, 2.4); p.stroke('M-24 -8 C-14 8 12 10 27 -8', '#d9a92a', 2.4); p.pop(); } },

  /* ---- mouths ---- */
  { id: 'mouth-smile', kind: 'mouth', at: [100, 154], w: 62, draw: mouth(smile, {}) },
  { id: 'mouth-open', kind: 'mouth', at: [100, 156], w: 34, draw: (p, s) => gape(p, 32 + s.open * 26, 34 + s.open * 30) },
  { id: 'mouth-grin', kind: 'mouth', at: [100, 154], w: 70, draw: mouth(p => { p.path('M-34 -10 Q0 38 34 -10 Q0 -2 -34 -10 Z', '#7a2a3a'); p.path('M-29 -7 Q0 0 29 -7 L23 2 Q0 9 -23 2 Z', '#ffffff', '#cfc5e4', 1.6); p.stroke('M-10 -4 V5 M10 -4 V5 M0 -3 V6', '#cfc5e4', 1.8); }, { teeth: 6, w: 66 }) },
  { id: 'mouth-tongue', kind: 'mouth', at: [100, 154], w: 62, draw(p, s) { const l = 22 + s.react * 34 + s.open * 14; if (s.open > 0.14) gape(p, 60, 18 + s.open * 34, { tongue: false }); else smile(p); const w = Math.sin(s.t * 22) * s.react * 6; p.path(`M0 ${6 + s.open * 14} Q${2 + w} ${l + 14} ${13 + w} ${l + 14} Q${25 + w} ${l + 14} 24 ${3 + s.open * 14} Z`, '#ff8fa3'); p.stroke(`M12 ${10 + s.open * 14} L${12 + w * 0.8} ${l + 3}`, '#d9607c', 2.4); } },
  { id: 'mouth-fangs', kind: 'mouth', at: [100, 154], w: 70, draw: mouth(p => { smile(p); for (const x of [-15, 15]) p.path(`M${x - 6} 6 L${x + 6} 6 L${x} 21 Z`, '#ffffff', INK, 2.6); }, { fangs: true, w: 66 }) },
  { id: 'mouth-lips', kind: 'mouth', at: [100, 154], w: 66, draw: mouth(p => { p.path('M-34 -2 C-20 -20 -8 -18 0 -10 C8 -18 20 -20 34 -2 C20 24 -20 24 -34 -2 Z', '#f2435f'); p.stroke('M-30 -1 C-14 4 14 4 30 -1', '#a81f3c', 3.4); p.ell(-13, 9, 7, 2.6, '#ffffff', null, 0, 0.55, 0.3); }, { lips: '#f2435f', w: 48 }) },
  { id: 'mouth-beaver', kind: 'mouth', at: [100, 152], w: 62, draw: mouth(p => { p.path('M-12 4 H0 V25 Q-6 29 -12 25 Z', '#ffffff', INK, 2.6); p.path('M0 4 H12 V25 Q6 29 0 25 Z', '#ffffff', INK, 2.6); smile(p); }, { two: true }) },
  { id: 'mouth-grill', kind: 'mouth', at: [100, 154], w: 72, draw(p, s) { const h = 12 + s.open * 17; p.path(`M-34 ${-h} H34 Q38 ${-h} 38 ${-h + 4} V${h - 4} Q38 ${h} 34 ${h} H-34 Q-38 ${h} -38 ${h - 4} V${-h + 4} Q-38 ${-h} -34 ${-h} Z`, '#5f6f94'); for (let i = 0; i < 5; i++) { const lit = (Math.sin(s.t * 9 + i * 1.3) * 0.5 + 0.5) * (s.open > 0.1 ? 1 : 0.4); p.path(`M${-30 + i * 13} ${-h + 5} H${-22 + i * 13} V${h - 5} H${-30 + i * 13} Z`, lit > 0.5 ? '#ffe66a' : '#ffb53a', INK, 2); } } },

  /* ---- hats ---- */
  { id: 'hat-top', kind: 'hat', at: [100, 22], w: 92, draw(p, s) { const y = -hop(s); p.push(0, y); p.path('M-28 4 L-32 -48 Q0 -57 32 -48 L28 4 Z', '#4a4270'); p.path('M-28.500 -4 L-29.500 -17 Q0 -10 29.500 -17 L28.500 -4 Q0 3 -28.500 -4 Z', '#f0453a', INK, 2.4); p.path('M-48 3 Q0 -9 48 3 Q52 13 42 14 Q0 5 -42 14 Q-52 13 -48 3 Z', '#4a4270'); p.stroke('M-20 -42 V-24', '#8f86c4', 4, 0.8); p.pop(); } },
  { id: 'hat-party', kind: 'hat', at: [100, 16], w: 60, draw(p, s) { p.push(0, -hop(s)); p.path('M-29 18 Q-14 -18 0 -50 Q14 -18 29 18 Q0 26 -29 18 Z', '#62d9d0'); dots(p, [[-8, -4, 4.5, '#ffd54a'], [9, 7, 4.5, '#ff9fce'], [2, -25, 4, '#f0453a'], [-13, 13, 3.5, '#8b5fe0']]); p.ell(0, -52, 10 + s.react * 5, 10 + s.react * 5, '#ff9fce'); p.pop(); } },
  { id: 'hat-crown', kind: 'hat', at: [100, 24], w: 84, draw(p, s) { p.push(0, -hop(s)); p.path('M-40 14 L-44 -28 L-21 -8 L0 -40 L21 -8 L44 -28 L40 14 Q0 22 -40 14 Z', '#ffd54a'); p.stroke('M-39 4 Q0 12 39 4', '#d99a12', 3); dots(p, [[-44, -30, 5, '#f0453a'], [0, -42, 6, '#3d9bf0'], [44, -30, 5, '#4db84d'], [0, -4, 6, '#f0453a'], [-21, -1, 4, '#3d9bf0'], [21, -1, 4, '#4db84d']]); p.pop(); } },
  { id: 'hat-cap', kind: 'hat', at: [100, 30], w: 110, draw(p, s) { p.push(0, -hop(s), Math.sin(s.react * 14) * s.react * 0.3); p.path('M-48 12 C-52 -46 48 -46 48 10 Q0 18 -48 12 Z', '#3d7ef0'); p.stroke('M0 -32 Q-6 -8 -4 14 M-24 -26 Q-34 -6 -30 13', '#2a5fc0', 2.6); p.path('M28 2 Q60 -3 72 8 Q74 17 60 17 Q44 13 24 16 Z', '#2a5fc0'); p.ell(0, -32, 6, 5, '#ffd54a'); p.pop(); } },
  { id: 'hair-curly', kind: 'hat', at: [100, 34], w: 150, draw(p, s) { [-62, -42, -21, 0, 21, 42, 62].forEach((x, i) => { const b = Math.sin(s.t * 3 + i) * 1.5 - s.react * 12 * Math.abs(Math.sin(s.react * 10 + i)); p.ell(x, (i % 2 ? -9 : 0) + Math.abs(x) * 0.14 + b, 18, 18, '#8b5a2b'); p.stroke(`M${x - 7} ${(i % 2 ? -9 : 0) + Math.abs(x) * 0.14 + b} Q${x} ${-10 + Math.abs(x) * 0.14 + b} ${x + 7} ${(i % 2 ? -9 : 0) + Math.abs(x) * 0.14 + b}`, '#b98050', 2.6); }); } },
  { id: 'hat-hen', kind: 'hat', at: [100, 18], w: 90, draw(p, s) {
    const f = s.react * Math.sin(s.react * 40) * 0.9, b = Math.sin(s.t * 4) * 1.6;
    p.path('M-44 12 Q-30 26 0 26 Q30 26 44 12 Q20 20 0 19 Q-20 20 -44 12 Z', '#c98d55'); p.stroke('M-38 16 L-46 8 M36 17 L46 10 M-20 23 L-30 28 M18 23 L28 28', '#a26a3c', 3);
    p.path('M34 -14 L52 -34 L50 -16 L58 -14 L40 2 Z', '#fff6e8');
    p.path('M-34 -8 C-40 -34 -18 -34 -10 -18 C6 -14 26 -20 40 -8 C40 16 -26 22 -34 -8 Z', '#fff6e8');
    p.push(-28, -22 + b, f * 0.3); p.ell(0, -8, 13, 13, '#fff6e8'); p.path('M-9 -18 Q-9 -29 -3 -25 Q0 -33 4 -25 Q11 -28 9 -18 Z', '#f0453a', INK, 2.4); p.path('M-12 -9 L-24 -5 L-12 -1 Z', '#ffb53a', INK, 2.4); p.ell(-10, 3, 3.4, 5, '#f0453a', INK, 2); p.ell(-4, -10, 2.6, 2.6, INK, null, 0); p.pop();
    p.push(10, -8, f); p.path('M-8 -4 C2 -12 22 -10 26 0 C18 14 -4 12 -8 -4 Z', '#f0dcc0', INK, 2.6); p.pop();
  } },
  { id: 'hat-propeller', kind: 'hat', at: [100, 26], w: 96, draw(p, s) {
    const a = Math.cos(s.t * (4 + s.react * 40));
    p.push(0, -s.react * 10); p.path('M-42 14 C-46 -34 -14 -36 -13 -34 L-13 17 Q-30 17 -42 14 Z', '#f0453a'); p.path('M42 14 C46 -34 14 -36 13 -34 L13 17 Q30 17 42 14 Z', '#3d9bf0'); p.path('M-14 -33 Q0 -38 14 -33 Q18 0 14 17 Q0 19 -14 17 Q-18 0 -14 -33 Z', '#ffd54a');
    p.stroke('M0 -34 V-52', INK, 5); p.path(`M0 -54 C${a * 14} -66 ${a * 40} -62 ${a * 42} -54 C${a * 40} -46 ${a * 14} -46 0 -54 Z`, '#8fdc6e', INK, 2.6); p.path(`M0 -54 C${-a * 14} -42 ${-a * 40} -46 ${-a * 42} -54 C${-a * 40} -62 ${-a * 14} -62 0 -54 Z`, '#8fdc6e', INK, 2.6); p.ell(0, -54, 5, 5, '#ff9fce'); p.pop();
  } },
  { id: 'hat-cake', kind: 'hat', at: [100, 20], w: 88, draw(p, s) {
    p.push(0, -hop(s)); p.path('M-40 -10 H40 V14 Q0 24 -40 14 Z', '#ffcf9a'); p.path('M-42 -12 Q0 -22 42 -12 V-4 Q36 8 30 -2 Q24 8 16 0 Q8 12 0 1 Q-8 12 -16 0 Q-24 8 -30 -2 Q-36 8 -42 -4 Z', '#ff9fce'); p.path('M-24 -16 V-32 Q0 -38 24 -32 V-16 Q0 -10 -24 -16 Z', '#fff6e8');
    dots(p, [[-26, 9, 3, '#f0453a'], [0, 14, 3, '#3d9bf0'], [26, 9, 3, '#4db84d']]);
    for (const x of [-13, 0, 13]) { p.stroke(`M${x} -34 V-46`, '#3d9bf0', 5); const f = 1 + Math.sin(s.t * 17 + x) * 0.22; if (s.react < 0.3) { p.path(`M${x - 5} ${-50} Q${x} ${-64 * f + 2} ${x + 5} -50 Q${x} -43 ${x - 5} -50 Z`, '#ffb53a', '#f0853a', 2); } else p.ell(x + Math.sin(s.t * 6 + x) * 3, -50 - (1 - s.react) * 26, 5, 5, '#d8d3ea', null, 0, s.react); }
    p.pop();
  } },
  { id: 'hat-pot', kind: 'hat', at: [100, 20], w: 116, draw(p, s) { p.push(0, -hop(s), -0.06); p.path('M40 -14 L74 -22 Q82 -20 78 -12 L42 -2 Z', '#6b4a3a'); p.path('M-42 -34 Q0 -44 42 -34 L40 10 Q0 24 -40 10 Z', '#9aa8c4'); p.ell(0, -35, 42, 8, '#c4cee2'); p.path('M-30 -36 Q-22 -48 -10 -38 Q0 -52 12 -38 Q24 -48 30 -35 Q0 -28 -30 -36 Z', '#ffe08a', '#d99a12', 2.4); p.stroke('M-28 -20 Q-29 0 -26 8', '#dbe3f2', 5, 0.9); p.pop(); } },
  { id: 'hair-mohawk', kind: 'hat', at: [100, 30], w: 90, draw(p, s) { const c = ['#f0453a', '#ff9f3c', '#ffd54a', '#5fc25a', '#3d9bf0', '#8b5fe0']; for (let i = 0; i < 6; i++) { const x = -38 + i * 15, h = 34 + Math.sin(i / 5 * 3.14) * 20 + s.react * 16, w = Math.sin(s.t * 3 + i * 0.6) * 4; p.path(`M${x - 10} ${12 - Math.sin(i / 5 * 3.14) * 8} Q${x - 6} ${-h * 0.6} ${x + w} ${-h} Q${x + 10} ${-h * 0.5} ${x + 12} ${12 - Math.sin(i / 5 * 3.14) * 8} Q${x} 18 ${x - 10} ${12 - Math.sin(i / 5 * 3.14) * 8} Z`, c[i]); } } },

  /* ---- silly extras ---- */
  { id: 'extra-glasses', kind: 'extra', at: [100, 92], w: 110, draw(p, s) { p.push(0, 0, Math.sin(s.react * 16) * s.react * 0.24); for (const x of [-27, 27]) { p.ell(x, 0, 24, 24, 'rgba(160, 210, 255, 0.28)', INK, 8); p.ell(x, 0, 24, 24, null, '#f0453a', 3.6); p.stroke(`M${x - 11} -8 Q${x - 7} -15 ${x} -16`, '#ffffff', 3.4, 0.9); } p.stroke('M-4 -3 Q0 -8 4 -3 M-50 -5 L-60 -10 M50 -5 L60 -10', INK, 6); p.pop(); } },
  { id: 'extra-moustache', kind: 'extra', at: [100, 136], w: 76, draw(p, s) { const f = Math.sin(s.react * 22) * s.react * 9 + Math.sin(s.t * 2) * 1; p.path(`M0 -5 C-10 -15 -28 -12 -34 ${-2 - f} C-38 ${4 - f} -46 ${1 - f} -45 ${-8 - f} C-54 ${8 - f} -34 16 -22 10 C-12 10 -4 7 0 2 C4 7 12 10 22 10 C34 16 54 ${8 - f} 45 ${-8 - f} C46 ${1 - f} 38 ${4 - f} 34 ${-2 - f} C28 -12 10 -15 0 -5 Z`, '#6b4226'); } },
  { id: 'extra-blush', kind: 'extra', at: [100, 128], w: 120, low: true, draw(p, s) { for (const x of [-1, 1]) { p.ell(x * 48, 0, 16 + s.react * 6, 11 + s.react * 4, '#ff7f9a', null, 0, 0.62); p.stroke(`M${x * 48 - 6} 3 L${x * 48 - 3} -4 M${x * 48 + 1} 3 L${x * 48 + 4} -4`, '#e0506f', 2.4, 0.8); } } },
  { id: 'extra-bunny', kind: 'extra', at: [100, 14], w: 90, draw(p, s) { for (const x of [-1, 1]) { p.push(x * 26, 6, x * (0.16 + Math.sin(s.t * 2.4 + x) * 0.06 + Math.sin(s.react * 14) * s.react * 0.5)); p.path('M-13 2 C-22 -36 -14 -76 0 -78 C14 -76 22 -36 13 2 Z', '#ffffff'); p.path('M-6 -4 C-11 -34 -7 -62 0 -64 C7 -62 11 -34 6 -4 Z', '#ffb6c8', null, 0); p.pop(); } } },
  { id: 'extra-bow', kind: 'extra', at: [100, 204], w: 70, draw(p, s) { const q = 1 + s.react * 0.4; for (const x of [-1, 1]) p.path(`M0 0 C${x * 12} ${-20 * q} ${x * 36} ${-24 * q} ${x * 38} ${-14 * q} C${x * 42} 0 ${x * 42} 4 ${x * 38} ${14 * q} C${x * 36} ${24 * q} ${x * 12} ${20 * q} 0 0 Z`, '#ff3b94'); dots(p, [[-24, -5, 4, '#ffd6ea'], [-26, 8, 3.4, '#ffd6ea'], [24, -5, 4, '#ffd6ea'], [26, 8, 3.4, '#ffd6ea']]); p.ell(0, 0, 8, 9, '#ff6fb0'); } },
  { id: 'extra-beard', kind: 'extra', at: [100, 176], w: 120, low: true, draw(p, s) { const d = Math.sin(s.t * 2.2) * 2 + s.react * 22; p.path(`M-62 -40 C-62 -4 -56 24 -40 ${32 + d * 0.4} Q-34 26 -30 ${42 + d * 0.7} Q-16 34 -14 ${54 + d} Q0 42 14 ${54 + d} Q16 34 30 ${42 + d * 0.7} Q34 26 40 ${32 + d * 0.4} C56 24 62 -4 62 -40 C52 -10 40 0 24 -2 C16 -10 -16 -10 -24 -2 C-40 0 -52 -10 -62 -40 Z`, '#f3f0fa'); p.stroke('M-40 6 Q-34 18 -36 26 M-14 14 Q-12 28 -14 38 M14 14 Q12 28 14 38 M40 6 Q34 18 36 26', '#c9c1e0', 2.8); } },
  { id: 'extra-antennae', kind: 'extra', at: [100, 26], w: 100, draw(p, s) { for (const x of [-1, 1]) { const a = Math.sin(s.t * 3.4 + x) * 6 + Math.sin(s.react * 18) * s.react * 24; p.stroke(`M${x * 16} 10 Q${x * 18} -26 ${x * 40 + a} -44`, INK, 5.4); p.ell(x * 40 + a, -46, 10, 10, x < 0 ? '#ffd54a' : '#62d9d0'); p.ell(x * 40 + a - 3, -49, 3, 3, '#ffffff', null, 0, 0.8); } } },
  { id: 'extra-ears', kind: 'extra', at: [100, 104], w: 240, behind: true, draw(p, s) { const f = Math.sin(s.t * 2) * 0.05 + Math.sin(s.react * 24) * s.react * 0.35; for (const x of [-1, 1]) { p.push(x * 66, 0, x * f, x, 1); p.path('M0 -34 C24 -66 66 -58 66 -14 C66 30 40 56 18 46 C6 40 0 24 0 20 Z', '#a9aed0'); p.path('M10 -22 C26 -44 54 -38 54 -10 C54 20 36 40 20 32 C12 26 10 14 10 10 Z', '#f3b5c6', null, 0); p.pop(); } } },
];
export const PART = new Map(PARTS.map(p => [p.id, p]));
export const KINDS = ['eyes', 'nose', 'mouth', 'hat', 'extra'];
export const partsOf = kind => PARTS.filter(p => p.kind === kind);

// How far a part reaches around its own middle, in face units: measured once,
// from a small picture of it.
const boxes = new Map();
export function boxOf(part) {
  if (boxes.has(part.id)) return boxes.get(part.id);
  const n = 80, k = n / 260, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.translate(n / 2, n / 2); g.scale(k, k);
  part.draw(createPen(g), feeling());
  const { data } = g.getImageData(0, 0, n, n);
  let l = n, t = n, r = 0, b = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (data[(y * n + x) * 4 + 3] > 50) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
  const box = r > l ? { l: l / k - 130, t: t / k - 130, r: r / k - 130, b: b / k - 130 } : { l: -20, t: -20, r: 20, b: 20 };
  boxes.set(part.id, box);
  return box;
}
// Draws a part so that it fills a square of `size` around (x, y).
export function drawPart(g, part, x, y, size, s, rot = 0) {
  const { l, t, r, b } = boxOf(part), k = Math.min(size / (r - l), size / (b - t), size / 34), pen = createPen(g);
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.translate(-(l + r) / 2, -(t + b) / 2);
  part.draw(pen, s);
  g.restore();
}
