// A shark takes the slide for a noodle. It sucks as long as a finger holds, its
// tummy grows with every bit, and when it is as round as a ball the letter comes
// out again, with a burp as big as the screen.

import { FAMILY } from '../../../data/sharks.js';
import { makePuppet } from '../../../engine/puppet.js';
import { cycler, randFloat as rand } from '../../../engine/rand.js';
import { INK } from '../slide.js';

const nextShark = cycler(FAMILY), kept = new Map();

export async function createSlurp(world, api) {
  const { L, water, audio, fx, w, h, dpr } = world, { u } = L, { slide, laid, art } = api, def = nextShark();
  const S = Math.min(L.giant * 0.95, w * 0.86), px = S * dpr * 1.1;
  if (!kept.has(def.id) || kept.get(def.id).px < px * 0.8) kept.set(def.id, { px, puppet: await makePuppet(def, px) });
  const { puppet } = kept.get(def.id), total = slide.total;
  let state = 'come', t = 0, eaten = 0, pull = 0, holding = null, own = 0, fat = 0, open = 0, hic = 0, x = w + S * 0.7, y = L.pool - S * 0.12, jolt = 0;
  const seat = () => [w - S * (0.3 - fat * 0.02), L.pool - S * (0.16 + fat * 0.12)];
  audio.rumble(); water.hit(w * 0.9, -800 * u, w * 0.3);

  const mouth = () => { const m = puppet.mouth(S, fat); return [x + m.x + S * 0.03, y + m.y]; };
  // Where the noodle leaves the slide right now.
  function cut() { let left = total - eaten; for (const [i, s] of slide.strokes.entries()) { if (left <= s.total) return { i, len: Math.max(0, left) }; left -= s.total; } const i = slide.strokes.length - 1; return { i, len: slide.strokes[i].total }; }
  function burp() {
    state = 'burp'; t = 0; const [mx, my] = mouth(); audio.bigBurp(1.6); world.shake(30); water.soak(6); fx.bubbles(mx, my, 14, 22 * u); api.cheer(1.4);
    for (let i = 0; i < 9; i++) world.after(i * 60, () => api.float(mx, my, rand(0.04, 0.8) * w, rand(300, 800)));
  }
  const self = {
    done: false, own: true, bare: true, exit: null,
    down(f) { if (state === 'eat') { holding = f; pull = Math.min(1.6, pull + 0.8); audio.slurp(0.4); return true; } if (state === 'full') { hic++; jolt = 1; audio.boing(); audio.strain(6 + hic * 2); water.splash(x, 0.8); if (hic >= 3) burp(); return true; } return false; },
    move() { if (state === 'eat') pull = Math.min(1.4, pull + 0.02); },
    up(f) { if (holding === f) holding = null; },
    help() { if (state === 'eat') own = 1.6; else if (state === 'full') self.down({}); },
    look: () => ({ state, eaten: eaten / total, hic, x, y }),
    update(dt) {
      t += dt; own = Math.max(0, own - dt); jolt *= Math.exp(-6 * dt);
      const [sx, sy] = seat(), k = 1 - Math.exp(-4 * dt); x += (sx - x) * k; y += (sy + Math.sin(world.time * 2) * 5 * u - y) * k;
      if (state === 'come') { open = Math.min(1, Math.max(0, t - 0.5) * 3); if (t > 1.05) { state = 'eat'; t = 0; audio.slurp(0.5); audio.chomp(); } }
      if (state === 'eat') {
        const want = holding || own ? 1 : 0.1; pull += (want - pull) * (1 - Math.exp(-5 * dt)); eaten = Math.min(total, eaten + pull * dt * Math.max(210, total / 3)); fat = 0.95 * eaten / total; open = 0.36 + 0.28 * Math.abs(Math.sin(world.time * 17)) * pull;
        if (pull > 0.2) { world.pulse('slurp', 0.26, () => audio.slurp(0.3)); world.shake(3 * pull); const [mx, my] = mouth(); world.pulse('drip', 0.06, () => water.spray(mx, my, -260 * u, -160 * u, 2, 0.9, 5)); }
        if (eaten >= total) { state = 'full'; t = 0; audio.pop(); audio.glug(); jolt = 1; slide.strokes.forEach(s => { s.gone = true; }); }
      }
      if (state === 'full') { open = Math.max(0, open - dt * 6); fat = 0.95 + Math.sin(world.time * 8) * 0.03; world.pulse('hic', 1.1, () => { jolt = 0.7; audio.glug(); }); if (t > 6) burp(); }
      if (state === 'burp') { open = t < 0.9 ? 1.25 : Math.max(0, 1.25 - (t - 0.9) * 5); fat = Math.max(0, fat - dt * 1.5); world.shake(18 * Math.max(0, 1 - t)); if (t > 0.5 && !self.exit) { const [mx, my] = mouth(); self.exit = { x: mx - S * 0.1, y: my, s: L.rider * 0.6 }; } if (t > 0.62) self.done = true; }
    },
    draw(g) {
      if (art && laid.picture) { const { x: X, y: Y, s } = laid.picture, k = 1 + Math.sin(world.time * 26) * 0.012 * pull; if (state !== 'full' && state !== 'burp') g.drawImage(art.big, X - s * k / 2, Y - s * k / 2, s * k, s * k); }
      if (state === 'come') { slide.draw(g); return; }
      if (state !== 'eat') return;
      const c = cut(), parts = slide.strokes.slice(0, c.i).map((s, i) => ({ path: slide.whole(i), color: s.color })), p = slide.at(c.i, c.len), [mx, my] = mouth();
      if (c.len > 2) parts.push({ path: slide.line(c.i, 0, c.len), color: slide.strokes[c.i].color });
      // The noodle itself flaps on its way in.
      const noodle = new Path2D(), flap = Math.sin(world.time * 24) * 26 * u * Math.min(1, pull); noodle.moveTo(p.x, p.y); noodle.bezierCurveTo(p.x + Math.cos(p.a) * 60 * u, p.y + Math.sin(p.a) * 60 * u + flap, mx - 110 * u, my - flap, mx, my);
      if (eaten > 4) parts.push({ path: noodle, color: slide.strokes[c.i].color });
      slide.tubes(g, parts); slide.gloss(g, parts);
    },
    over(g) {
      g.save(); g.translate(x, y - jolt * 16 * u); g.scale(1 + jolt * 0.05, 1 - jolt * 0.05); puppet.draw(g, S, { open, fat, swim: world.time * 6, wag: 1 });
      // The letter can be seen from outside.
      if (fat > 0.5 && !art) { const [x0, y0, x1, y1] = laid.span, z = S * 0.3 * fat / Math.max(y1 - y0, x1 - x0); g.globalAlpha = 0.5 * Math.min(1, (fat - 0.5) * 3); g.translate(-S * 0.12, S * 0.1); g.rotate(Math.sin(world.time * 5) * 0.12); g.scale(z, z); g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2); g.lineCap = g.lineJoin = 'round'; for (const [c, k] of [[INK, 1.5], ['#ffffff', 0.9]]) { g.strokeStyle = c; g.lineWidth = slide.wide * k; slide.strokes.forEach((s, i) => g.stroke(slide.whole(i))); } }
      g.restore();
    },
  };
  return self;
}
