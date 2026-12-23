// The farm: a barn that shoots, hay to bounce on, a mud puddle, and a sun that makes
// everybody look cool.

import { drawFace } from '../../../engine/face.js';
import { randFloat as rand, pick } from '../../../engine/rand.js';

const MUD = '#7d5230';

export function farm(world, life, { put, spot, cuts }) {
  const { audio, fx, sparks, L } = world, { u, k } = L, { arc, wait, glass, play, thump } = life, homeward = b => arc(() => b.hx, () => b.hy, { land: thump });

  const barn = { ...spot([0.27, 0.6], [0.15, 0.7]), r: 92 * k, open: 0, want: 0, sq: 0, v: 0, guest: null, inside: null, t: 0 };
  barn.ty = barn.y - 80 * k;
  Object.assign(barn, {
    taken: () => barn.inside, free(b) { if (barn.inside === b) barn.inside = null; },
    tap() {
      if (barn.inside) { barn.v = 5; audio.thud(); return; }
      barn.want = 1; barn.v = 4; barn.t = 0; audio.rollDoor(); audio.spring(3); world.sing(2);
      const id = pick(['cow', 'horse', 'pig', 'sheep', 'rooster']); cuts.ahead(id); life.hear(id); barn.guest = { id, t: 0 }; world.after(200, () => { life.call(id, 1); world.shake(6); });
    },
    take(b) {
      if (barn.inside) return false;
      barn.inside = b; barn.want = 1; barn.guest = null; audio.rollDoor();
      const y = barn.y - 40 * k;
      play(b, [arc(barn.x, y, { time: 0.4, up: 60, k: 0.5, land: () => { barn.want = 0; audio.slap(); } }), { ...arc(barn.x, y, { time: 0.12, up: 0, k: 0.3, alpha: 0 }) },
        wait(1.35, q => world.pulse('barn', 0.2, () => { barn.v = 5 + q * 5; pick([audio.thud, audio.clack, audio.crunch, audio.boing])(); world.shake(4 + q * 6); if (Math.random() < 0.6) life.call(b.id, 0.5, 1.25); sparks.smoke(barn.x + rand(-60, 60) * k, barn.y - 170 * k, 1, { size: 14 * u, spread: 0.1, up: 0.2 }); })),
        { time: 0.1, start(o) { o.alpha = 1; o.y = barn.y - 200 * k; o.k = 0.5; barn.v = -11; audio.blast(); world.shake(18); sparks.smoke(o.x, o.y, 9, { size: 24 * u, spread: 0.5, up: 0.3 }); world.spray(o.x, o.y, ['#f4c34e', '#ffe79a', '#d95f4d'], 26, 1.4, 200); barn.inside = null; world.sing(3); } },
        ...glass({ from: 0.42 }), homeward(b)], true);
    },
    update(dt) {
      barn.open += (barn.want - barn.open) * Math.min(1, dt * 13); barn.v += (-240 * barn.sq - 10 * barn.v) * dt; barn.sq += barn.v * dt; barn.t += dt;
      if (barn.guest) { barn.guest.t += dt; if (barn.guest.t > 1.5) { barn.guest = null; barn.want = 0; audio.slap(); } }
    },
    draw(g) {
      const { x, y } = barn, sy = barn.rise * (1 + barn.sq * 0.6), sx = 1 - barn.sq * 0.5;
      put(g, 'barn', x, y, { sx, sy });
      for (const d of [-1, 1]) { const w = 1 - barn.open; if (w > 0.03) { g.save(); g.translate(x + d * -98 * k * sx, y); g.scale(d * sx * w, sy); put(g, 'door', 0, 0); g.restore(); } }
    },
    // Whoever lives there jumps out on a spring and back in again.
    over(g) {
      if (!barn.guest) return;
      const q = barn.guest.t / 1.5, e = Math.sin(Math.min(1, q * 1.25) * 3.14159), s = L.s * (0.5 + 1.5 * e), x = barn.x + e * (world.w * 0.55 - barn.x), y = barn.y - 50 * k + e * 60 * u; if (e <= 0.02) return;
      coil(g, barn.x, barn.y - 34 * k, x, y, 13 * u); cuts.draw(g, barn.guest.id, x, y, s, { rot: Math.sin(q * 16) * 0.16, sy: 1 + Math.sin(q * 30) * 0.05, lift: 10 * u });
    },
  });

  const hay = { ...spot([0.82, 0.77], [0.86, 0.86]), r: 62 * k, sq: 0, v: 0 };
  hay.ty = hay.y - 34 * k;
  const straw = (n = 14) => world.spray(hay.x, hay.y - 60 * k, ['#f4c34e', '#ffe79a', '#d39a2e'], n, 1);
  Object.assign(hay, {
    taken: () => hay.guests.length > 1,
    tap() { hay.v = -9; audio.trampoline(1); audio.rustle(); straw(18); world.sing(1); for (const b of life.near(hay, 3, L.s * 2.2)) life.hop(b, 720); },
    take(b) {
      const land = n => () => { hay.v = -8 - n * 3; audio.trampoline(n * 2); straw(8 + n * 6); world.sing(1); }, top = hay.y - 78 * k;
      play(b, [arc(hay.x, top, { time: 0.34, up: 60, front: true, land: land(0) }), arc(hay.x, top, { time: 0.55, up: 170, spin: 6.283, ease: q => q, land: land(1) }), arc(hay.x, top, { time: 0.72, up: 330, k: 1.2, spin: -12.57, ease: q => q, land: land(2) }), ...glass({ from: 0.4 }), homeward(b)], true);
    },
    update(dt) { hay.v += (-260 * hay.sq - 8 * hay.v) * dt; hay.sq = Math.max(-0.5, Math.min(0.4, hay.sq + hay.v * dt)); },
    draw(g) { put(g, 'hay', hay.x, hay.y, { sx: 1 - hay.sq * 0.5, sy: hay.rise * (1 + hay.sq) }); },
  });

  const mud = { ...spot([0.3, 0.92], [0.52, 0.93]), r: 74 * k, v: 0, sq: 0, in: null };
  const splash = (n, big) => {
    audio.splat(); world.shake(big ? 14 : 5); fx.mud(mud.x, mud.y, n); world.spray(mud.x, mud.y, [MUD, '#97693f'], n, big ? 1.7 : 1, 220); mud.v = big ? 12 : 7;
    for (let i = 0; i < (big ? 6 : 2); i++) world.after(140 + i * 55, () => { world.splat(rand(0.08, 0.92) * world.w, rand(0.12, 0.8) * L.floor, pick([MUD, '#8f6238']), rand(16, big ? 44 : 26) * u); audio.splat(); });
  };
  Object.assign(mud, {
    taken: () => mud.in, free(b) { if (mud.in === b) mud.in = null; },
    tap() { splash(12, false); world.sing(1); for (const b of life.near(mud, 2, L.s * 1.5)) { b.mud = 1; life.hop(b, 520); } },
    take(b) {
      if (mud.in) return false;
      mud.in = b;
      play(b, [arc(mud.x, mud.y - b.s * 0.2, { time: 0.42, up: 190, k: 1.2, spin: 6.283, land: o => { splash(26, true); o.vsq = -12; o.mud = 1; world.sing(3); } }),
        wait(0.75, (q, dt, o) => { o.y = mud.y - o.s * (0.2 - 0.16 * Math.sin(q * 3.14)); world.pulse('glug', 0.16, () => audio.glug()); }),
        { time: 0.7, start(o) { life.call(o.id, 1); audio.unstick(); }, at(q, dt, o) { o.y = mud.y - o.s * (0.2 + 0.5 * q); o.rot = Math.sin(q * 60) * 0.22; o.k = 1.2 + q * 0.9; o.front = true; world.pulse('shed', 0.05, () => { world.spray(o.x + rand(-40, 40) * u, o.y, [MUD, '#97693f'], 3, 1.3); }); }, end(o) { mud.in = null; o.rot = 0; o.mud = 0.75; quakeNear(); } }, homeward(b)], true);
    },
    update(dt) { mud.v += (-200 * mud.sq - 7 * mud.v) * dt; mud.sq += mud.v * dt; },
    draw(g) { put(g, 'mud', mud.x, mud.y, { sx: 1 + mud.sq * 0.12, sy: Math.max(0.1, mud.rise * (1 + mud.sq * 0.2)) }); },
    over(g) { if (!mud.in || mud.in.front) return; g.save(); g.beginPath(); g.rect(0, mud.y + 3 * k, world.w, 60 * k); g.clip(); mud.draw(g); g.restore(); },
  });
  const quakeNear = () => { for (const b of life.near(mud, 4, L.s * 2)) { b.mud = Math.max(b.mud, 0.5); life.hop(b, 420); } };

  const sun = { ...spot([0.62, 0.185], [0.3, 0.2]), r: 58 * k, spin: 0, speed: 0.25, cool: 0, sq: 0, v: 0 };
  Object.assign(sun, {
    tap() {
      sun.speed = 6; sun.cool = 7; sun.v = 7; audio.tada(); audio.twang(); world.sing(3); fx.stars(sun.x, sun.y, 14, 80 * k);
      life.list.forEach((b, i) => world.after(i * 50, () => { if (!b.away) { b.cool = 6.5; if (!b.busy) life.hop(b, 420); audio.click(); } }));
    },
    take(b) {
      play(b, [arc(sun.x, sun.y + 20 * k, { time: 0.4, up: 60, front: true, land(o) { sun.v = -9; sun.speed = 9; audio.sizzle(); audio.boing(); life.call(o.id, 1, 1.3); sparks.smoke(o.x, o.y + o.s * 0.3, 7, { size: 18 * u, spread: 0.4 }); world.spray(o.x, o.y, ['#ffd93a', '#ff9f3c', '#fff0a0'], 18, 1.2); } }), ...glass({ from: 0.36 }), wait(0.02, null, o => { o.cool = 7; }), homeward(b)], true);
    },
    update(dt) { sun.speed += (0.25 - sun.speed) * dt * 1.2; sun.spin += sun.speed * dt; sun.cool = Math.max(0, sun.cool - dt); sun.v += (-190 * sun.sq - 8 * sun.v) * dt; sun.sq += sun.v * dt; },
    draw(g) {
      const y = sun.y - (1 - Math.min(1.1, sun.rise)) * 190 * k + Math.sin(world.time * 1.3) * 3 * u, s = 1 + sun.sq * 0.4;
      g.strokeStyle = '#fffdf4'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(sun.x, -10); g.lineTo(sun.x, y - 40 * k); g.stroke();
      put(g, 'rays', sun.x, y, { rot: sun.spin, k: s }); put(g, 'sun', sun.x, y, { k: s });
      drawFace(g, sun.x, y + 2 * k, 30 * k * s, { mood: sun.cool ? 'laugh' : 'smile', blink: Math.sin(world.time * 1.7) > 0.985 });
      if (sun.cool > 0) { const w = 30 * k * s; g.fillStyle = '#241f3d'; for (const d of [-1, 1]) { g.beginPath(); g.roundRect(sun.x + d * w * 0.48 - w * 0.4, y - w * 0.42, w * 0.8, w * 0.54, w * 0.2); g.fill(); } g.fillRect(sun.x - w, y - w * 0.4, w * 2, w * 0.13); }
    },
  });
  return [sun, barn, hay, mud];
}

// A spring between two points.
export function coil(g, x0, y0, x1, y1, r) {
  const a = Math.atan2(y1 - y0, x1 - x0), d = Math.hypot(x1 - x0, y1 - y0), n = 56;
  g.save(); g.translate(x0, y0); g.rotate(a); g.lineCap = g.lineJoin = 'round';
  for (const [w, c] of [[r * 0.62, '#4b4668'], [r * 0.34, '#d9deee']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= n; i++) { const q = i / n; g.lineTo(q * d + Math.cos(q * 50) * r * 0.5, Math.sin(q * 50) * r); } g.stroke(); }
  g.restore();
}
