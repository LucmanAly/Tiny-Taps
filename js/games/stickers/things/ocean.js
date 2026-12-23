// The ocean: a whale with a fountain, an octopus that juggles, a clam that blows
// bubbles, and the fin of a shark, which is better left alone.

import { EATERS } from '../../../data/sharks.js';
import { animalArt } from '../../../data/animal-art.js';
import { makePuppet } from '../../../engine/puppet.js';
import { randFloat as rand, pick } from '../../../engine/rand.js';

const WET = ['#d8f5ff', '#8fdcff', '#ffffff'];
const picture = id => { const img = new Image(); img.src = animalArt(id); return img; };

export function ocean(world, life, { put, spot }) {
  const { audio, fx, L } = world, { u, k } = L, { arc, wait, glass, play, thump } = life, homeward = b => arc(() => b.hx, () => b.hy, { land: thump });
  let over = false;

  const wide = (L.tall ? 200 : 190) * k, whale = { ...spot([0.3, 0.235], [0.16, 0.36]), r: 76 * k, img: picture('whale'), jet: 0, sq: 0, v: 0, on: null };
  const hole = () => ({ x: whale.x - wide * 0.17, y: whale.y - wide * 0.24 + Math.sin(world.time * 1.4) * 5 * u });
  Object.assign(whale, {
    taken: () => whale.on, free(b) { if (whale.on === b) { whale.on = null; whale.high = null; } },
    tap() { whale.jet = Math.max(whale.jet, 1.5); whale.v = -7; audio.hose(); audio.foghorn(); world.sing(2); const h = hole(); for (const b of life.list) if (Math.abs(b.x - h.x) < L.s && !b.busy) life.hop(b, 800); world.after(500, () => { for (let i = 0; i < 7; i++) world.drip(rand(0, 1) * world.w, rand(0, 0.3) * L.floor); }); },
    // Up and down on the fountain, like a ball.
    take(b) {
      if (whale.on) return false;
      whale.on = b;
      play(b, [arc(() => hole().x, () => hole().y - b.s * 0.3, { time: 0.45, up: 70, front: true, land: () => { whale.jet = 3; audio.hose(); audio.splash(); whale.v = -9; } }),
        wait(2.5, (q, dt, o) => { const h = hole(), lift = Math.min(1, q * 6) * (0.75 + 0.25 * Math.sin(q * 22)); whale.high = h.y - lift * Math.min(h.y - o.s * 0.42, 260 * u); o.x = h.x + Math.sin(q * 15) * 20 * u; o.y = Math.max(o.s * 0.44, whale.high); o.rot += dt * 7; o.k = 1 + 0.35 * lift; whale.jet = 1; world.pulse('jet', 0.4, () => { audio.boing(); world.sing(1); }); world.pulse('jetwet', 0.07, () => world.spray(o.x, o.y + o.s * 0.4, WET, 3, 0.8)); }),
        ...glass({ from: 0.36 }), wait(0.02, null, o => { whale.on = null; whale.high = null; life.call(o.id, 0.8); }), homeward(b)], true);
    },
    update(dt) { whale.jet = Math.max(0, whale.jet - dt); whale.v += (-190 * whale.sq - 7 * whale.v) * dt; whale.sq += whale.v * dt; if (whale.jet > 0) world.pulse('rain', 0.05, () => { const h = hole(); world.spray(h.x, Math.max(20 * u, (whale.high ?? h.y - 150 * u)), WET, 2, 0.9); }); },
    draw(g) {
      if (whale.jet > 0) {
        const h = hole(), top = whale.high ?? Math.max(16 * u, h.y - 190 * u * Math.min(1, whale.jet * 2)), w = 15 * u; g.lineCap = 'round';
        for (const [c, z] of [['#d8f5ff', 1.6], ['#8fdcff', 1], ['#ffffff', 0.4]]) { g.strokeStyle = c; g.lineWidth = w * z; g.beginPath(); for (let i = 0; i <= 8; i++) { const q = i / 8; g.lineTo(h.x + Math.sin(world.time * 22 + i) * 4 * u * q, h.y + (top - h.y) * q); } g.stroke(); }
        g.fillStyle = '#eafaff'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(h.x + Math.sin(world.time * 13 + i * 1.3) * 30 * u, top + Math.abs(Math.cos(world.time * 9 + i)) * 12 * u, (9 + i % 2 * 5) * u, 0, 6.3); g.fill(); }
      }
      if (!whale.img.complete || !whale.img.naturalWidth) return;
      g.save(); g.translate(whale.x, whale.y + Math.sin(world.time * 1.4) * 5 * u - (1 - Math.min(1, whale.rise)) * 200 * k); g.rotate(Math.sin(world.time * 0.9) * 0.05); g.scale(1 - whale.sq * 0.4, 1 + whale.sq * 0.6); g.drawImage(whale.img, -wide / 2, -wide / 2, wide, wide); g.restore();
    },
  });

  const size = (L.tall ? 190 : 150) * k, octo = { ...spot([0.72, 0.7], [0.68, 0.78]), r: 74 * k, img: picture('octopus'), balls: [], sq: 0, v: 0, t: 0, turn: 0 };
  Object.assign(octo, {
    taken: () => octo.balls.length, free(b) { octo.balls = octo.balls.filter(q => q !== b && q.busy); },
    tap() { octo.v = 8; audio.raspberry(0.5); audio.giggle(); world.sing(1); for (let i = 0; i < 4; i++) world.after(90 + i * 70, () => { world.splat(rand(0.1, 0.9) * world.w, rand(0.15, 0.75) * L.floor, pick(['#4a3a78', '#5b4690', '#3a2d63']), rand(22, 46) * u); audio.splat(); }); },
    // It catches somebody, and then whoever is near, and juggles them all.
    take(b) {
      if (octo.balls.length) return false;
      octo.balls = [b, ...life.near(b, 2, world.small)]; octo.t = 0; audio.whistle(); octo.v = 6;
      octo.balls.forEach((o, i) => {
        const n = octo.balls.length, at = () => { const a = octo.turn + i / n * 6.283; return [octo.x + Math.cos(a) * size * 0.72, octo.y - size * 0.62 + Math.sin(a) * size * 0.62]; };
        play(o, [arc(() => at()[0], () => at()[1], { time: 0.45, up: 80, k: 0.85, front: true, land: q => life.call(q.id, 0.7, 1.15) }),
          wait(2.7, (q, dt, p) => { [p.x, p.y] = at(); p.rot += dt * 8; if (!i) { octo.turn += dt * (3 + q * 9); world.pulse('juggle', 0.3 - q * 0.17, () => { audio.boing(); world.sing(1); octo.v = -4; }); } }),
          { time: 0.05, start() { if (!i) { audio.twang(); octo.v = -9; world.shake(8); } } }, ...(i ? [] : glass({ from: 0.34 })), arc(() => o.hx, () => o.hy, { up: 160, spin: 6.283, land(q) { octo.balls = octo.balls.filter(p => p !== q); thump(q); } })], true);
      });
    },
    update(dt) { octo.v += (-180 * octo.sq - 7 * octo.v) * dt; octo.sq += octo.v * dt; octo.t += dt; },
    draw(g) { if (!octo.img.complete || !octo.img.naturalWidth) return; const busy = octo.balls.length ? 1 : 0; g.save(); g.translate(octo.x, octo.y + size * 0.36 + Math.sin(world.time * 1.7) * 4 * u); g.rotate(Math.sin(world.time * (busy ? 11 : 1.2)) * (busy ? 0.09 : 0.04)); g.scale(1 - octo.sq * 0.5, Math.max(0, Math.min(1.2, octo.rise)) * (1 + octo.sq * 0.6)); g.drawImage(octo.img, -size / 2, -size * 0.86, size, size); g.restore(); },
  });

  const clam = { ...spot([0.3, 0.93], [0.42, 0.95]), r: 72 * k, open: 0.12, want: 0.12, in: null, bubble: null, sq: 0, v: 0 };
  clam.ty = clam.y - 20 * k;
  Object.assign(clam, {
    taken: () => clam.in, free(b) { if (clam.in === b) clam.in = null; clam.bubble = null; clam.want = 0.12; },
    tap() { if (clam.in) { clam.v = 6; return; } clam.want = 1; audio.squeak(); audio.sparkle(); fx.stars(clam.x, clam.y - 40 * k, 12, 60 * k); world.sing(2); world.after(620, () => { if (clam.in) return; clam.want = 0; world.after(90, () => { audio.slap(); world.shake(6); clam.v = -8; fx.bubbles(clam.x, clam.y - 30 * k, 12, 17 * u); clam.want = 0.12; }); }); },
    take(b) {
      if (clam.in) return false;
      clam.in = b; clam.want = 1.2; audio.squeak();
      play(b, [arc(clam.x, clam.y - 24 * k, { time: 0.42, up: 110, k: 0.8, land: () => { clam.want = 0; audio.slap(); world.shake(9); } }), { ...arc(clam.x, clam.y - 14 * k, { time: 0.08, up: 0, k: 0.4, alpha: 0 }) },
        wait(1.1, () => world.pulse('clam', 0.2, () => { clam.v = pick([-8, 8]); audio.clack(rand(0, 5) | 0); fx.bubbles(clam.x, clam.y - 24 * k, 2, 11 * u); life.call(b.id, 0.35, 1.35); })),
        { time: 0.3, start(o) { clam.want = 1.3; audio.pop(); audio.bigBurp(0.6); o.alpha = 1; o.front = true; clam.bubble = { r: 0 }; world.sing(3); }, at(q, dt, o) { o.k = 0.4 + 0.7 * q; clam.bubble.r = o.s * o.k * 0.68; } },
        // It rises in a bubble until that bursts.
        { time: 2.2, start(o) { clam.want = 0.12; clam.in = null; o.f = [o.x, o.y]; o.vsq = 4; }, at(q, dt, o) { o.y = o.f[1] + (L.top + o.s * 0.8 - o.f[1]) * q; o.x = Math.max(o.s * 0.7, Math.min(world.w - o.s * 0.7, o.f[0] + Math.sin(q * 7) * 70 * u)); o.rot = Math.sin(q * 9) * 0.3; o.k = 1.1 + q * 0.4; clam.bubble.r = o.s * o.k * 0.68; clam.bubble.b = o; }, end(o) { burst(o); } },
        ...glass({ from: 0.3 }), homeward(b)], true);
    },
    update(dt) { clam.open += (clam.want - clam.open) * Math.min(1, dt * 16); clam.v += (-230 * clam.sq - 8 * clam.v) * dt; clam.sq += clam.v * dt; if (clam.bubble && clam.bubble.b && !clam.bubble.b.run) clam.bubble = null; },
    draw(g) {
      const { x, y, rise } = clam, s = Math.min(1.1, rise); put(g, 'shellUp', x, y - 16 * k, { sy: s * (0.62 + 0.38 * Math.min(1, clam.open)), rot: -clam.open * 0.08 }); if (clam.open > 0.2) { g.fillStyle = '#7a2f60'; g.beginPath(); g.ellipse(x, y - 14 * k, 64 * k, 22 * k * Math.min(1, clam.open), 0, 0, 6.3); g.fill(); g.fillStyle = '#fff6ea'; g.beginPath(); g.arc(x, y - 20 * k, 14 * k * Math.min(1, clam.open), 0, 6.3); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 4 * k, y - 25 * k, 4 * k, 0, 6.3); g.fill(); }
    },
    over(g) {
      put(g, 'shellLow', clam.x, clam.y - 8 * k, { sx: 1 + clam.sq * 0.1, sy: Math.min(1.1, clam.rise) * (1 + clam.sq * 0.14) });
      const o = clam.bubble; if (!o || !o.b) return; const { x, y } = o.b;
      g.save(); g.fillStyle = 'rgba(214,244,255,.3)'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4 * u; g.beginPath(); g.ellipse(x, y, o.r * (1 + Math.sin(world.time * 5) * 0.03), o.r * (1 - Math.sin(world.time * 5) * 0.03), 0, 0, 6.3); g.fill(); g.stroke(); g.lineWidth = 7 * u; g.beginPath(); g.arc(x, y, o.r * 0.78, 3.5, 4.4); g.stroke(); g.restore();
    },
  });
  function burst(o) { clam.bubble = null; audio.pop(); audio.splash(); fx.burst(o.x, o.y, '#bfeeff', o.s * 0.8, 16); world.shake(5); }

  // The shark swims straight through the page, as big as it, snapping at everybody.
  const shark = { ...spot([0.9, 0.42], [0.93, 0.52]), r: 58 * k, big: true, x1: 0, t: -1, puppet: null, eaten: null, open: 0 };
  makePuppet(EATERS[2], Math.min(640, L.giant * 1.3 * world.dpr)).then(p => { if (!over) shark.puppet = p; });
  const long = Math.min(world.small * 1.5, L.floor * 1.1);
  Object.assign(shark, {
    taken: () => shark.t >= 0,
    tap() { shark.go(null); },
    take(b) { return shark.go(b); },
    go(b) {
      if (shark.t >= 0 || !shark.puppet) { audio.glug(); return false; }
      shark.t = 0; shark.eaten = null; shark.prey = b; audio.rumble(); world.sing(2); life.list.forEach(o => { if (!o.busy) { o.cool = 0; life.hop(o, 400); } });
      if (b) play(b, [wait(5, (q, dt, o) => { o.rot = Math.sin(world.time * 40) * 0.08; })], true);
      return true;
    },
    update(dt) {
      if (shark.t < 0) return;
      shark.t += dt; const from = world.w + long * 0.62, to = -long * 0.72, q = (shark.t - 0.35) / 2.5; shark.x1 = from + (to - from) * Math.max(0, q); shark.y1 = (L.top + L.floor) * 0.5 + Math.sin(shark.t * 2.2) * 40 * u;
      shark.open = Math.max(0, Math.sin(shark.t * 11)) * 1.1; if (q > 0) world.pulse('snap', 0.57, () => { audio.chomp(); world.shake(8); world.sing(1); }); world.pulse('wake', 0.08, () => fx.bubbles(shark.x1 + rand(-0.3, 0.4) * long, shark.y1 + rand(-0.2, 0.2) * long, 1, 13 * u));
      const mx = shark.x1 - long * 0.36;
      // They dart out of the way; the one that was thrown to it is swallowed whole.
      for (const o of [...life.list]) {
        if (o.held || o.act || o.away || Math.abs(o.x - mx) > 40 * u + long * 0.06 || o === shark.eaten) continue;
        if (o === shark.prey && q > 0 && q < 0.8) { shark.eaten = o; audio.slurp(0.4); play(o, [arc(() => shark.x1 - long * 0.3, () => shark.y1 + long * 0.04, { time: 0.14, up: 0, k: 0.5, alpha: 0 }), wait(6, (z, d, p) => { p.x = Math.max(p.s, shark.x1); p.y = shark.y1; })], true); continue; }
        if (o.busy || o === shark.prey) continue;
        const up = o.y < shark.y1 ? -1 : 1; play(o, [arc(o.x + rand(20, 90) * u, Math.max(o.s * 0.5, Math.min(L.floor, o.y + up * L.s * 1.1)), { time: 0.24, up: 10, spin: up * 6.283, front: true }), wait(0.7, (z, d, p) => { p.rot = Math.sin(z * 50) * 0.12; }), homeward(o)], true); if (Math.random() < 0.6) life.call(o.id, 0.7, 1.3);
      }
      if (shark.eaten && q > 0.62 && !shark.burped) { shark.burped = true; const o = shark.eaten; shark.open = 1.2; audio.bigBurp(1.1); world.shake(17); o.alpha = 1; o.x = Math.max(o.s * 0.6, shark.x1 - long * 0.4); o.y = shark.y1; o.k = 0.7; fx.bubbles(o.x, o.y, 16, 20 * u); world.sing(3); play(o, [...glass({ from: 0.34 }), homeward(o)], true); }
      if (q > 1) { if (shark.prey && shark.prey !== shark.eaten && shark.prey.busy) life.goHome(shark.prey); shark.t = -1; shark.prey = shark.eaten = null; shark.burped = false; audio.tada(); life.list.forEach(o => { if (!o.busy) life.hop(o, 560); }); }
    },
    draw(g) {
      if (shark.t >= 0) return;
      // Only the fin shows, going to and fro.
      const x = shark.x + Math.sin(world.time * 0.7) * 12 * u, y = shark.y + Math.sin(world.time * 1.6) * 4 * u; g.save(); g.translate(x, y); g.scale(k * Math.min(1, shark.rise), k * Math.min(1.1, shark.rise)); g.fillStyle = '#3f83c6'; g.strokeStyle = '#fffdf4'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(38, 26); g.quadraticCurveTo(30, -22, 34, -58); g.quadraticCurveTo(-22, -38, -40, 26); g.closePath(); g.stroke(); g.fill(); g.strokeStyle = '#6b4a3a'; g.lineWidth = 2.5; g.stroke(); g.strokeStyle = '#eafaff'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-58, 28); g.quadraticCurveTo(-40, 18, -22, 28); g.quadraticCurveTo(-4, 38, 14, 28); g.quadraticCurveTo(32, 18, 54, 28); g.stroke(); g.restore();
    },
    front(g) { if (shark.t < 0.35 || !shark.puppet) return; g.save(); g.translate(shark.x1, shark.y1); shark.puppet.draw(g, long, { open: shark.open, fat: shark.eaten && !shark.burped ? 0.5 : 0, swim: world.time * 8 }); g.restore(); },
    stop() { over = true; },
  });
  return [whale, shark, octo, clam];
}
