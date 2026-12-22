// The bubbles: how they rise, wobble and make room for each other, and how
// one is drawn. A bubble is { x, y, r, color, kind, ... }; `kind` is 'plain',
// 'rainbow' (sets off every other bubble) or 'friend' (somebody rides in it),
// and `size`, if set, is the radius it is growing or shrinking to.

import { bubbleSprite } from './art.js';

const sprites = new Map();
export function sprite(color) {
  if (!sprites.has(color)) sprites.set(color, bubbleSprite(color));
  return sprites.get(color);
}

export function makeBubble(o) {
  return { kind: 'plain', vx: 0, vy: 0, rise: 50, phase: Math.random() * 7, born: 0, held: false, wobble: 0, doomed: false, ...o };
}

export function moveBubbles(list, dt, w) {
  for (const b of list) {
    b.born += dt;
    b.phase += dt * 2.1;
    b.wobble = Math.max(0, b.wobble - dt * 2.5);
    if (b.held) continue;
    if (b.size) b.r += (b.size - b.r) * (1 - Math.exp(-7 * dt));
    const k = 1 - Math.exp(-1.9 * dt);
    b.vy += (-b.rise - b.vy) * k;
    b.vx += (Math.sin(b.phase * 0.6) * b.rise * 0.3 - b.vx) * k;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.6; }
    if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx) * 0.6; }
  }
  // Bubbles bump each other apart, so each one can be touched.
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j], dx = b.x - a.x, dy = b.y - a.y, room = (a.r + b.r) * 0.94;
      if (Math.abs(dx) > room || Math.abs(dy) > room) continue;
      const d = Math.hypot(dx, dy) || 1;
      if (d >= room) continue;
      const push = (room - d) * Math.min(1, dt * 7) / d, total = a.r + b.r;
      if (!a.held) { a.x -= dx * push * b.r / total; a.y -= dy * push * b.r / total; }
      if (!b.held) { b.x += dx * push * a.r / total; b.y += dy * push * a.r / total; }
    }
  }
}

export function drawBubble(g, b, glow = 0) {
  const grown = b.held ? 1 : Math.min(1, 0.3 + b.born * 4);
  const r = b.r * grown, w = Math.sin(b.phase * 1.7) * 0.035 + Math.sin(b.wobble * 22) * b.wobble * 0.14;
  g.save();
  g.translate(b.x, b.y);
  if (glow) {
    g.strokeStyle = `rgba(255, 255, 255, ${0.85 * glow})`;
    g.lineWidth = 6;
    g.beginPath(); g.arc(0, 0, r * (1.12 + 0.12 * Math.sin(b.phase * 4)), 0, 7); g.stroke();
  }
  g.scale(1 + w, 1 - w);
  if (b.img && b.img.complete && b.img.naturalWidth) {
    g.save();
    g.rotate(Math.sin(b.phase) * 0.22);
    g.drawImage(b.img, -r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
    g.restore();
  }
  g.drawImage(sprite(b.kind === 'friend' ? 'clear' : b.kind === 'rainbow' ? 'rainbow' : b.color), -r, -r, r * 2, r * 2);
  g.restore();
}

// The bubble under a finger; small ones are given extra room.
export function bubbleAt(list, x, y, slack = 9) {
  let best = null, least = 1;
  for (const b of list) {
    if (b.held || b.doomed) continue;
    const d = Math.hypot(x - b.x, y - b.y) / (b.r * 1.08 + slack);
    if (d < least) { least = d; best = b; }
  }
  return best;
}
