// One animal with its instrument, dancing. The painted picture is drawn in
// thin slices that lean against each other, so hips swing and heads nod; the
// instrument and two paws move along with the slice they are held at.

import { HOLD, INK } from './instruments.js';

const { sin, cos, abs, max, min, PI } = Math;
const clamp = (x, a, b) => max(a, min(b, x));
const MOVES = ['sway', 'bang', 'bounce', 'twist', 'turn', 'wave'];

// How far the slice at height k (feet 0, head 1) leans, in shares of its size.
const LEAN = {
  sway: (b, k) => sin(PI * b) * (0.1 * k + 0.045 * sin(PI * k)),
  bang: (b, k) => -0.17 * k * k * (0.5 + 0.5 * cos(PI * 2 * b)) + 0.02,
  bounce: (b, k) => 0.03 * sin(PI * b) * k,
  twist: (b, k) => 0.075 * sin(PI * 2 * b) * sin(PI * k * 0.9) - 0.035 * sin(PI * 2 * b) * k,
  turn: (b, k) => 0.06 * sin(PI * b) * k,
  wave: (b, k) => 0.055 * sin(PI * 2 * b - k * 5) * (0.3 + k),
};
const HOP = { sway: 0.02, bang: 0.03, bounce: 0.17, twist: 0.02, turn: 0.07, wave: 0.03 };

// Somebody who can play. `who` and `toy` come from cast.js, `pic` from cutouts.js.
export function createDancer(who, toy, pic) {
  return { who, toy, pic, x: 0, y: 0, s: 100, flip: false, move: MOVES[Math.floor(Math.random() * MOVES.length)], hop: 0, vhop: 0, sq: 0, vsq: 0, rot: 0, spin: 0, pulse: 0, paw: 0, big: 1, alpha: 1, phase: 0, light: 0 };
}
export function updateDancer(o, dt, u) {
  if (o.hop > 0 || o.vhop > 0) { o.vhop -= 2300 * u * dt; o.hop += o.vhop * dt; if (o.hop <= 0) { o.hop = 0; o.vsq -= min(4, -o.vhop * 0.006 / u); o.vhop = 0; } }
  o.vsq += (-190 * o.sq - 11 * o.vsq) * dt; o.sq = clamp(o.sq + o.vsq * dt, -0.32, 0.32);
  o.pulse = max(0, o.pulse - dt * 6);
  o.spin = max(0, o.spin - dt * 1.9);
  o.light = max(0, o.light - dt * 1.4);
}
export function jump(o, k, u) { if (o.hop < 3) o.vhop = 620 * u * k; }
// It plays a note: the other paw's turn.
export function strike(o, k = 1) { o.pulse = max(o.pulse, k); o.paw ^= 1; }

const paw = (g, x, y, r, fur, rot = 0) => { g.fillStyle = fur; g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.ellipse(x, y, r * 1.12, r * 0.92, rot, 0, 7); g.fill(); g.stroke(); g.lineWidth = 1.7; g.beginPath(); g.moveTo(x - r * 0.25, y + r * 0.35); g.lineTo(x - r * 0.3, y + r * 0.78); g.moveTo(x + r * 0.3, y + r * 0.35); g.lineTo(x + r * 0.32, y + r * 0.78); g.stroke(); };
const sprite = (g, a, little) => { if (a) g.drawImage(little ? a.little : a.canvas, a.vb[0], a.vb[1], a.vb[2], a.vb[3]); };

// `beat` is where the song is, `power` from 0 (standing) to 1 (wild), `tools`
// the painted instruments by name.
export function drawDancer(g, o, tools, { beat = 0, power = 0.6, slices = 15 } = {}) {
  const { who, pic, toy, s } = o, box = pic && pic.box, art = pic && (s * 1.05 > pic.little.width / 2 && pic.big ? pic.big : pic.little);
  if (!pic || s < 4 || o.alpha <= 0) return;
  const hold = toy && HOLD[toy], b = beat + o.phase, unit = s / 200, tall = box.b - box.t, cx = (box.l + box.r) / 2, p = o.pulse;
  const lift = hold && hold.lift ? hold.lift * unit : 0, up = abs(sin(PI * b)) * HOP[o.move] * power * s, squeeze = o.sq + (0.055 * cos(PI * 2 * b) - 0.02) * -power;
  let sx = 1 - squeeze * 0.8, turn = 1;
  if (o.move === 'turn') turn = cos(PI * clamp((((b % 4) + 4) % 4 - 1.6) * 2.5, 0, 1)) * cos(PI * clamp((((b % 4) + 4) % 4 - 3.6) * 2.5, 0, 1));
  if (o.spin > 0) turn *= cos(o.spin * PI * 4);
  if (abs(turn) < 0.12) turn = 0.12 * (turn < 0 ? -1 : 1);
  if (toy === 'trumpet' || toy === 'mic') turn = o.spin > 0 ? turn : 1;
  sx *= turn * (o.flip ? -1 : 1) * o.big;
  const sy = (1 + squeeze) * o.big, lean = k => LEAN[o.move](b, k) * power * s;
  // A spot of the picture, in its own upright place, moved along with its slice.
  const at = (a, c) => { const Y = (c - box.b) * s, k = -Y / (tall * s); return [(a - cx) * s + lean(k), Y - lift]; };
  g.save();
  if (o.alpha < 1) g.globalAlpha *= o.alpha;
  g.translate(o.x, o.y - o.hop - (hold && hold.lift ? up * 0.35 : up)); g.rotate(o.rot); g.scale(sx, sy);
  const n = max(6, Math.round(slices * clamp(s / 180, 0.6, 1.4))), h = tall * s / n, W = art.width;
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    g.drawImage(art, 0, (box.b - (i + 1) / n * tall) * W, W, tall / n * W, -cx * s + lean(k), -(i + 1) * h - lift, s, h + 0.7);
  }
  if (hold && !o.empty) drawToy(g, o, hold, tools, { at, unit, b, p, power, lean });
  g.restore();
}

// The same, somersaulting around its own middle, which is at (x, y).
export function drawTumbling(g, o, x, y, rot, tools, { s = o.s, sx = 1, sy = 1, beat = 0, power = 0.5 } = {}) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
  drawDancer(g, { ...o, x: 0, y: s * 0.46, s, rot: 0, hop: 0 }, tools, { beat, power });
  g.restore();
}

function drawToy(g, o, hold, tools, { at, unit, b, p, power }) {
  const { who, toy } = o, little = o.s * o.big < tools.half, fur = who.fur, mouth = at(...who.mouth), belly = at(...who.belly), r = 15;
  g.save();
  g.lineCap = g.lineJoin = 'round';
  if (toy === 'maracas') {
    for (const side of [0, 1]) {
      const d = side ? 1 : -1, shake = sin(PI * 4 * b + side * PI) * 0.35 * power + (o.paw === side ? p : 0) * 0.7;
      g.save(); g.translate(belly[0] + d * 50 * unit, belly[1] - (8 + shake * 26) * unit); g.scale(unit, unit); g.rotate(d * 0.3 + shake * d * 0.7); sprite(g, tools.shaker, little); paw(g, 0, 30, r, fur); g.restore();
    }
  } else if (toy === 'cymbals') {
    const gap = 16 + 42 * (1 - Math.min(1, p * 1.3)) * (0.75 + 0.25 * cos(PI * 2 * b));
    for (const d of [-1, 1]) { g.save(); g.translate(belly[0] + d * gap * unit, belly[1] - (6 + p * 14) * unit); g.scale(unit, unit); paw(g, d * 14, 2, r, fur); g.rotate(PI / 2 - d * 0.18); g.scale(1.2, 1.2); sprite(g, tools.plate, little); g.restore(); }
    if (p > 0.45) { g.save(); g.translate(belly[0], belly[1] - 22 * unit); g.scale(unit, unit); g.strokeStyle = '#fff6b0'; g.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.3; g.beginPath(); g.moveTo(cos(a) * 30, sin(a) * 30); g.lineTo(cos(a) * (38 + p * 26), sin(a) * (38 + p * 26)); g.stroke(); } g.restore(); }
  } else if (toy === 'mic') {
    const x = mouth[0] - 15 * unit, y = mouth[1] + 9 * unit, foot = x - 6 * unit;
    g.strokeStyle = INK; g.lineWidth = 7 * unit; g.beginPath(); g.moveTo(x + 2 * unit, y + 20 * unit); g.lineTo(foot, -4 * unit); g.stroke();
    g.beginPath(); g.moveTo(foot - 24 * unit, 0); g.quadraticCurveTo(foot, -15 * unit, foot + 24 * unit, 0); g.stroke();
    g.save(); g.translate(x, y); g.scale(unit, unit); g.rotate(0.4 + sin(PI * b) * 0.1 * power); g.scale(1 + p * 0.12, 1 + p * 0.12); sprite(g, tools.mic, little); g.restore();
    g.save(); g.translate(x + (foot - x) * 0.35, y + (-4 * unit - y) * 0.35); g.scale(unit, unit); paw(g, 0, 0, r, fur); g.restore();
  } else {
    const [x, y] = hold.at === 'floor' ? [0, 0] : hold.at === 'mouth' ? mouth : [belly[0] + (hold.off ? hold.off[0] * unit : 0), belly[1] + (hold.off ? hold.off[1] * unit : 0)];
    const nod = hold.at === 'floor' ? 0 : toy === 'guitar' ? sin(PI * b) * 0.12 * power - p * 0.05 : sin(PI * b) * 0.05 * power + (toy === 'trumpet' ? p * 0.1 : 0), swell = 1 + p * (hold.at === 'floor' ? 0.03 : 0.07);
    if (hold.pipe) { const px = x + hold.pipe[0] * unit, py = y + hold.pipe[1] * unit; for (const [c, w] of [[INK, 11], ['#ffc93a', 6]]) { g.strokeStyle = c; g.lineWidth = w * unit; g.beginPath(); g.moveTo(mouth[0] + 2 * unit, mouth[1]); g.quadraticCurveTo(mouth[0] - 6 * unit, py + 6 * unit, px, py); g.stroke(); } }
    g.translate(x, y); g.scale(unit, unit); g.rotate((hold.rot || 0) + nod);
    const wide = hold.move === 'squeeze' ? 0.9 + 0.17 * sin(PI * b) * power + p * 0.12 : swell;
    g.scale(wide, hold.move === 'squeeze' ? 1 : hold.at === 'floor' ? 2 - swell : swell);
    sprite(g, tools[toy], little);
    if (hold.paws) hold.paws.forEach(([a, c], i) => {
      const mine = o.paw === i, hit = mine ? p : 0, wait = hold.move === 'beat' ? 13 + (mine ? 0 : 9) : 0;
      let dx = 0, dy = hold.move === 'beat' ? hit * wait - wait - 6 : hold.move === 'press' ? (mine ? p * 4 : 0) : 0;
      if (hold.move === 'strum' && !i) { dx = -sin(p * 3) * 8; dy = (o.paw ? 1 : -1) * p * 18; } else if (hold.move === 'strum') dx = sin(PI * b * 0.5) * 12;
      if (hold.sticks) { g.strokeStyle = INK; g.lineWidth = 7; const tip = [a + (i ? 9 : -9) + dx, c + dy + 26]; g.beginPath(); g.moveTo(a + dx, c + dy); g.lineTo(...tip); g.stroke(); g.strokeStyle = hold.sticks; g.lineWidth = 3.4; g.stroke(); g.fillStyle = hold.sticks; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.arc(tip[0], tip[1], 5.5, 0, 7); g.fill(); g.stroke(); }
      paw(g, a + dx, c + dy, r / (hold.move === 'squeeze' ? 1 : 1), fur);
    });
  }
  g.restore();
}
