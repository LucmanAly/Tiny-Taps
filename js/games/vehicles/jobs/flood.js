// The boat. The street has turned into a lake with everybody afloat in tubs and
// rings. The boat sails to the finger and picks them up. Then something has to
// be done about all that water, and there is a plug at the bottom. Somebody
// enormous was swimming in it, and now lies in the street with a boat on top.

import { put } from '../../../engine/cutouts.js';
import { ink, painted } from '../../../engine/storybook.js';
import { pick } from '../../../engine/rand.js';
import { SEA } from '../cast.js';
import { clamp, fountain, mix, rand, someone, step } from './kit.js';

const tubArt = { vb: [-72, -52, 144, 66], body: painted(`<path d="M-62,-36 H62 C60,-4 44,6 28,6 H-28 C-44,6 -60,-4 -62,-36 Z" fill="#fff6e8" ${ink(4)}/><path d="M-66,-38 H66" stroke="#ffb3d1" stroke-width="13" stroke-linecap="round"/><circle cx="-24" cy="-14" r="6" fill="#ffd6e6"/><circle cx="16" cy="-10" r="8" fill="#ffd6e6"/>`) };
const ringArt = { vb: [-66, -44, 132, 58], body: painted(`<ellipse cx="0" cy="-16" rx="56" ry="22" fill="#ff6b6b" ${ink(4)}/><path d="M-56,-16 A56,22 0 0 0 -34,2 L-24,-10 A26,9 0 0 1 -28,-16 Z M56,-16 A56,22 0 0 1 34,2 L24,-10 A26,9 0 0 0 28,-16 Z M-14,5 A56,22 0 0 0 14,5 L10,-8 H-10 Z" fill="#fff"/><ellipse cx="0" cy="-19" rx="27" ry="9" fill="#4aa9e4" ${ink(3)}/>`) };
const plugArt = { vb: [-74, -92, 148, 122], body: painted(`<path d="M0,-34 V-58" stroke="#8f87a8" stroke-width="10" stroke-linecap="round"/><circle cx="0" cy="-72" r="14" fill="none" stroke="#6b4a3a" stroke-width="12"/><circle cx="0" cy="-72" r="14" fill="none" stroke="#ffd45e" stroke-width="7"/><path d="M-50,-26 H50 L38,18 Q0,30 -38,18 Z" fill="#4d4560" ${ink(4)}/><ellipse cx="0" cy="-26" rx="54" ry="15" fill="#e9453c" ${ink(4)}/><ellipse cx="-14" cy="-29" rx="19" ry="5" fill="#fff" opacity=".5"/>`) };

// How long it takes until all the water is gone.
const END = 2.55;

export const flood = {
  friends: level => [4, 5, 6][level - 1],
  star: () => [pick(SEA)],
  art: L => ({ tub: [tubArt, L.small / 390 * 1.2], ring: [ringArt, L.small / 390 * 1.2], plug: [plugArt, L.small / 390 * 1.5] }),
  create(world, { art, pics, stars, L }) {
    const { audio, fx, sparks } = world, u = L.u, K = world.small / 390, S = world.small * (L.tall ? 0.25 : 0.24), water = L.top + (L.ground - L.top) * (L.tall ? 0.4 : 0.42), bed = L.h - 6 * u;
    const places = L.tall ? [[0.78, 0.2], [0.22, 0.42], [0.76, 0.66], [0.42, 0.04], [0.26, 0.9], [0.84, 0.95]] : [[0.62, 0.2], [0.86, 0.6], [0.42, 0.8], [0.8, 0.02], [0.14, 0.06], [0.64, 0.95]];
    const depth = y => mix(0.86, 1.14, clamp((y - water) / (bed - water), 0, 1));
    const afloat = pics.map((p, i) => ({ ...someone(p, L.w * places[i][0], mix(water + 46 * u, L.ground - 14 * u, places[i][1]), S), on: i % 2 ? 'ring' : 'tub' }));
    const park = { x: L.w * (L.tall ? 0.3 : 0.24), y: mix(water, L.ground, 0.62), k: L.park * (L.tall ? 0.84 : 0.8) };
    const plug = { x: L.w * 0.5, y: mix(water, L.ground, L.tall ? 0.72 : 0.78), t: 0, up: false, gone: false };
    const beast = stars[0], full = L.giant * (L.tall ? 1 : 0.94);
    let goal = null, over = 0, wake = [], swirl = 0, flops = 0;
    const job = {
      park, focus: { x: L.w / 2, y: mix(water, L.ground, 0.32), r: Math.min(L.w * 0.54, L.h * 0.4) }, live: false, done: false, ending: false, left: pics.length + 1,
      start(rig) { job.rig = rig; audio.foghorn(); audio.splash(); },
      targets: () => plug.up ? [{ x: plug.x, y: plug.y - 40 * K, r: 80 * K }] : afloat.filter(o => !o.gone).map(o => ({ x: o.x, y: o.y - S * 0.4, r: S * 0.65 })),
      down(x, y) {
        if (job.ending) return false;
        goal = { x, y };
        if (plug.up && Math.hypot(x - plug.x, y - plug.y + 34 * K) < 104 * K) { pullPlug(); return true; }
        if (y > water) { audio.splash(); fx.splash(x, y, 8, 0.9); wake.push({ x, y, t: 0 }); } else { audio.pop(); fx.stars(x, y, 4, 26); }
        return true;
      },
      move(x, y) { if (!job.ending) goal = { x, y }; },
      update(dt) {
        for (const o of afloat) if (!o.gone) { o.bx = o.bx || o.x; o.x = o.bx + Math.sin(world.time * 0.8 + o.sway) * 14 * u; }
        for (const q of wake) q.t += dt; wake = wake.filter(q => q.t < 1.1);
        if (plug.up) plug.t += dt;
        if (!job.live) return;
        const { rig } = job;
        if (job.ending) { finale(dt); return; }
        const gx = goal ? clamp(goal.x, 60 * u, L.w - 60 * u) : park.x, gy = goal ? clamp(goal.y + 34 * u, water + 40 * u, L.ground + 4 * u) : park.y, dx = gx - rig.x, dy = gy - rig.y;
        const vx = dx * Math.min(1, dt * 4.2), vy = dy * Math.min(1, dt * 4.2);
        rig.x += vx; rig.y += vy;
        if (Math.abs(dx) > 26 * u) rig.flip = dx > 0 ? 1 : -1;
        rig.rot = mix(rig.rot, clamp(-Math.abs(dx) * 0.0012 / u, -0.2, 0) * rig.flip + Math.sin(world.time * 2.6) * 0.05, Math.min(1, dt * 6));
        rig.k = park.k * depth(rig.y); rig.look = [clamp(Math.abs(dx) / 90, 0, 1), 0];
        if (Math.hypot(dx, dy) > 30 * u) { world.pulse('wake', 0.08, () => { wake.push({ x: rig.x - rig.flip * 90 * rig.k, y: rig.y, t: 0 }); fx.splash(rig.x + rig.flip * 116 * rig.k, rig.y - 14 * u, 2, 0.6); }); world.pulse('slosh', 0.5, () => audio.puttPutt()); }
        world.pulse('puff', 0.3, () => { const [x, y] = rig.at(...rig.v.chimney); sparks.smoke(x, y, 1, { spread: 0.06, up: 0.08, size: 15 * u, ttl: 0.9 }); });
        for (const o of afloat) if (!o.gone && Math.hypot(o.x - rig.x, (o.y - rig.y) * 1.1) < S * 0.62 + 62 * rig.k) save(o);
        if (plug.up && Math.hypot(plug.x - rig.x, plug.y - rig.y) < 74 * K && plug.t > 0.9) pullPlug();
      },
      draw(g, rig, coming) {
        const low = job.ending ? step(over, 0.2, 2.5) : 0, level = mix(water, L.ground + 24 * u, low);
        if (low < 1) sea(g, level, coming);
        for (const q of wake) { const k = q.t / 1.1; g.globalAlpha = (1 - k) * 0.8 * (1 - low); g.strokeStyle = '#ffffff'; g.lineWidth = 4 * u; g.beginPath(); g.ellipse(q.x, q.y, (18 + k * 60) * u, (6 + k * 18) * u, 0, 0, 7); g.stroke(); }
        g.globalAlpha = 1;
        if (job.ending && low < 1) vortex(g, level, low);
        if (job.ending && over < END) deep(g, low);
        const all = afloat.filter(o => !o.lost).map(o => ({ y: o.y, paint: () => floating(g, o) }));
        if (plug.up && !plug.gone) all.push({ y: plug.y, paint: () => stopper(g) });
        if (rig) all.push({ y: over > END ? L.h * 2 : rig.y, paint: () => { if (job.ending && over > END) aground(g, rig); else afloatAt(g, rig.x, rig.y - 6 * u, 118 * rig.k, () => rig.draw(g)); } });
        all.sort((a, b) => a.y - b.y).forEach(o => o.paint());
        if (plug.gone && plug.fly) { const p = plug.fly; world.paint(g, art.plug, p.x, p.y, K * 1.2, p.rot); }
      },
    };
    function sea(g, y, coming) {
      // On the way there the water rises like a hill, not like a wall.
      const dry = x => coming ? (1 - step(x, 0, L.w * 0.42)) * (L.h + 60 - y) : 0;
      const fill = g.createLinearGradient(0, y, 0, L.h);
      fill.addColorStop(0, '#7fd3f7'); fill.addColorStop(0.35, '#4cb2ea'); fill.addColorStop(1, '#2f86cf');
      g.globalAlpha = 0.94; g.fillStyle = fill; g.beginPath(); g.moveTo(-40, L.h + 40);
      for (let x = -40; x <= L.w + 60; x += 18) g.lineTo(x, y + dry(x) + Math.sin(x / u * 0.028 + world.time * 2.2) * 6 * u + Math.sin(x / u * 0.061 - world.time * 1.6) * 3 * u);
      g.lineTo(L.w + 60, L.h + 40); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = '#ffffff'; g.lineWidth = 5 * u; g.lineCap = 'round'; g.beginPath();
      for (let x = -40; x <= L.w + 60; x += 18) { const q = y + dry(x) + Math.sin(x / u * 0.028 + world.time * 2.2) * 6 * u + Math.sin(x / u * 0.061 - world.time * 1.6) * 3 * u; if (x > -40) g.lineTo(x, q); else g.moveTo(x, q); }
      g.stroke();
      if (coming) return;
      g.globalAlpha = 0.5; g.lineWidth = 4 * u; g.beginPath();
      for (let i = 0; i < 15; i++) { const q = y + 30 * u + (i * 0.618 % 1) * (L.h - y - 30 * u), x = ((i * 137 * u + Math.sin(world.time * 0.8 + i) * 16 * u) % (L.w + 40)) - 20; g.moveTo(x, q); g.quadraticCurveTo(x + 16 * u, q - 8 * u, x + 32 * u, q); }
      g.stroke(); g.globalAlpha = 1;
    }
    // Paints something in the water: what is under the waves is left out.
    function afloatAt(g, x, y, r, paint) {
      const wave = i => [x - r + i * r / 5, y - 3 * u + Math.sin(world.time * 5 + i * 1.7) * 4 * u];
      g.save(); g.beginPath(); g.rect(-L.w, -L.h, L.w * 3, L.h * 3); g.moveTo(x - r, y + 90 * u);
      for (let i = 0; i <= 10; i++) g.lineTo(...wave(i));
      g.lineTo(x + r, y + 90 * u); g.closePath(); g.clip('evenodd');
      paint();
      g.restore();
      g.strokeStyle = '#ffffff'; g.lineWidth = 5 * u; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 10; i++) g.lineTo(...wave(i)); g.stroke();
    }
    function floating(g, o) {
      const k = depth(o.y) * (o.k || 1), bob = Math.sin(world.time * 2.4 + o.sway) * 5 * u, rot = (o.rot || 0) + Math.sin(world.time * 1.8 + o.sway) * 0.09;
      const paint = () => {
        g.save(); g.translate(o.x, o.y + bob); g.rotate(rot);
        if (o.on === 'ring') world.paint(g, art.ring, 0, 4 * u, K * k * 1.2);
        if (!o.gone) put(g, o.pic.little, o.pic.box, 0, (o.on === 'tub' ? -8 : -4) * u * k, S * k, { foot: true, flip: o.flip });
        if (o.on === 'tub') world.paint(g, art.tub, 0, 6 * u, K * k * 1.1);
        g.restore();
      };
      if (job.ending) paint(); else afloatAt(g, o.x, o.y + bob, 66 * K * k, paint);
    }
    function save(o) {
      o.gone = true; job.left--;
      job.rig.take(o.pic, o.x, o.y - S * 0.4, S);
      const n = pics.length + 1 - job.left;
      audio.bell(n * 2); audio.splash(); world.voiceOf(o.pic.card) || audio.giggle(); fx.stars(o.x, o.y - S * 0.4, 12, S * 0.7); fx.splash(o.x, o.y, 12, 1.1);
      if (afloat.every(q => q.gone)) world.after(800, () => { plug.up = true; audio.sprout(); audio.glug(); fx.bubbles(plug.x, plug.y, 8, 20); });
    }
    function stopper(g) {
      const k = Math.min(1, plug.t * 2.6), e = k * (1.7 - 0.7 * k), throb = 1 + Math.sin(world.time * 6) * 0.05;
      for (let i = 0; i < 2; i++) { const q = (world.time * 0.8 + i / 2) % 1; g.globalAlpha = (1 - q) * 0.9; g.strokeStyle = '#ffffff'; g.lineWidth = 5 * u; g.beginPath(); g.ellipse(plug.x, plug.y - 6 * u, (58 + q * 62) * K, (17 + q * 20) * K, 0, 0, 7); g.stroke(); }
      g.globalAlpha = 1;
      world.paint(g, art.plug, plug.x, plug.y + (1 - e) * 60 * u, K * 1.2 * e * throb, Math.sin(world.time * 4) * 0.07);
    }
    function pullPlug() {
      if (plug.gone) return;
      plug.gone = true; job.left = 0; job.ending = true; over = 0;
      plug.fly = { x: plug.x, y: plug.y, vx: rand(-160, 160) * u, vy: -1250 * u, rot: 0 };
      audio.pluck(); audio.boom(); audio.drain(); world.shake(20);
      fx.splash(plug.x, plug.y, 30, 2.2); fx.stars(plug.x, plug.y, 16, 120 * u);
      job.rig.feel('oh', 2.4);
    }
    // Everything goes round and round the hole.
    function finale(dt) {
      const { rig } = job, was = over;
      over += dt;
      const p = plug.fly; p.vy += 1900 * u * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += 8 * dt;
      const low = step(over, 0.2, 2.5);
      swirl += dt * (3 + low * 9);
      if (over < END) {
        const go = (o, n, r0) => { const a = swirl + n, r = r0 * (1 - low * 0.86), q = Math.min(1, over * 2.4); o.x = mix(o.x, plug.x + Math.cos(a) * r, q); o.y = mix(o.y, mix(plug.y, L.ground, low) + Math.sin(a) * r * 0.34, q); };
        afloat.forEach((o, i) => { go(o, i * 1.7 + 1, L.w * 0.42); o.bx = o.x; o.rot = swirl * 0.8; o.k = 1 - low * 0.8; if (low > 0.94) o.lost = true; });
        go(rig, 0, L.w * 0.3); rig.flip = Math.sin(swirl) > 0 ? -1 : 1; rig.rot = Math.sin(swirl * 1.3) * 0.22; rig.k = park.k * (1.05 - low * 0.1);
        world.shake(3); world.pulse('swish', 0.4, () => audio.whoosh());
        world.pulse('spray', 0.07, () => fx.splash(plug.x + rand(-90, 90) * u, mix(plug.y, L.ground, low), 3, 0.9));
        return;
      }
      // The water is gone, and there they lie.
      if (was < END) { Object.assign(rig, { y: L.ground, x: plug.x, rot: 0, flip: 1, k: park.k }); rig.feel('oh', 1.2); audio.burp(); audio.splat(); audio.boom(); world.shake(30); sparks.smoke(plug.x, L.ground, 12, { spread: 0.9, size: 46 * u }); }
      const p2 = lie(), up = step(over, END, END + 0.55), blow = blowing();
      rig.x = mix(plug.x, p2.x, up); rig.y = mix(L.ground, p2.top - blow, up) - Math.sin(up * Math.PI) * 90 * u; rig.rot = Math.sin(over * 5) * 0.1 * up;
      if (was < END + 0.55 && over >= END + 0.55) { audio.boing(); audio.giggle(); rig.squash(1.2); rig.feel('laugh', 4); }
      if (was < END + 0.9 && over >= END + 0.9) { audio.blast(); audio.foghorn(); world.shake(16); }
      if (over > END + 0.9) { world.pulse('hose', 0.13, () => audio.hose()); world.pulse('spray', 0.07, () => fx.splash(rig.x + rand(-80, 80) * u, rig.y, 4, 1.3)); }
      if (p2.flop !== flops) { flops = p2.flop; if (flops > 0) { audio.splat(); audio.trampoline(flops * 2); world.shake(18); sparks.smoke(p2.x, L.ground, 5, { spread: 0.7, size: 34 * u, tint: 'dust', ttl: 0.7 }); } }
      if (p2.x > L.w + full * 0.62) { rig.rot = 0; rig.riders = [...rig.riders.slice(0, 3), ...(beast ? [{ pic: beast, t: 1, sway: 0, size: 1.7 }] : [])]; job.done = true; }
    }
    const blowing = () => step(over, END + 0.9, END + 1.3) * (L.tall ? 170 : 62) * u * (1 + Math.sin(over * 6) * 0.16);
    // Where the giant is: it flops along the street in great leaps.
    function lie() {
      const box = beast ? beast.box : { t: 0.2, b: 0.8 }, t = Math.max(0, over - END - 1.9), hop = (t / 0.62) % 1, flop = Math.floor(t / 0.62), high = t ? Math.sin(hop * Math.PI) * 74 * u : 0;
      const walk = Math.max(0, t - 1.24), x = L.w / 2 + walk * walk * L.w * 0.3, land = t ? Math.max(0, 1 - hop * 5) + Math.max(0, hop * 5 - 4) : Math.exp(-(over - END) * 5) * Math.cos((over - END) * 22);
      return { x, foot: L.ground + 14 * u - high, flop, sy: 1 - land * 0.12, top: L.ground + 14 * u - high - (box.b - box.t) * full * 0.74 };
    }
    function aground(g, rig) {
      const p = lie(), blow = blowing();
      if (beast) put(g, beast.big, beast.box, p.x, p.foot, full, { foot: true, flip: true, sy: p.sy, sx: 2 - p.sy, rot: Math.sin(world.time * 9) * 0.025 });
      if (blow > 4) fountain(g, p.x, p.top + 10 * u, rig.x, rig.y - 8 * u, 58 * u, world.time, u);
      rig.draw(g);
    }
    // A great shadow going round with everything else.
    function deep(g, low) {
      if (!beast) return;
      const a = swirl * 0.8 + 2.4, k = step(over, 0.1, 1);
      put(g, beast.big, beast.box, plug.x + Math.cos(a) * L.w * 0.2 * (1 - low), mix(plug.y + 60 * u, L.ground + 14 * u, low) + Math.sin(a) * 30 * u * (1 - low), full * mix(0.55, 1, low), { foot: true, flip: true, alpha: mix(0.35, 1, low) * k, rot: Math.sin(swirl) * 0.12 * (1 - low) });
    }
    function vortex(g, y, low) {
      const cy = mix(plug.y, L.ground, low);
      g.lineCap = 'round';
      for (let i = 0; i < 5; i++) { g.strokeStyle = i % 2 ? 'rgba(255, 255, 255, 0.75)' : 'rgba(30, 100, 170, 0.5)'; g.lineWidth = (10 - i) * u; g.beginPath(); for (let k = 0; k <= 22; k++) { const a = swirl * 1.5 + i * 1.256 + k * 0.24, r = L.w * 0.5 * (1 - k / 23) * (1 - low * 0.5), px = plug.x + Math.cos(a) * r, py = cy + Math.sin(a) * r * 0.34; if (py < y + 6 * u) continue; if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
      g.fillStyle = '#1f4f8a'; g.beginPath(); g.ellipse(plug.x, cy, 34 * u, 12 * u, 0, 0, 7); g.fill();
    }
    return job;
  },
};
