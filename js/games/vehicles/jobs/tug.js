// The tractor. The most enormous vegetable in the world will not come out of
// the ground. Every touch is a tug on the rope, and with every few tugs another
// friend hangs on. Out it shoots, over the clouds, comes down as big as the
// screen, and then everybody takes a bite.

import { drawFace } from '../../../engine/face.js';
import { ink, painted, rng } from '../../../engine/storybook.js';
import { put } from '../../../engine/cutouts.js';
import { limb } from '../fleet.js';
import { clamp, clump, drawSomeone, hill, mix, moveSomeone, pieces, rand, someone, step } from './kit.js';

// Hanging down from its crown at (0, 0); about 300 long.
const LEAVES = '<path d="M-6,6 C-46,-40 -96,-52 -118,-110 C-74,-104 -44,-82 -22,-40 C-34,-92 -30,-140 -2,-176 C26,-140 32,-92 20,-40 C44,-84 76,-106 118,-112 C96,-52 46,-40 8,6 Z"';
const VEG = [
  { body: '<path d="M-78,4 C-60,-26 60,-26 78,4 C90,60 44,190 8,286 Q0,302 -8,286 C-44,190 -90,60 -78,4 Z"', color: '#ff9234', deep: '#e06f16', marks: '<path d="M-66,62 q26,12 44,4 M22,96 q22,6 36,-2 M-40,142 q20,9 32,3 M4,190 q14,5 22,0"/>', face: [0, 78, 50], long: 296 },
  { body: '<path d="M-40,2 C-128,14 -136,150 -56,204 C-26,224 -12,250 0,298 C12,250 26,224 56,204 C136,150 128,14 40,2 C16,-6 -16,-6 -40,2 Z"', color: '#f0628f', deep: '#c43c70', marks: '<path d="M-84,150 q36,28 60,22 M30,176 q30,-2 44,-22"/>', face: [0, 88, 56], long: 298 },
  { body: '<path d="M-60,2 C-130,24 -116,120 -84,190 C-58,250 -30,286 0,290 C30,286 58,250 84,190 C116,120 130,24 60,2 C30,-10 -30,-10 -60,2 Z"', color: '#fff3d6', deep: '#b98be0', marks: '<path d="M-60,206 q32,14 50,8 M18,232 q18,2 30,-8"/>', face: [0, 104, 54], long: 292, blush: true },
];
const vegArt = v => ({ vb: [-134, -20, 268, 330], body: painted(`${v.body} fill="${v.color}" ${ink(5)}/>${v.blush ? '<path d="M-60,2 C-104,18 -112,56 -108,86 C-50,58 50,58 108,86 C112,56 104,18 60,2 C30,-10 -30,-10 -60,2 Z" fill="#c79bf2" opacity=".85"/>' : ''}<g fill="none" stroke="${v.deep}" stroke-width="7" stroke-linecap="round" opacity=".7">${v.marks}</g><path d="M-52,30 C-62,70 -52,120 -34,160" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".35"/>`) });
const leafArt = () => ({ vb: [-126, -184, 252, 200], body: painted(`${LEAVES} fill="#6fbf5a" ${ink(5)}/><path d="M0,0 C-2,-60 -4,-110 -2,-160 M-6,0 C-40,-46 -74,-70 -104,-100 M8,0 C40,-46 74,-74 106,-102" fill="none" stroke="#4b9a45" stroke-width="6" stroke-linecap="round"/>`) });
function fieldArt(L, place, top) {
  const r = rng(12), u = L.u, w = L.w + 60 * u, h = L.h - top + 40;
  let bits = '', grass = '';
  for (let i = 0; i < 60; i++) bits += `<ellipse cx="${r() * w - 30 * u}" cy="${top + 30 * u + r() * (h - 40 * u)}" rx="${(4 + r() * 13) * u}" ry="${(3 + r() * 7) * u}" fill="${['#8a5a34', '#b07c4a', '#c9a884', '#7a4c2a'][Math.floor(r() * 4)]}" opacity=".8"/>`;
  for (let x = -20 * u; x < w; x += 15 * u) grass += `<path d="M${x},${top + 5 * u} q${(r() - 0.5) * 14 * u},${-16 * u} ${(r() - 0.5) * 20 * u},${-(16 + r() * 14) * u}" fill="none" stroke="${place.snow ? '#d9ecf6' : place.dark ? '#4b8a80' : '#69b455'}" stroke-width="${5 * u}" stroke-linecap="round"/>`;
  return { vb: [-30 * u, top - 34 * u, w, h + 34 * u], body: painted(`<rect x="${-40 * u}" y="${top}" width="${w + 20 * u}" height="${h}" fill="#9c6a3e" ${ink(4 * u)}/>${bits}<rect x="${-40 * u}" y="${top - 4 * u}" width="${w + 20 * u}" height="${19 * u}" fill="${place.snow ? '#f4fbff' : place.dark ? '#3f7a72' : '#83c96c'}"/>${grass}`, { wobble: false }) };
}
const soilAt = L => L.tall ? L.top + (L.ground - L.top) * 0.52 : L.h * 0.5;
// Where the hungry crowd bites, from the tip up to the leaves.
const BITES = [[0, 262], [-46, 206], [46, 200], [-58, 138], [58, 130], [0, 128], [-60, 66], [60, 60], [0, 60], [-20, 24], [30, 24]];

export const tug = {
  friends: level => [2, 3, 4][level - 1],
  art: (L, place) => { const top = soilAt(L), long = (L.h - top) * 0.92; return { field: [fieldArt(L, place, top), 1], leaves: [leafArt(), Math.min(1.8 * L.u, long / 200)], ...Object.fromEntries(VEG.map((v, i) => [`veg${i}`, [vegArt(v), Math.min(L.h * 0.74 / 300, 3)]])) }; },
  create(world, { art, pics, level, place, L }) {
    const { audio, fx, sparks } = world, u = L.u, top = soilAt(L), kind = Math.floor(Math.random() * VEG.length), veg = VEG[kind], clods = pieces();
    const long = (L.h - top) * (L.tall ? 0.94 : 1.05), k0 = Math.min(long / veg.long, L.w * 0.56 / 250), cx = L.w * (L.tall ? 0.27 : 0.3), need = [6, 8, 10][level - 1];
    const crew = pics.map((p, i) => ({ ...someone(p, L.w * (L.tall ? 0.56 + i * 0.14 : 0.52 + i * 0.09), top + 4 * u, world.small * 0.2), hang: false }));
    const park = { x: L.w * (L.tall ? 0.74 : 0.74), y: top + 5 * u, k: L.park * (L.tall ? 0.92 : 0.95) };
    let pulls = 0, strain = 0, rise = 0, over = 0, bites = [], eaten = 0, flesh = null, pen = null, holding = 0;
    const S = world.small * 0.2, giantK = Math.min(L.h * (L.tall ? 0.6 : 0.68) / (veg.long + 120), L.w * 0.8 / 250);
    const job = {
      park, focus: { x: L.w * (L.tall ? 0.46 : 0.42), y: top + 10 * u, r: Math.min(L.w * 0.5, L.h * 0.4) }, live: false, done: false, ending: false, left: need,
      start(rig) { job.rig = rig; audio.puttPutt(); },
      targets: () => [{ x: job.rig ? job.rig.x : park.x, y: top - 60 * u, r: 70 * u }],
      down(x, y) { if (job.ending) { if (flesh) bite(x, y); return true; } pull(); holding = 0; return true; },
      move() {},
      update(dt) {
        clods.update(dt, job.ending ? L.ground + 10 * u : top + 10 * u);
        for (const o of crew) if (!o.hang && !o.gone) moveSomeone(o, dt, world);
        strain = Math.max(0, strain - dt * 2.6);
        rise = mix(rise, pulls / need, Math.min(1, dt * 9));
        if (!job.live) return;
        const { rig } = job;
        if (!job.ending) {
          if (world.fingers.size && (holding += dt) > 0.42) { holding = 0; pull(); }
          rig.x = park.x + Math.sin(Math.min(1, strain) * Math.PI) * 26 * u; rig.rot = -0.1 * strain; rig.speed = strain > 0 ? 900 * strain : 0;
          rig.look = [-1, 0.2]; rig.wild = strain * 2.4;
          world.pulse('fumes', 0.2, () => { const [sx, sy] = rig.at(...rig.v.chimney); sparks.smoke(sx, sy, 1, { spread: 0.08, up: 0.12, size: (14 + strain * 18) * u, ttl: 0.8 }); });
        } else finale(dt);
      },
      draw(g, rig, coming) {
        if (coming) hill(g, L, top + 4 * u, '#9c6a3e', place.snow ? '#f4fbff' : place.dark ? '#3f7a72' : '#83c96c');
        if (!job.ending || over < 1.1) scene(g, rig); else feast(g, rig);
        clods.draw(g, clump);
      },
    };
    function pull() {
      if (pulls >= need) return;
      pulls++; job.left = need - pulls; strain = 1;
      const { rig } = job;
      audio.strain(pulls); audio.rev(pulls); rig.squash(0.8); rig.feel('oh', 0.4); world.shake(5 + pulls);
      for (let i = 0; i < 5; i++) clods.add({ x: cx + rand(-60, 60) * u, y: top, vx: rand(-260, 260) * u, vy: rand(-480, -200) * u, r: rand(5, 11) * u, color: ['#a06a3a', '#7a4c28', '#bd8650'][i % 3], ttl: 1 });
      sparks.smoke(rig.x - 90 * rig.k, top, 3, { spread: 0.25, size: 24 * u, tint: 'dust', ttl: 0.7 });
      const next = crew.find(o => !o.hang);
      if (next && pulls % Math.floor(need / crew.length) === 0) { next.hang = true; audio.boing(); world.voiceOf(next.pic.card) || audio.giggle(); fx.stars(next.x, next.y - S * 0.5, 8, 50); }
      if (pulls >= need) world.after(260, pop);
    }
    function pop() {
      job.ending = true; over = 0;
      audio.boom(); audio.pluck(); audio.plummet(1); world.shake(30);
      fx.stars(cx, top, 22, 160 * u);
      for (let i = 0; i < 34; i++) clods.add({ x: cx + rand(-70, 70) * u, y: top, vx: rand(-620, 620) * u, vy: rand(-1250, -350) * u, r: rand(7, 20) * u, color: ['#a06a3a', '#7a4c28', '#bd8650'][i % 3], ttl: 2 });
      sparks.smoke(cx, top, 12, { spread: 0.6, size: 46 * u, tint: 'dust' });
      job.rig.flipOver(2); job.rig.feel('dizzy', 3);
    }
    const crownY = () => top + 6 * u - rise * veg.long * k0 * 0.36 - Math.sin(Math.min(1, strain) * Math.PI) * 20 * u;
    function plant(g, x, y, k, rot, mood) {
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
      if (art.leaves) g.drawImage(art.leaves.canvas, ...art.leaves.vb);
      const s = art[`veg${kind}`];
      if (flesh) g.drawImage(flesh, ...s.vb); else if (s) g.drawImage(s.canvas, ...s.vb);
      if (mood) drawFace(g, ...veg.face, { mood, look: [Math.sin(world.time * 1.7), -0.5] });
      g.restore();
    }
    function scene(g, rig) {
      const y = job.ending ? top - over * over * L.h * 1.6 - over * 500 * u : crownY(), rot = Math.sin(world.time * 40) * 0.03 * strain + (job.ending ? over * 2 : 0);
      if (art.field) g.drawImage(art.field.canvas, ...art.field.vb);
      // The hole it sits in.
      g.fillStyle = '#5b3a24'; g.beginPath(); g.ellipse(cx, top + 14 * u, 92 * k0, 20 * u, 0, 0, 7); g.fill();
      g.fillStyle = '#6d4629'; g.beginPath(); g.moveTo(cx - 92 * k0, top + 14 * u); g.quadraticCurveTo(cx - 84 * k0, top + veg.long * k0 * 0.7, cx, top + veg.long * k0 * 1.02); g.quadraticCurveTo(cx + 84 * k0, top + veg.long * k0 * 0.7, cx + 92 * k0, top + 14 * u); g.fill();
      plant(g, cx, y, k0, rot, job.ending ? 'laugh' : strain > 0.2 ? 'oh' : 'smile');
      const hx0 = cx + 14 * u, hy0 = y - 34 * k0;
      if (rig) {
        const [hx, hy] = rig.at(...rig.v.hitch), sag = job.ending ? 0 : (1 - Math.min(1, strain * 2)) * 34 * u;
        if (!job.ending) {
          const rope = k => [mix(hx0, hx, k), mix(hy0, hy, k) + Math.sin(k * Math.PI) * sag];
          g.lineCap = 'round';
          for (const [c, w] of [['#6b4a3a', 11], ['#f0c47a', 7]]) { g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); g.moveTo(hx0, hy0); g.quadraticCurveTo((hx0 + hx) / 2, (hy0 + hy) / 2 + sag * 2, hx, hy); g.stroke(); }
          g.beginPath(); g.ellipse(cx, y - 26 * k0, 26 * k0, 11 * k0, 0, 0, 7); g.stroke();
          const held = crew.filter(o => o.hang);
          held.forEach((o, i) => { const [rx, ry] = rope((i + 1) / (held.length + 1)); put(g, o.pic.little, o.pic.box, rx, ry + S * 0.34, S, { rot: Math.sin(world.time * 9 + o.sway) * 0.2 + strain * 0.5, flip: o.flip }); });
        }
        rig.draw(g);
      }
      for (const o of crew) if (!o.hang) drawSomeone(g, o, world);
      if (job.ending) crew.forEach((o, i) => put(g, o.pic.little, o.pic.box, L.w * (0.3 + i * 0.2) + over * (i % 2 ? 120 : -120) * u, top - Math.sin(Math.min(1, over / 1.1) * Math.PI) * L.h * 0.3, S * 1.3, { rot: over * 7 }));
    }
    // Back on the street, with the biggest dinner ever.
    const LAND = 1.75;
    function where() {
      const k = clamp((over - 1.1) / (LAND - 1.1), 0, 1), full = (veg.long + 10) * giantK, stand = L.ground + 6 * u - full, bump = over > LAND ? Math.exp(-(over - LAND) * 5) * Math.sin((over - LAND) * 24) * 0.12 : 0;
      return { x: L.w / 2, y: mix(-full - 260 * u, stand, k * k), bump, full };
    }
    function feast(g, rig) {
      const p = where(), k = giantK;
      if (over < LAND) { g.globalAlpha = 0.28; g.fillStyle = '#3a2a4a'; g.beginPath(); g.ellipse(L.w / 2, L.ground + 4 * u, 140 * u * (over - 1.1) / (LAND - 1.1), 18 * u, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
      if (rig && rig.x < L.w * 0.5) rig.draw(g);
      const gone = !!eaten;
      if (!gone) { g.save(); g.translate(p.x, p.y + p.full); g.scale(1 + p.bump, 1 - p.bump); plant(g, 0, -p.full, k, over < LAND ? Math.sin(over * 9) * 0.1 : 0, bites.length < 5 ? 'laugh' : null); g.restore(); }
      else if (over - eaten < 0.9 && art.leaves) { const q = over - eaten; world.paint(g, art.leaves, p.x + q * 60 * u, p.y - q * L.h * 0.9, k * (1 - q * 0.4), q * 7); }
      crew.forEach((o, i) => { if (o.gone) return; const side = i % 2 ? 1 : -1, x = L.w / 2 + side * Math.min(L.w * 0.36, 150 * giantK) + side * Math.floor(i / 2) * 26 * u, munch = o.munch > 0 ? Math.sin(o.munch * 40) * 0.12 : 0; o.fx = x; put(g, o.pic.little, o.pic.box, x, L.ground + 10 * u - (over > LAND ? Math.max(0, Math.sin((over - LAND) * 6 + i)) * 26 * u * Math.exp(-(over - LAND) * 0.6) : 0), S * 1.55, { foot: true, flip: side < 0, sy: 1 + munch, sx: 1 - munch }); });
      if (rig && rig.x >= L.w * 0.5) rig.draw(g);
    }
    function finale(dt) {
      const { rig } = job, was = over;
      over += dt;
      for (const o of crew) o.munch = Math.max(0, (o.munch || 0) - dt);
      if (over < 1.1) { rig.x = park.x + over * over * L.w * 0.9; rig.y = park.y - Math.sin(Math.min(1, over / 1.1) * Math.PI) * 120 * u; return; }
      if (was < 1.1) { rig.rot = 0; rig.wild = 0; rig.hidden = true; const s = art[`veg${kind}`]; if (s) { flesh = document.createElement('canvas'); flesh.width = s.canvas.width; flesh.height = s.canvas.height; pen = flesh.getContext('2d'); pen.drawImage(s.canvas, 0, 0); pen.globalCompositeOperation = 'destination-out'; } }
      if (was < LAND && over >= LAND) { audio.boom(); audio.crash(); world.shake(34); sparks.smoke(L.w / 2, L.ground, 16, { spread: 0.9, size: 54 * u, tint: 'dust' }); fx.stars(L.w / 2, L.h * 0.5, 20, L.w * 0.4); }
      if (over > LAND + 0.7 && bites.length < BITES.length) world.pulse('munch', 0.42, () => { const [bx, by] = BITES[bites.length], p = where(); bite(p.x + bx * giantK, p.y + by * giantK); });
      if (bites.length >= BITES.length) {
        if (!eaten) { eaten = over; audio.burp(); fx.hearts(L.w / 2, L.h * 0.6, 8); Object.assign(rig, { hidden: false, x: -170 * L.park, y: L.ground, k: L.park, up: 0, vup: 0, siren: false }); rig.feel('laugh', 5); audio.puttPutt(); }
        const q = over - eaten, stop = L.w * (L.tall ? 0.42 : 0.4);
        rig.speed = q < 1 || q > 2 ? 500 : 0;
        if (q < 1.1) rig.x = mix(-170 * L.park, stop, step(q, 0, 1));
        crew.forEach((o, i) => { const at = 1 + i * 0.22; if (!o.gone && q > at) { o.gone = true; rig.take(o.pic, o.fx, L.ground - S * 0.8, S * 1.5); } });
        const leave = 2 + crew.length * 0.22;
        if (q > leave) { rig.x += (q - leave) * 1900 * u * dt; world.pulse('off', 1, () => rig.call()); if (rig.x > L.w + 170 * rig.k) job.done = true; }
      }
    }
    // Takes a bite out of the picture itself.
    function bite(x, y) {
      if (!pen || over < LAND + 0.25 || bites.length >= BITES.length) return;
      const s = art[`veg${kind}`], p = where(), q = s.canvas.width / s.vb[2], vx = clamp((x - p.x) / giantK, -92, 92), vy = clamp((y - p.y) / giantK, 10, veg.long - 30);
      bites.push(1);
      const r = 58 * q * (1 + bites.length * 0.03), px = (vx - s.vb[0]) * q, py = (vy - s.vb[1]) * q;
      for (let i = 0; i < 7; i++) { pen.beginPath(); pen.arc(px + Math.cos(i * 0.9) * r * 0.5, py + Math.sin(i * 0.9) * r * 0.5, r * 0.56, 0, 7); pen.fill(); }
      audio.crunch(); audio.chomp(); world.shake(7);
      fx.crumbs(p.x + vx * giantK, p.y + vy * giantK, veg.color, 14);
      const o = crew[bites.length % crew.length]; if (o) o.munch = 0.4;
    }
    return job;
  },
};
