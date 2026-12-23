// Space: a moon that turns gravity off, a planet to race around, a hole that eats
// everything and spits it out as big as the screen, and aliens in craters.

import { drawFace } from '../../../engine/face.js';
import { randFloat as rand, pick } from '../../../engine/rand.js';

export function space(world, life, { put, spot }) {
  const { audio, fx, sparks, L } = world, { u, k } = L, { arc, wait, glass, play, thump } = life, homeward = b => arc(() => b.hx, () => b.hy, { land: thump });

  // Nobody weighs anything for a while: they drift about, turn, and bump off the edges.
  const moon = { ...spot([0.44, 0.17], [0.42, 0.2]), r: 58 * k, on: 0, sq: 0, v: 0 };
  function drift(b) {
    let vx = rand(-1, 1) * 130 * u, vy = rand(-230, -90) * u, vr = rand(-1.6, 1.6), t = 0;
    b.front = true; b.busy = true; b.float = (x, y) => { vx += (b.x - x) * 5; vy += (b.y - y) * 5; vr += rand(-3, 3); };
    b.run = dt => {
      t += dt; b.x += vx * dt; b.y += vy * dt; b.rot += vr * dt; b.k += (1.15 - b.k) * dt * 2; const r = b.s * 0.42;
      for (const [out, back] of [[b.x < r, () => { b.x = r; vx = Math.abs(vx); }], [b.x > world.w - r, () => { b.x = world.w - r; vx = -Math.abs(vx); }], [b.y < r, () => { b.y = r; vy = Math.abs(vy); }], [b.y > L.floor - r, () => { b.y = L.floor - r; vy = -Math.abs(vy); }]]) if (out) { back(); b.vsq = -4; world.pulse('bump', 0.12, () => { audio.boing(); world.sing(1, 0.6); }); }
      if (moon.on > 0 && t < 9) return false;
      b.float = null; b.rot %= 6.283; play(b, [arc(() => b.hx, () => b.hy, { time: 0.5, up: 30, land: thump })], true); return false;
    };
  }
  Object.assign(moon, {
    tap() { if (moon.on > 0) { moon.v = 5; audio.shimmer(700); return; } moon.on = 5; moon.v = 8; audio.jet(); audio.sparkle(); world.sing(4); fx.stars(moon.x, moon.y, 14, 80 * k); life.list.filter(b => !b.busy && !b.held && !b.away && !b.act).forEach((b, i) => world.after(i * 60, () => { if (!b.busy && !b.held && !b.act && moon.on > 0) { drift(b); if (i % 3 === 0) life.call(b.id, 0.6, 1.2); } })); },
    take(b) { moon.v = -9; play(b, [arc(moon.x, moon.y - 10 * k, { time: 0.4, up: 60, front: true, land: () => { audio.trampoline(2); moon.v = -10; } }), arc(moon.x, moon.y - 10 * k, { time: 1.1, up: 210, spin: 12.566, ease: q => q, land: () => { audio.trampoline(5); moon.v = -12; world.sing(2); } }), ...glass({ from: 0.45 }), homeward(b)], true); },
    update(dt) { const was = moon.on; moon.on = Math.max(0, moon.on - dt); if (was && !moon.on) audio.plummet(0.6); moon.v += (-170 * moon.sq - 6 * moon.v) * dt; moon.sq += moon.v * dt; },
    draw(g) { const y = moon.y - (1 - Math.min(1.1, moon.rise)) * 200 * k + Math.sin(world.time) * 4 * u; g.strokeStyle = '#fffdf4'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(moon.x, -10); g.lineTo(moon.x, y - 44 * k); g.stroke(); if (moon.on > 0) { g.save(); g.globalAlpha = 0.3; g.fillStyle = '#fff6c9'; g.beginPath(); g.arc(moon.x, y, (66 + Math.sin(world.time * 8) * 8) * k, 0, 6.3); g.fill(); g.restore(); } put(g, 'moon', moon.x, y, { k: 1 + moon.sq * 0.3 }); drawFace(g, moon.x + 2 * k, y + 4 * k, 27 * k, { mood: moon.on > 0 ? 'laugh' : 'sleep' }); },
  });

  const ring = { ...spot([0.76, 0.37], [0.76, 0.38]), r: 70 * k, turn: 0, speed: 0.8, on: null, v: 0, sq: 0 };
  const orbit = (a, far = 1) => [ring.x + Math.cos(a) * 96 * k * far, ring.y + Math.sin(a) * 25 * k * far - Math.cos(a) * 20 * k];
  Object.assign(ring, {
    taken: () => ring.on, free(b) { if (ring.on === b) ring.on = null; },
    tap() { ring.speed = 14; ring.v = 8; audio.turbo(); world.sing(3); for (let i = 0; i < 4; i++) world.after(i * 110, () => { const a = rand(0, 6.283); sparks.burst(ring.x + Math.cos(a) * 90 * k, ring.y + Math.sin(a) * 70 * k, pick(['star', 'heart', 'rings']), 58 * k); }); },
    take(b) {
      if (ring.on) return false;
      ring.on = b; let a = 0;
      play(b, [arc(() => orbit(0)[0], () => orbit(0)[1], { time: 0.4, up: 50, k: 0.8, front: true, land: o => { audio.turbo(); life.call(o.id, 1, 1.15); } }),
        wait(2.7, (q, dt, o) => { a += dt * (4 + q * 11); const near = Math.sin(a), [x, y] = orbit(a, 1 + q * 0.5); o.x = x; o.y = y; o.k = 0.85 + near * 0.32 + q * 0.4; o.rot += dt * 5; o.front = near > -0.15; ring.behind = near <= -0.15; ring.speed = 6; world.pulse('orbit', 0.34 - q * 0.2, () => { world.sing(1); audio.whoosh(); }); world.pulse('otrail', 0.05, () => fx.stars(o.x, o.y, 1, 12 * u)); }),
        { time: 0.05, start() { ring.on = null; ring.v = -8; audio.twang(); } }, ...glass({ from: 0.34 }), homeward(b)], true);
    },
    update(dt) { ring.speed += (0.8 - ring.speed) * dt * 1.3; ring.turn += ring.speed * dt; ring.v += (-170 * ring.sq - 6 * ring.v) * dt; ring.sq += ring.v * dt; },
    draw(g) {
      const s = Math.min(1.1, ring.rise) * (1 + ring.sq * 0.25), half = back => { g.save(); g.translate(ring.x, ring.y); g.rotate(-0.22); g.scale(s, s); for (const [w, c] of [[25, '#fffdf4'], [18, '#ff8fc8'], [6, '#ffd6ec']]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.ellipse(0, 0, 88 * k, 24 * k, 0, back ? 3.14 : 0, back ? 6.283 : 3.14); g.stroke(); } g.fillStyle = '#fff3b0'; for (let i = 0; i < 5; i++) { const a = ring.turn + i * 1.257; if ((Math.sin(a) < 0) === back) { g.beginPath(); g.arc(Math.cos(a) * 88 * k, Math.sin(a) * 24 * k, 5 * k, 0, 6.3); g.fill(); } } g.restore(); };
      half(true); put(g, 'ball', ring.x, ring.y, { k: s }); drawFace(g, ring.x, ring.y - 14 * k, 21 * k * s, { mood: ring.speed > 3 ? 'dizzy' : 'smile' }); half(false);
    },
  });

  const hole = { ...spot([0.2, 0.44], [0.17, 0.52]), r: 72 * k, turn: 0, speed: 1, sq: 0, v: 0 }, inside = [];
  function swallow(b, i = 0) {
    let a = 0, d = 0; inside.push(b);
    play(b, [wait(0.02 + i * 0.15), { time: 0.95, start(o) { a = Math.atan2(o.y - hole.y, o.x - hole.x); d = Math.hypot(o.x - hole.x, o.y - hole.y); o.front = true; audio.slurp(0.5); life.call(o.id, 0.8, 1.2); }, at(q, dt, o) { const e = 1 - q * q; a += dt * (3 + 15 * q); o.x = hole.x + Math.cos(a) * d * e; o.y = hole.y + Math.sin(a) * d * e; o.k = 0.06 + 0.94 * e; o.rot += dt * 12; }, end(o) { o.alpha = 0; hole.v = 8; audio.pop(); } },
      wait(0.7, () => { hole.speed = 9; world.pulse('rumble', 0.3, () => { audio.rumble(); world.shake(7); }); }),
      // Out of nowhere, on another side of the page.
      { time: 0.06, start(o) { o.alpha = 1; o.x = rand(0.3, 0.7) * world.w; o.y = L.floor * rand(0.4, 0.7); o.k = 0.1; inside.splice(inside.indexOf(b), 1); hole.v = -9; audio.blast(); audio.bigBurp(0.6); world.spray(o.x, o.y, ['#c9a4ff', '#7fe3ff', '#ff9fd6', '#fff3b0'], 26, 1.6); world.sing(3); } }, ...glass({ from: 0.24 }), homeward(b)], true);
  }
  Object.assign(hole, {
    taken: () => inside.length > 0, free(b) { const i = inside.indexOf(b); if (i >= 0) inside.splice(i, 1); },
    tap() { hole.speed = 12; hole.v = 7; const some = life.near(hole, 3); if (inside.length || !some.length) { audio.slurp(0.4); audio.boing(); world.sing(1); return; } some.forEach((b, i) => { swallow(b, i); hole.guests.push({ b, run: b.run }); }); },
    take(b) { if (inside.length > 3) return false; hole.speed = 12; swallow(b); },
    update(dt) { hole.speed += (1 - hole.speed) * dt * 1.4; hole.turn += hole.speed * dt; hole.v += (-170 * hole.sq - 6 * hole.v) * dt; hole.sq += hole.v * dt; },
    draw(g) {
      const s = Math.min(1.1, hole.rise) * (1 + hole.sq * 0.3) * k; g.save(); g.translate(hole.x, hole.y); g.scale(s, s * 0.86); g.lineCap = 'round';
      g.fillStyle = '#fffdf4'; g.beginPath(); g.arc(0, 0, 68, 0, 6.3); g.fill(); g.fillStyle = '#2a1c66'; g.beginPath(); g.arc(0, 0, 63, 0, 6.3); g.fill();
      ['#ff7ac0', '#ffb84d', '#7fe3ff', '#b58df0', '#8fe06a'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); for (let j = 0; j <= 22; j++) { const q = j / 22, a = hole.turn + i * 1.257 + q * 3.6, r = 58 - q * 36; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); });
      g.fillStyle = '#0d0828'; g.beginPath(); g.arc(0, 0, 22, 0, 6.3); g.fill(); g.restore(); drawFace(g, hole.x, hole.y, 16 * s, { mood: 'oh', line: '#0d0828' });
    },
  });

  const base = spot([0.52, 0.9], [0.55, 0.94]), band = { x: base.x, y: base.y, ty: base.y - 20 * k, r: 88 * k, on: null, all: [-1, 0, 1].map((d, i) => ({ d, i, up: 0, v: 0, want: 0, x: base.x + d * (L.tall ? 84 : 110) * k, dx: 0 })) };
  Object.assign(band, {
    taken: () => band.on, free(b) { if (band.on === b) { band.on = null; band.dx = 0; band.all.forEach(o => { o.want = 0; }); } },
    tap(x) { const o = band.all.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)); o.want = 1; o.v = 9; audio.spring(o.i * 2); audio.giggle(); world.sing(1); fx.stars(o.x, o.y ?? band.y - 60 * k, 5, 34 * k); world.after(1500, () => { if (!band.on) o.want = 0; }); },
    // They climb out, carry it all the way across the page and back, cheering.
    take(b) {
      if (band.on) return false;
      band.on = b; band.all.forEach(o => { o.want = 1; o.v = 8; }); audio.spring(4); let t = 0;
      play(b, [arc(band.x, band.y - 110 * k - b.s * 0.12, { time: 0.45, up: 100, front: true, land: () => { audio.boing(); } }),
        wait(3.1, (q, dt, o) => { t += dt; const go = Math.sin(q * 6.283) * Math.min(world.w * 0.3, 260 * u); band.dx = go; o.x = band.x + go; o.y = band.y - 112 * k - o.s * 0.1 - Math.abs(Math.sin(t * 10)) * 26 * u; o.rot = Math.sin(t * 10) * 0.2; o.k = 1.1; world.pulse('cheer', 0.31, () => { audio.boing(); world.sing(1); if (Math.random() < 0.5) audio.giggle(); }); }),
        { time: 0.05, start() { band.on = null; band.dx = 0; audio.twang(); audio.tada(); band.all.forEach(o => { o.v = 9; world.after(900, () => { o.want = 0; }); }); } }, ...glass({ from: 0.36 }), homeward(b)], true);
    },
    update(dt) { for (const o of band.all) { o.v += ((o.want - o.up) * 170 - 9 * o.v) * dt; o.up = Math.max(0, o.up + o.v * dt); o.dx += ((band.dx || 0) - o.dx) * Math.min(1, dt * 9); } },
    draw(g) {
      for (const o of band.all) {
        const hop = band.on && o.up > 0.6 ? Math.abs(Math.sin(world.time * 10 + o.i)) * 16 * u : 0, x = o.x + (band.on ? o.dx - o.d * (o.up > 0.6 ? 46 : 0) * k : 0), y = band.y + (o.i === 1 ? 10 : 0) * k; o.y = y;
        put(g, 'rim', o.x, y, { k: Math.min(1, band.rise) * 0.95 });
        if (o.up < 0.03) { const e = Math.min(1, band.rise); g.fillStyle = '#fff'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(o.x + d * 9 * k, y + 1 * k, 5 * k * e, (Math.sin(world.time * 1.3 + o.i * 2) > 0.94 ? 1 : 6) * k * e, 0, 0, 6.3); g.fill(); } continue; }
        g.save(); if (!band.on || Math.abs(o.dx) < 2) { g.beginPath(); g.rect(o.x - 80 * k, y - 300 * k, 160 * k, 304 * k); g.clip(); } put(g, `alien${o.i}`, x, y + (1 - o.up) * 104 * k - hop, { sy: 1 + (o.up - 1) * 0.2, rot: Math.sin(world.time * 8 + o.i) * 0.06 }); g.restore();
      }
    },
  });
  return [moon, ring, hole, band];
}
