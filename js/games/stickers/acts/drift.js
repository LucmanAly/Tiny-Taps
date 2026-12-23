// For bedtime and calm mode: everybody gets a balloon and floats up softly. A touch is
// a slow note, and whoever was touched drifts a little higher.

import { randFloat as rand } from '../../../engine/rand.js';
import { crew, release } from './crew.js';

const COLORS = ['#ff9fb8', '#ffd98a', '#a9d8ff', '#c9b4f0', '#b4e3b0'];

export function createDrift(world, me) {
  const { fx, L } = world, { u } = L, { life, cuts } = me, people = crew(world, life, cuts, me.owned, { few: 6, many: 14 });
  let t = 0, notes = 0;
  people.forEach((b, i) => { b.up = 0; b.d = rand(0, 6); b.c = COLORS[i % 5]; b.to = L.floor * rand(0.1, 0.34); });
  const self = {
    done: false,
    down(f) { notes++; world.sing(1, 0.6); fx.stars(f.x, f.y, 4, 34 * u); const b = people.find(q => Math.hypot(q.x - f.x, q.y - f.y) < q.s * 0.7); if (b) { b.to += 60 * u; life.call(b.id, 0.35); } return true; },
    move() { world.pulse('note', 0.45, () => { notes++; world.sing(1, 0.45); }); }, up() {}, help() { world.sing(1, 0.5); },
    update(dt) {
      t += dt; const q = t < 6.5 ? 1 : Math.max(0, 1 - (t - 6.5) / 2);
      for (const b of people) { b.up += (b.to * q - b.up) * dt * 0.8; b.x += (b.hx + Math.sin(t * 0.8 + b.d) * 22 * u - b.x) * dt * 2; b.y += (Math.max(L.top + b.s, b.hy - b.up) - b.y) * dt * 2; b.k += (1 - b.k) * dt * 2; b.rot = Math.sin(t * 0.9 + b.d) * 0.08; }
      if (t > 8.6) self.done = true;
    },
    draw(g) {
      for (const b of people) { const a = Math.min(1, t) * Math.min(1, Math.max(0, (8.6 - t) * 1.5)), y = b.y - b.s * 0.5; g.save(); g.globalAlpha = a; g.strokeStyle = '#ffffff'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(b.x, y + 8 * u); g.lineTo(b.x, y - 20 * u); g.stroke(); g.fillStyle = b.c; g.beginPath(); g.ellipse(b.x, y - 44 * u, 20 * u, 26 * u, 0, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(b.x - 7 * u, y - 53 * u, 4 * u, 7 * u, 0.5, 0, 6.3); g.fill(); g.restore(); life.draw(g, b); }
    },
    look: () => ({ state: 'drift', count: notes, busy: true, x: world.w / 2, y: L.floor * 0.4 }),
    stop() { release(world, life, people); },
  };
  return self;
}
