// The jungle: a slide down a waterfall, a palm that is a catapult, a vine to swing on,
// and a flower that swallows whoever comes too close.

import { randFloat as rand, pick } from '../../../engine/rand.js';

const LEAF = ['#54a04a', '#7cc763', '#b9e58a'], WET = ['#d8f5ff', '#8fdcff', '#ffffff'];

export function jungle(world, life, { put, spot }) {
  const { audio, fx, sparks, L } = world, { u, k } = L, { arc, wait, glass, play, thump } = life, homeward = b => arc(() => b.hx, () => b.hy, { land: thump });

  const falls = { ...spot([0.24, 0.66], [0.14, 0.86]), r: 92 * k, in: null, sq: 0, v: 0 };
  falls.ty = falls.y - 70 * k;
  const lip = { x: falls.x + 2 * k, y: falls.y - 222 * k };
  const splash = big => {
    audio.splash(); if (big) { audio.crash(); world.shake(14); world.wave(); } fx.splash(falls.x, falls.y, big ? 30 : 14, big ? 1.7 : 1); world.spray(falls.x, falls.y, WET, big ? 34 : 12, big ? 1.7 : 1, 200); falls.v = big ? 10 : 6;
  };
  Object.assign(falls, {
    taken: () => falls.in, free(b) { if (falls.in === b) falls.in = null; },
    tap() { splash(false); world.sing(2); for (const b of life.near(falls, 3, L.s * 2)) life.hop(b, 560); for (let i = 0; i < 3; i++) world.drip(rand(0, 1) * world.w, rand(0, 0.4) * L.floor); },
    take(b) {
      if (falls.in) return false;
      falls.in = b;
      play(b, [arc(lip.x, lip.y - b.s * 0.2, { time: 0.5, up: 70, front: true, land: o => { life.call(o.id, 1); o.vsq = -6; } }), wait(0.28, (q, dt, o) => { o.rot = Math.sin(q * 30) * 0.12; }),
        { time: 0.55, start(o) { audio.plummet(0.5); audio.hose(); o.f = o.y; }, at(q, dt, o) { o.y = o.f + (falls.y - o.f - o.s * 0.1) * q * q; o.rot = q * 6.283; world.pulse('slide', 0.04, () => world.spray(o.x, o.y, WET, 4, 0.8)); }, end(o) { o.rot = 0; o.vsq = -11; splash(true); world.sing(4); } },
        wait(0.3, (q, dt, o) => { o.y = falls.y - o.s * (0.1 - 0.12 * Math.sin(q * 3.14)); }), { ...homeward(b), end(o) { o.rot = 0; falls.in = null; thump(o); } }], true);
    },
    update(dt) { falls.v += (-200 * falls.sq - 7 * falls.v) * dt; falls.sq += falls.v * dt; world.pulse('spray', 0.24, () => { if (falls.rise > 0.8) fx.bubbles(falls.x + rand(-36, 36) * k, falls.y - 4 * k, 1, 6 * u); }); },
    draw(g) {
      const { x, y, rise } = falls, hi = 206 * k * rise, w = 34 * k;
      put(g, 'cliff', x, y, { sy: rise }); put(g, 'pool', x, y + 6 * k, { sx: 1 + falls.sq * 0.1, sy: Math.max(0.1, rise * (1 + falls.sq * 0.16)) });
      // The water runs in stripes.
      g.save(); g.beginPath(); g.moveTo(x - w * 0.8, y - hi - 12 * k); g.quadraticCurveTo(x, y - hi - 24 * k, x + w * 0.8, y - hi - 12 * k); g.lineTo(x + w * 1.1, y + 4 * k); g.lineTo(x - w * 1.1, y + 4 * k); g.closePath(); g.fillStyle = '#7fd3f7'; g.fill(); g.clip();
      g.strokeStyle = '#ffffff'; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const c = x + (i - 3) * w * 0.32; g.lineWidth = (i % 2 ? 6 : 3.5) * k; g.globalAlpha = 0.75; g.setLineDash([38 * k, 26 * k]); g.lineDashOffset = -world.time * 330 * k - i * 23 * k; g.beginPath(); g.moveTo(c, y - hi - 22 * k); g.lineTo(x + (i - 3) * w * 0.4, y + 4 * k); g.stroke(); }
      g.restore(); g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { g.globalAlpha = 0.85; g.beginPath(); g.arc(x + (i - 2.5) * w * 0.42, y + 2 * k + Math.sin(world.time * 9 + i * 2) * 3 * k, (8 + Math.sin(world.time * 7 + i) * 3) * k * Math.min(1, rise), 0, 6.3); g.fill(); } g.globalAlpha = 1;
    },
  });

  const tree = { ...spot([0.86, 0.68], [0.88, 0.8]), r: 78 * k, bend: 0, v: 0, on: null, fruit: [] };
  tree.ty = tree.y - 90 * k;
  const crown = () => ({ x: tree.x + Math.sin(tree.bend) * 140 * k - 8 * k, y: tree.y - Math.cos(tree.bend) * 140 * k });
  Object.assign(tree, {
    taken: () => tree.on, free(b) { if (tree.on === b) { tree.on = null; tree.flex = null; audio.twang(); } },
    tap() {
      if (tree.on) return;
      tree.v = pick([-7, 7]); audio.rustle(); audio.boing(); world.sing(2); const c = crown();
      for (let i = 0; i < 4; i++) world.after(i * 90, () => { if (tree.fruit.length < 14) tree.fruit.push({ x: c.x + rand(-34, 34) * k, y: c.y + 20 * k, vx: rand(-330, 60) * u, vy: rand(-260, -40) * u, r: 13 * k, c: pick(['#ffd93a', '#ff8a3a', '#ff5a6a', '#b06ad0']), t: 0, hit: 0 }); });
      world.spray(c.x, c.y, LEAF, 14, 0.9);
    },
    // It climbs up, the tree bends down to the ground, and lets go.
    take(b) {
      if (tree.on) return false;
      tree.on = b; tree.flex = 0;
      play(b, [arc(() => crown().x, () => crown().y - b.s * 0.24, { time: 0.45, up: 90, front: true, land: () => { audio.rustle(); } }),
        wait(0.95, (q, dt, o) => { tree.flex = -1.15 * q * (2 - q); const c = crown(); o.x = c.x; o.y = c.y - o.s * 0.24; o.rot = tree.bend * 0.6; world.pulse('bend', 0.16, () => audio.strain(Math.round(q * 6))); }),
        { time: 0.09, start(o) { tree.flex = null; tree.v = 26; audio.twang(); audio.whoosh(); life.call(o.id, 1, 1.2); world.sing(3); world.spray(o.x, o.y, LEAF, 22, 1.5); } }, ...glass({ from: 0.34 }), { ...homeward(b), end(o) { o.rot = 0; tree.on = null; thump(o); } }], true);
    },
    update(dt) {
      if (tree.on && tree.flex != null) { tree.bend += (tree.flex - tree.bend) * Math.min(1, dt * 14); tree.v = 0; } else { tree.v += (-130 * tree.bend - 3.4 * tree.v) * dt; tree.bend += tree.v * dt; }
      // Fruit bounces off heads.
      for (const f of tree.fruit) {
        f.t += dt; f.vy += 1500 * u * dt; f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.y > L.floor - f.r) { f.y = L.floor - f.r; if (f.vy > 160 * u) audio.pop(); f.vy *= -0.6; f.vx *= 0.8; }
        const b = f.vy > 0 && f.t > f.hit && life.at(f.x, f.y, 0.4);
        if (b) { f.hit = f.t + 0.4; f.vy = -rand(420, 620) * u; f.vx = (f.x - b.x) * 4 + rand(-90, 90) * u; b.vsq = -7; b.dizzy = 1.2; audio.boing(); world.sing(1); fx.stars(f.x, f.y, 3, 24 * u); }
      }
      tree.fruit = tree.fruit.filter(f => f.t < 5 && f.x > -40 && f.x < world.w + 40);
    },
    draw(g) { put(g, 'palm', tree.x, tree.y, { rot: tree.bend + Math.sin(world.time * 1.2) * 0.02, sy: tree.rise }); },
    over(g) { for (const f of tree.fruit) { g.save(); g.globalAlpha = Math.min(1, (5 - f.t) * 3); g.fillStyle = f.c; g.strokeStyle = '#fffdf4'; g.lineWidth = 3 * u; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(f.x - f.r * 0.3, f.y - f.r * 0.35, f.r * 0.24, 0, 6.3); g.fill(); g.restore(); } },
  });

  const vine = { root: world.w * (L.tall ? 0.58 : 0.5), len: L.floor * (L.tall ? 0.33 : 0.42), a: 0.2, v: 0, r: 46 * u, x: 0, y: 0, on: null };
  const tip = () => { vine.x = vine.root + Math.sin(vine.a) * vine.len; vine.y = Math.cos(vine.a) * vine.len * vine.rise; };
  Object.assign(vine, {
    taken: () => vine.on, free(b) { if (vine.on === b) vine.on = null; },
    tap(x) { vine.v += (x > vine.x ? -1 : 1) * 6; audio.whoosh(); audio.pluck(); world.sing(1); },
    take(b) {
      if (vine.on) return false;
      vine.on = b; vine.v = 3;
      play(b, [arc(() => vine.x, () => vine.y + b.s * 0.3, { time: 0.34, up: 60, front: true, land: o => { audio.strain(2); life.call(o.id, 1); } }),
        wait(2.4, (q, dt, o) => { vine.v += Math.sign(vine.v || 1) * dt * 5.4; o.x = vine.x + Math.sin(vine.a) * o.s * 0.3; o.y = vine.y + Math.cos(vine.a) * o.s * 0.3; o.rot = -vine.a * 0.9; o.k = 1 + q * 0.5; world.pulse('swing', 0.62, () => { audio.whoosh(); world.sing(1); }); }),
        { time: 0.05, start(o) { vine.on = null; life.call(o.id, 1, 1.25); audio.twang(); } }, ...glass({ from: 0.34 }), homeward(b)], true);
    },
    update(dt) { vine.v += (-13 * Math.sin(vine.a) - 0.55 * vine.v) * dt; vine.a = Math.max(-1.25, Math.min(1.25, vine.a + vine.v * dt)); if (!vine.on && Math.abs(vine.v) < 0.4 && Math.abs(vine.a) < 0.1) vine.v += 0.5 * Math.sign(vine.v || 1); tip(); },
    draw(g) {
      const bend = -vine.v * 9 * u, mx = (vine.root + vine.x) / 2 + bend, my = vine.y * 0.55; g.lineCap = 'round';
      for (const [w, c] of [[13 * u, '#fffdf4'], [8 * u, '#3f8f4c'], [2.5 * u, '#8fd06a']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(vine.root, -12); g.quadraticCurveTo(mx, my, vine.x, vine.y); g.stroke(); g.beginPath(); g.arc(vine.x, vine.y + 15 * u, 15 * u, 0, 6.3); g.stroke(); }
      g.fillStyle = '#66b356'; for (let i = 1; i < 6; i++) { const q = i / 6, x = (1 - q) ** 2 * vine.root + 2 * q * (1 - q) * mx + q * q * vine.x, y = 2 * q * (1 - q) * my + q * q * vine.y; g.beginPath(); g.ellipse(x + (i % 2 ? 10 : -10) * u, y, 11 * u, 5.5 * u, i % 2 ? 0.5 : -0.5, 0, 6.3); g.fill(); }
    },
  });

  const plant = { ...spot([0.7, 0.97], [0.62, 0.99]), r: 74 * k, gape: 0.5, want: 0.45, fat: 0, chew: 0, a: 0, in: null };
  plant.ty = plant.y - 116 * k;
  const mouth = () => ({ x: plant.x + Math.sin(plant.a) * 20 * k - 46 * k, y: plant.y - 124 * k });
  Object.assign(plant, {
    taken: () => plant.in, free(b) { if (plant.in === b) { plant.in = null; plant.fat = 0; plant.want = 0.45; } },
    tap() { if (plant.in) return; plant.gape = 1.25; plant.want = 0; world.after(110, () => { audio.chomp(); audio.slap(); world.shake(6); plant.a = -0.2; }); world.after(420, () => { plant.want = 0.45; audio.giggle(); }); world.spray(mouth().x, mouth().y, ['#ff8fb8', '#ffd0e2', '#fff'], 12, 1); world.sing(1); },
    take(b) {
      if (plant.in) return false;
      plant.in = b; plant.want = 1.3; audio.unstick();
      play(b, [arc(() => mouth().x, () => mouth().y, { time: 0.4, up: 70, k: 0.7, spin: 6.283, land: () => { plant.want = 0; audio.chomp(); audio.slurp(0.3); world.shake(8); } }), { ...arc(() => mouth().x, () => mouth().y, { time: 0.1, up: 0, k: 0.3, alpha: 0 }) },
        wait(1.5, q => { plant.fat = q; world.pulse('chew', 0.24, () => { plant.gape = 0.34; audio.chomp(); world.sing(1); if (Math.random() < 0.6) life.call(b.id, 0.45, 1.3); }); }),
        { time: 0.3, start() { plant.want = 1.5; audio.strain(6); } }, { time: 0.05, start(o) { o.alpha = 1; const m = mouth(); o.x = m.x; o.y = m.y; o.k = 0.5; plant.fat = 0; plant.in = null; plant.a = 0.5; plant.want = 0.45; audio.bigBurp(1); world.shake(17); world.spray(m.x, m.y, ['#ff8fb8', '#ffd0e2', '#fff', '#f0568c'], 34, 1.6); sparks.smoke(m.x, m.y, 5, { size: 20 * u, spread: 0.4 }); world.sing(3); } }, ...glass({ from: 0.36 }), homeward(b)], true);
    },
    update(dt) { plant.gape += (plant.want - plant.gape) * Math.min(1, dt * 15); const f = world.finger(), to = f ? Math.max(-0.4, Math.min(0.3, (f.x - plant.x) / (400 * u))) : Math.sin(world.time * 1.4) * 0.09; plant.a += (to - plant.a) * Math.min(1, dt * 5); },
    draw(g) {
      put(g, 'stem', plant.x, plant.y, { sy: plant.rise, rot: plant.a * 0.2 }); const x = plant.x + Math.sin(plant.a) * 20 * k, y = plant.y - 122 * k * plant.rise, s = Math.min(1, plant.rise) * (1 + plant.fat * 0.45 + Math.sin(world.time * 26) * 0.04 * plant.fat), t = plant.a * 0.5;
      put(g, 'jawLow', x, y, { rot: t - plant.gape * 0.42, k: s }); put(g, 'jawUp', x, y, { rot: t + plant.gape * 0.62, k: s });
      // Two eyes on the upper jaw.
      g.save(); g.translate(x, y); g.rotate(t + plant.gape * 0.62); g.scale(k * s, k * s); for (const [ex, ey] of [[-34, -72], [-70, -70]]) { g.fillStyle = '#ffffff'; g.strokeStyle = '#6b4a3a'; g.lineWidth = 3; g.beginPath(); g.arc(ex, ey, 14, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = '#3a3357'; g.beginPath(); g.arc(ex - 3, ey + 2, 7, 0, 6.3); g.fill(); } g.restore();
    },
  });
  return [vine, falls, tree, plant];
}
