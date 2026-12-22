// The digger. A great heap of earth has slid onto the road, and it snores. The
// bucket goes where the finger goes and takes away exactly the earth it
// touches; bit by bit a sleeping dinosaur comes to light. Awake it is as big as
// the screen, and the digger gets a ride on its head.

import { put } from '../../../engine/cutouts.js';
import { pick } from '../../../engine/rand.js';
import { ink, painted, rng } from '../../../engine/storybook.js';
import { DINOS } from '../cast.js';
import { limb } from '../fleet.js';
import { clamp, clump, mix, pieces, rand, step } from './kit.js';

const EARTH = ['#a8713f', '#8f5c32', '#bd8650', '#7a4c28'];
function heap(L) {
  const x0 = L.tall ? -30 * L.u : L.w * 0.27, x1 = L.w + 30 * L.u, top = L.tall ? L.top + (L.ground - L.top) * 0.27 : L.top + 26 * L.u;
  return { x0, x1, top, wide: x1 - x0, high: L.ground + 14 * L.u - top };
}
function heapArt(L, deep) {
  const { x0, top, wide, high } = heap(L), r = rng(8), u = L.u, foot = top + high, X = k => x0 + wide * k;
  let bits = '';
  for (let i = 0; i < 46; i++) { const k = 0.08 + r() * 0.84, y = top + high * (0.18 + Math.abs(k - 0.52) * 0.7 + r() * 0.5); if (y < foot - 6 * u) bits += `<ellipse cx="${X(k)}" cy="${y}" rx="${(5 + r() * 11) * u}" ry="${(4 + r() * 6) * u}" fill="${deep ? '#4e3324' : EARTH[Math.floor(r() * 4)]}" opacity="${deep ? 0.6 : 0.85}"/>`; }
  let grass = '';
  if (!deep) for (let i = 0; i < 16; i++) { const k = 0.14 + i / 16 * 0.74, y = top + high * (0.03 + ((k - 0.52) * 1.9) ** 2 * 0.9); grass += `<path d="M${X(k)},${y + 10 * u} q${-8 * u},${-18 * u} ${-13 * u},${-22 * u} M${X(k)},${y + 10 * u} q0,${-20 * u} ${2 * u},${-27 * u} M${X(k)},${y + 10 * u} q${8 * u},${-16 * u} ${14 * u},${-18 * u}" fill="none" stroke="#6fb35a" stroke-width="${5 * u}" stroke-linecap="round"/>`; }
  const d = `M${X(0)},${foot} C${X(0.04)},${top + high * 0.5} ${X(0.16)},${top + high * 0.3} ${X(0.3)},${top + high * 0.14} C${X(0.42)},${top - high * 0.03} ${X(0.6)},${top - high * 0.02} ${X(0.72)},${top + high * 0.12} C${X(0.86)},${top + high * 0.28} ${X(0.97)},${top + high * 0.5} ${X(1)},${foot} Z`;
  return { vb: [x0 - 6 * u, top - 34 * u, wide + 12 * u, high + 40 * u], body: painted(`<path d="${d}" fill="${deep ? '#5f3f2c' : '#a06a3a'}" ${ink(5 * u)}/>${deep ? '' : `<path d="M${X(0.1)},${top + high * 0.62} Q${X(0.4)},${top + high * 0.44} ${X(0.62)},${top + high * 0.6} T${X(0.95)},${top + high * 0.66}" fill="none" stroke="#8a5830" stroke-width="${9 * u}" opacity=".6" stroke-linecap="round"/><path d="M${X(0.18)},${top + high * 0.4} Q${X(0.46)},${top + high * 0.22} ${X(0.8)},${top + high * 0.38}" fill="none" stroke="#c08a54" stroke-width="${8 * u}" opacity=".7" stroke-linecap="round"/>`}${bits}${grass}`) };
}

export const dig = {
  friends: () => 0,
  star: () => [pick(DINOS)],
  art: L => ({ heap: [heapArt(L, false), Math.min(1, 1.1)], hole: [heapArt(L, true), 0.6] }),
  create(world, { art, stars, level, L }) {
    const { audio, fx, sparks } = world, u = L.u, area = heap(L), dino = stars[0], clumps = pieces();
    const soil = art.heap && document.createElement('canvas'), scale = art.heap ? art.heap.canvas.width / art.heap.vb[2] : 1;
    let s2 = null;
    if (soil) { soil.width = art.heap.canvas.width; soil.height = art.heap.canvas.height; s2 = soil.getContext('2d'); s2.drawImage(art.heap.canvas, 0, 0); s2.globalCompositeOperation = 'destination-out'; }
    const bed = { x: area.x0 + area.wide * 0.52, y: area.top + area.high * 0.56, s: Math.min(area.wide * 0.86, area.high * 0.98) };
    const R = world.small * [0.125, 0.112, 0.1][level - 1], need = [0.66, 0.74, 0.8][level - 1];
    // What has to be cleared: a grid over the sleeper.
    const cells = [];
    for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { const dx = (i - 6) / 6, dy = (j - 6) / 6; if (dx * dx + dy * dy < 1) cells.push({ x: bed.x + dx * bed.s * 0.4, y: bed.y + dy * bed.s * 0.4, clear: false }); }
    const worms = [0, 1, 2].map(i => ({ x: bed.x + [-0.3, 0.28, 0.02][i] * bed.s, y: bed.y + [0.2, -0.12, -0.34][i] * bed.s, out: false, t: 0 }));
    const park = { x: L.w * (L.tall ? 0.3 : 0.16), y: L.ground + 10 * u, k: L.park * (L.tall ? 0.86 : 0.92) };
    let hand = null, aim = null, over = 0, cleared = 0, rings = [];

    // A bit of somebody can be seen from the start.
    if (s2) for (const [dx, dy, k] of [[0.05, 0, 0.9], [0.17, -0.05, 0.7], [-0.08, 0.08, 0.66]]) { const [hx, hy] = art.heap.vb; s2.beginPath(); s2.ellipse((bed.x + dx * bed.s - hx) * scale, (bed.y + dy * bed.s - hy) * scale, R * k * scale, R * k * 0.86 * scale, 0, 0, 7); s2.fill(); }

    const job = {
      park, focus: { x: bed.x, y: bed.y, r: Math.min(area.wide * 0.52, L.h * 0.42) }, live: false, done: false, ending: false, left: 1,
      start(rig) { rig.folded = false; job.rig = rig; const [hx, hy] = rig.at(110, -70); hand = { x: hx, y: hy }; audio.digger(); },
      targets: () => cells.filter(c => !c.clear).sort((a, b) => Math.hypot(a.x - bed.x, a.y - bed.y) - Math.hypot(b.x - bed.x, b.y - bed.y)).slice(0, 40).map(c => ({ x: c.x, y: c.y, r: R })),
      down(x, y, f) { aim = { x, y, f, hit: false }; return !job.ending; },
      move(x, y, f) { if (aim && aim.f === f) { aim.x = x; aim.y = y; } else aim = { x, y, f, hit: false }; },
      update(dt) {
        clumps.update(dt, L.ground + 20 * u);
        for (const w of worms) if (w.out) w.t += dt;
        for (const q of rings) q.t += dt;
        rings = rings.filter(q => q.t < 0.9);
        if (!job.live) return;
        const { rig } = job;
        if (job.ending) { finale(dt); return; }
        // The bucket hurries to the finger and digs all along its way.
        const held = aim && world.fingers.has(aim.f.id), rest = rig.at(116, -76), goal = aim && (held || !aim.hit) ? [aim.x, aim.y] : rest, was = { ...hand }, pull = 1 - Math.exp(-dt * 15);
        hand.x = mix(hand.x, goal[0], pull); hand.y = mix(hand.y, goal[1], pull);
        if (aim && Math.hypot(hand.x - aim.x, hand.y - aim.y) < R * 0.3 && !aim.hit) { aim.hit = true; scrape(hand.x, hand.y, R * 1.15); audio.scoop(); rig.squash(0.5); }
        const far = Math.hypot(hand.x - was.x, hand.y - was.y);
        if (aim && (held || !aim.hit)) { const n = Math.ceil(far / (R * 0.4)); for (let i = 1; i <= n; i++) scrape(mix(was.x, hand.x, i / n), mix(was.y, hand.y, i / n), R); }
        rig.look = [clamp((hand.x - rig.x) / 90, -1, 1), clamp((hand.y - rig.y + 90) / 90, -1, 1)];
        rig.wild = held && far > 1 ? 1.5 : 0;
      },
      draw(g, rig) {
        const { hole } = art, snore = Math.sin(world.time * 2.4), wake = job.ending ? step(over, 0, 0.5) : 0;
        g.save();
        const lift = 1 + snore * 0.012;
        if (hole && wake < 1) { g.save(); g.globalAlpha = 1 - wake; const [hx, hy, hw, hh] = hole.vb; g.drawImage(hole.canvas, hx, hy, hw, hh); g.restore(); }
        if (!job.ending) sleeper(g);
        for (const w of worms) if (w.out && w.t < 1.4) worm(g, w);
        if (soil && wake < 1) {
          const [hx, hy, hw, hh] = art.heap.vb;
          g.save(); g.globalAlpha = 1 - wake; g.translate(0, hy + hh); g.scale(1, lift); g.drawImage(soil, hx, -hh, hw, hh); g.restore();
        }
        if (!job.ending) zzz(g);
        if (rig && !job.ending) { rig.draw(g); arm(g, rig); }
        if (job.ending) grown(g, rig);
        clumps.draw(g, clump);
        g.restore();
      },
    };

    function scrape(x, y, r) {
      if (!s2) return;
      const [hx, hy] = art.heap.vb, px = (x - hx) * scale, py = (y - hy) * scale;
      s2.beginPath(); s2.arc(px, py, r * scale, 0, 7); s2.fill();
      s2.beginPath(); s2.arc(px + rand(-0.5, 0.5) * r * scale, py + rand(-0.5, 0.5) * r * scale, r * 0.72 * scale, 0, 7); s2.fill();
      let fresh = 0;
      for (const c of cells) if (!c.clear && Math.hypot(c.x - x, c.y - y) < r * 0.96) { c.clear = true; fresh++; }
      const inside = y > area.top + area.high * (0.04 + ((x - area.x0) / area.wide - 0.52) ** 2 * 3);
      if (inside) {
        world.pulse('scoop', 0.12, () => audio.scoop());
        world.pulse('clods', 0.05, () => { for (let i = 0; i < 3; i++) clumps.add({ x, y, vx: rand(-420, 420) * u, vy: rand(-620, -160) * u, r: rand(6, 15) * u, color: pick(EARTH), ttl: 1.5 }); });
      }
      for (const w of worms) if (!w.out && Math.hypot(w.x - x, w.y - y) < r) { w.out = true; audio.squeak(); audio.spring(5); fx.stars(w.x, w.y, 6, 40); }
      if (!fresh) return;
      cleared += fresh;
      const k = cleared / cells.length;
      world.pulse('grow', 0.5, () => audio.bell(Math.round(k * 12)));
      if (k > need && !job.ending) wakeUp();
    }
    function wakeUp() {
      job.ending = true; job.left = 0; over = 0;
      const { rig } = job;
      rig.wild = 0; rig.folded = true; rig.feel('oh', 2); rig.jump(0.9);
      world.shake(20); audio.rumble(); audio.crash();
      for (let i = 0; i < 44; i++) clumps.add({ x: bed.x + rand(-0.45, 0.45) * bed.s, y: bed.y + rand(-0.3, 0.4) * bed.s, vx: rand(-700, 700) * u, vy: rand(-1100, -300) * u, r: rand(8, 24) * u, color: pick(EARTH), ttl: 2.2 });
      sparks.smoke(bed.x, L.ground - 30 * u, 14, { spread: 0.7, size: 50 * u, tint: 'dust' });
    }
    const roarAt = 0.55;
    function finale(dt) {
      const { rig } = job, was = over;
      over += dt;
      if (was < roarAt && over >= roarAt) { audio.roar(1.5); world.shake(30); rig.feel('dizzy', 2.4); rig.flipOver(-2); rig.jump(1.2); fx.stars(bed.x, bed.y, 20, bed.s * 0.6); }
      if (over > roarAt && over < 2) world.pulse('ring', 0.16, () => rings.push({ t: 0 }));
      // One toss of the head and the digger sits on top.
      const toss = 2.15;
      if (was < toss && over >= toss) { audio.whoosh(); audio.spring(2); rig.flipOver(-2); }
      const p = pose();
      if (over >= toss) { const k = step(over, toss, toss + 0.8); rig.x = mix(park.x, p.x + p.s * 0.02, k); rig.y = mix(park.y, p.top + 16 * u, k) - Math.sin(k * Math.PI) * L.h * 0.16; rig.k = mix(park.k, park.k * 0.72, k); }
      if (was < toss + 0.8 && over >= toss + 0.8) { audio.thud(); audio.giggle(); rig.squash(1.3); rig.feel('laugh', 3); fx.hearts(rig.x, rig.y - 60 * u, 6); world.shake(12); }
      if (over > toss + 1) world.pulse('stomp', 0.36, () => { audio.thud(); audio.footstep(); world.shake(13); sparks.smoke(p.x, L.ground, 4, { spread: 0.4, size: 32 * u, tint: 'dust', ttl: 0.7 }); });
      if (p.x > L.w + p.s * 0.62) { rig.riders = [{ pic: dino, t: 1, sway: 0, size: 1.7 }]; job.done = true; }
    }
    // The dinosaur, up and about.
    function pose() {
      const s = mix(bed.s * 0.84, L.giant, step(over, 0.1, 0.9)), walk = Math.max(0, over - 3.25), zoom = step(over, 0.35, 0.6) - step(over, 1.75, 2.1), x = mix(bed.x, L.w / 2, step(over, 0.1, 0.9)) + walk * walk * L.w * 0.32 - zoom * s * 0.24;
      const hop = over > 3.15 ? Math.abs(Math.sin((over - 3.15) * 8.7)) * 26 * u : 0, foot = L.ground + 8 * u - hop, { box } = dino;
      const close = clamp((foot - 16 * u) / ((box.b - box.t) * s) - 0.88, 0, 0.6);
      return { s: s * (1 + zoom * close), x, foot: foot + zoom * s * 0.12, top: foot - (box.b - box.t) * s, hop, shake: over > roarAt && over < 2 ? Math.sin(over * 52) * 7 * u : 0 };
    }
    function grown(g, rig) {
      if (!dino) return;
      const p = pose(), roaring = over > roarAt && over < 2;
      for (const q of rings) { const k = q.t / 0.9; g.globalAlpha = (1 - k) * 0.7; g.strokeStyle = k < 0.5 ? '#fff3b0' : '#ffffff'; g.lineWidth = 16 * u * (1 - k); g.beginPath(); g.arc(p.x + p.s * 0.32, p.foot - p.s * (dino.box.b - dino.box.t) * 0.8, p.s * (0.12 + k * 0.85), 0, 7); g.stroke(); }
      g.globalAlpha = 1;
      put(g, dino.big, dino.box, p.x + p.shake, p.foot, p.s, { foot: true, flip: true, sx: roaring ? 1.05 : 1, sy: roaring ? 0.97 + Math.sin(over * 30) * 0.02 : 1, rot: over > 3.15 ? Math.sin((over - 3.15) * 8.7) * 0.05 : roaring ? -0.05 : 0 });
      if (rig) rig.draw(g);
    }
    function sleeper(g) {
      if (!dino) return;
      const breath = 1 + Math.sin(world.time * 2.4) * 0.014;
      put(g, dino.big, dino.box, bed.x, bed.y, bed.s * 0.84, { sy: breath, rot: -0.05, flip: true });
    }
    function zzz(g) {
      g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(80, 60, 110, 0.65)'; g.lineWidth = 5 * u; g.lineJoin = 'round'; g.textAlign = 'center';
      for (let i = 0; i < 3; i++) { const k = (world.time * 0.35 + i / 3) % 1, s = (22 + k * 34) * u; g.globalAlpha = Math.sin(k * Math.PI); g.font = `900 ${s}px ${world.font}`; const x = bed.x + bed.s * 0.16 + Math.sin(k * 7) * 14 * u + k * 34 * u, y = area.top + area.high * 0.02 - k * 74 * u; g.strokeText('z', x, y); g.fillText('z', x, y); }
      g.globalAlpha = 1;
    }
    function worm(g, w) {
      const k = w.t / 1.4, x = w.x + Math.sin(w.t * 5) * 30 * u, y = w.y - Math.sin(Math.min(1, k) * Math.PI) * 190 * u + k * 60 * u, s = 23 * u;
      g.save(); g.translate(x, y); g.rotate(w.t * 7); g.lineCap = 'round';
      for (const [c, q] of [['#a34d66', 1.35], ['#ff9fb6', 1]]) { g.strokeStyle = c; g.lineWidth = s * q; g.beginPath(); g.moveTo(-s * 2, 0); g.quadraticCurveTo(-s, Math.sin(world.time * 14) * s * 1.6, 0, 0); g.quadraticCurveTo(s, -Math.sin(world.time * 14) * s * 1.6, s * 2, 0); g.stroke(); }
      g.fillStyle = '#3a3357'; g.beginPath(); g.arc(s * 1.9, -s * 0.2, s * 0.17, 0, 7); g.arc(s * 2.25, -s * 0.2, s * 0.17, 0, 7); g.fill();
      g.restore();
    }
    // Two long bones that reach as far as they have to.
    function arm(g, rig) {
      const [sx, sy] = rig.at(...rig.v.shoulder), dx = hand.x - sx, dy = hand.y - sy, d = Math.hypot(dx, dy) || 1, bend = Math.max(34 * u, Math.min(150 * u, d * 0.42)), side = dx >= 0 ? 1 : -1;
      const ex = sx + dx * 0.46 + dy / d * bend * side, ey = sy + dy * 0.46 - dx / d * bend * side;
      limb(g, sx, sy, ex, ey, 19 * rig.k, '#ffc53d'); limb(g, ex, ey, hand.x, hand.y - 8 * u, 16 * rig.k, '#ff9f2e');
      g.fillStyle = '#8f87a8'; g.beginPath(); g.arc(ex, ey, 9 * rig.k, 0, 7); g.fill();
      rig.bucket(g, hand.x, hand.y - 8 * u, 0.25 + Math.atan2(dy, Math.abs(dx)) * 0.35, rig.k * 1.15, side);
    }
    return job;
  },
};
