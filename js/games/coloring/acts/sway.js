// For bedtime and calm mode: it floats up among soft stars and follows a finger.
// Every touch is a slow note.

import { randFloat as rand } from '../../../engine/rand.js';
import { drawCut } from '../cutout.js';

export function createSway(world, me) {
  const { fx, L } = world, { u } = L, { cut } = me, s = me.at.s * 0.8, p = { ...me.at };
  let t = 0, notes = 0;
  const self = {
    done: false, exit: null,
    down(f) { notes++; world.sing(1, 0.6); fx.stars(f.x, f.y, 4, 34 * u); return true; },
    move() { world.pulse('note', 0.45, () => { notes++; world.sing(1, 0.45); }); },
    up() {}, help() { world.sing(1, 0.5); },
    update(dt) {
      t += dt; const f = world.finger(), to = f ? { x: world.w / 2 + (f.x - world.w / 2) * 0.4, y: L.floor * 0.5 + (f.y - L.floor * 0.5) * 0.4 } : { x: world.w / 2, y: L.floor * 0.5 + Math.sin(t * 1.1) * 14 * u };
      p.x += (to.x - p.x) * dt * 1.8; p.y += (to.y - p.y) * dt * 1.8; p.s += (s - p.s) * dt * 2;
      world.pulse('twinkle', 0.8, () => fx.stars(rand(0.1, 0.9) * world.w, rand(0.15, 0.8) * L.floor, 2, 20 * u));
      if (t > 7.5) { self.done = true; self.exit = { x: p.x, y: p.y, s: p.s, rot: 0 }; }
    },
    draw(g) { drawCut(g, cut, p.x, p.y, p.s * 1.04, { rot: Math.sin(t * 1.1) * 0.07, lift: 14 * u }); },
    look: () => ({ state: 'sway', x: p.x, y: p.y, count: notes, busy: true }),
  };
  return self;
}
