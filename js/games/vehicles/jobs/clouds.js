// The plane. Grumpy rain clouds sit over the whole town. The plane flies where
// the finger leads and paints a rainbow behind it; every cloud it flies through
// bursts, and out of each one a sheep comes down on a parachute. The last one
// is a giant that has to be flown through again and again. Then the sun comes
// out, and it is enormous too.

import { put } from '../../../engine/cutouts.js';
import { drawFace } from '../../../engine/face.js';
import { cloud } from '../../../engine/scenery.js';
import { ink, painted } from '../../../engine/storybook.js';
import { EVERYBODY } from '../cast.js';
import { BOW, clamp, mix, rainbow, rand, roof, step } from './kit.js';

const chuteArt = (a, b) => ({ vb: [-66, -72, 132, 132], body: painted(`<path d="M-58,-4 L0,56 L58,-4 M-20,-6 L0,56 L20,-6" fill="none" stroke="#6b4a3a" stroke-width="3" opacity=".8"/><path d="M-60,-2 C-60,-46 -30,-66 0,-66 C30,-66 60,-46 60,-2 Q45,-14 30,-2 Q15,-14 0,-2 Q-15,-14 -30,-2 Q-45,-14 -60,-2 Z" fill="${a}" ${ink(4)}/><path d="M-30,-2 C-30,-40 -14,-62 0,-66 C14,-62 30,-40 30,-2 Q15,-14 0,-2 Q-15,-14 -30,-2 Z" fill="${b}" ${ink(3, 0.5)}/>`) });

export const clouds = {
  cast: () => [EVERYBODY.sheep],
  friends: () => 1,
  art: L => ({ grey: [cloud('#aab4cc', '#8490ae'), L.u * 1.15], storm: [cloud('#8a8fb8', '#666a96'), L.small / 180], chute0: [chuteArt('#ff6b6b', '#fff6e8'), L.u], chute1: [chuteArt('#4fa5ee', '#ffd45e'), L.u], chute2: [chuteArt('#a875ec', '#ffd6e6'), L.u] }),
  create(world, { art, pics, level, place, L }) {
    const { audio, fx, sparks } = world, u = L.u, S = world.small * 0.21, deep = L.ground - L.top, woolly = pics[0];
    const at = (L.tall ? [[0.3, 0.12], [0.74, 0.24], [0.26, 0.36], [0.72, 0.48], [0.4, 0.58], [0.82, 0.06]] : [[0.2, 0.18], [0.52, 0.12], [0.82, 0.24], [0.36, 0.46], [0.68, 0.5], [0.94, 0.54]]).slice(0, [5, 6, 6][level - 1]);
    const base = L.tall ? 0.92 : 0.8, split = [0, 2, 4][level - 1], blows = [3, 4, 5][level - 1];
    const sky = at.map(([x, y], i) => ({ x: L.w * x, y: L.top + deep * y, bx: L.w * x, by: L.top + deep * y, k: base * u * (i < split ? 1.12 : 1), twice: i < split, sway: rand(0, 6), t: 1 }));
    const park = { x: L.w * (L.tall ? 0.34 : 0.22), y: L.top + deep * (L.tall ? 0.8 : 0.76), k: L.park * (L.tall ? 0.72 : 0.66) };
    let storm = null, stun = 0, goal = null, vx = 300 * u, vy = 0, trail = [], flock = [], over = 0, drops = 0;
    const job = {
      park, focus: { x: L.w / 2, y: L.top + deep * (L.tall ? 0.36 : 0.42), r: Math.min(L.w * 0.54, deep * 0.5) }, live: false, done: false, ending: false, noSun: true, left: at.length + split + blows,
      start(rig) { job.rig = rig; audio.jet(); },
      targets: () => [...sky, ...(storm ? [storm] : [])].map(o => ({ x: o.x, y: o.y, r: 80 * o.k })),
      down(x, y) { if (job.ending) return false; goal = { x, y }; world.pulse('dash', 0.35, () => audio.turbo()); fx.stars(x, y, 3, 24); return true; },
      move(x, y) { if (!job.ending) goal = { x, y }; },
      update(dt) {
        for (const o of sky) { o.t = Math.min(1, o.t + dt * 2.4); o.x = o.bx + Math.sin(world.time * 0.7 + o.sway) * 16 * u; o.y = Math.max(o.by + Math.sin(world.time * 1.1 + o.sway) * 7 * u, roof(L, o.x, 60 * o.k)); }
        for (const s of flock) sail(s, dt);
        if (storm) { storm.t = Math.min(1, storm.t + dt * 1.6); storm.jolt = Math.max(0, storm.jolt - dt * 1.7); storm.k += (storm.goal - storm.k) * Math.min(1, dt * 6); storm.x = L.w / 2 + Math.sin(world.time * 0.9) * L.w * 0.08; storm.y = mix(-120 * storm.k, stormY, 1 - (1 - storm.t) ** 3) + Math.sin(world.time * 1.6) * 9 * u; }
        if (!job.live) return;
        const { rig } = job;
        // It never stops: at the finger it circles.
        let tx, ty;
        if (job.ending) { const a = over * 4.4 - 1.6, r = sunSize() * 1.32; tx = L.w / 2 + Math.cos(a) * Math.min(r, L.w * 0.38); ty = sunY() + Math.sin(a) * r; } else {
          const c = goal || { x: L.w / 2, y: L.top + deep * 0.7 }, near = world.fingers.size ? 0 : 54 * u, a = world.time * 3.4;
          tx = c.x + Math.cos(a) * near * 1.5; ty = c.y + Math.sin(a) * near;
        }
        const dx = tx - rig.x, dy = ty - (rig.y - 60 * rig.k), wish = Math.min((job.ending ? 1000 : 620) * u, Math.hypot(dx, dy) * 5), a = Math.atan2(dy, dx), grip = stun > 0 ? 0 : Math.min(1, dt * 8);
        stun -= dt;
        vx = mix(vx, Math.cos(a) * wish, grip); vy = mix(vy, Math.sin(a) * wish, grip);
        rig.x += vx * dt; rig.y += vy * dt;
        if (Math.abs(vx) > 40 * u) rig.flip = vx > 0 ? 1 : -1;
        rig.rot = mix(rig.rot, clamp(Math.atan2(vy, Math.abs(vx) + 60 * u), -1.1, 1.1) * rig.flip, Math.min(1, dt * 9));
        rig.look = [0.9, 0]; world.pulse('drone', 0.9, () => audio.jet());
        const [ex, ey] = rig.at(...rig.v.tail);
        if (!trail.length || Math.hypot(trail[trail.length - 1].x - ex, trail[trail.length - 1].y - ey) > 8 * u) trail.push({ x: ex, y: ey, t: world.time });
        while (trail.length > (job.ending ? 34 : 95) || (trail.length && world.time - trail[0].t > 3.2)) trail.shift();
        for (const o of sky.slice()) if (o.t === 1 && Math.hypot((o.x - rig.x) * 0.9, o.y - (rig.y - 60 * rig.k)) < 70 * o.k + 40 * rig.k) burst(o);
        if (storm && storm.t === 1) {
          // It is as springy as a balloon: every hit sends the plane flying.
          if (!storm.jolt && Math.hypot((storm.x - rig.x) * 0.8, storm.y - (rig.y - 60 * rig.k)) < 74 * storm.k) bang();
        }
        if (job.ending) finale(dt);
      },
      draw(g, rig, coming) {
        const bright = job.ending ? step(over, 0, 0.9) : 1 - (job.left / (at.length + split + blows)), gloom = 0.42 * (1 - bright);
        if (gloom > 0.01) {
          const dusk = `rgba(52, 58, 96, ${gloom})`;
          g.fillStyle = dusk;
          if (coming) { g.fillStyle = g.createLinearGradient(-40, 0, L.w * 0.4, 0); g.fillStyle.addColorStop(0, 'rgba(52, 58, 96, 0)'); g.fillStyle.addColorStop(1, dusk); }
          g.fillRect(-40, -40, L.w + 80, L.h + 80); }
        if (job.ending) { if (place.dark) { g.fillStyle = `rgba(120, 190, 255, ${0.5 * bright})`; g.fillRect(-40, -40, L.w + 80, L.h + 80); } sun(g); }
        for (const o of sky) rain(g, o);
        ribbon(g);
        for (const o of sky) grumpy(g, o);
        if (storm) thunder(g);
        for (const s of flock) sheep(g, s);
        if (rig) rig.draw(g);
      },
    };
    function burst(o) {
      const { rig } = job;
      sky.splice(sky.indexOf(o), 1); job.left--;
      sparks.smoke(o.x, o.y, 9, { spread: 0.34, up: 0.12, size: 52 * o.k, ttl: 1 }); fx.stars(o.x, o.y, 14, 110 * o.k); fx.splash(o.x, o.y + 20 * u, 16, 1.3);
      audio.boom(); audio.bell((at.length + split + blows - job.left) * 2); world.shake(9); rig.feel('laugh', 0.8);
      if (o.twice) {
        // A big one falls into two small ones.
        audio.squeak(); job.left++;
        for (const side of [-1, 1]) sky.push({ x: o.x, y: o.y, bx: clamp(o.x + side * 92 * u, 60 * u, L.w - 60 * u), by: o.y + side * 34 * u, k: o.k * 0.66, twice: false, sway: rand(0, 6), t: 0 });
        job.left = sky.length + sky.filter(q => q.twice).length + blows;
        return;
      }
      jumpOut(o.x, o.y);
      if (!sky.length) world.after(500, () => { storm = { x: L.w / 2, y: -200 * u, k: huge, goal: huge, t: 0, jolt: 0, hits: 0 }; audio.rumble(); audio.roar(0.7); world.shake(16); });
    }
    function jumpOut(x, y) {
      flock.push({ x, y, vy: -340 * u, c: flock.length % 3, sway: rand(0, 6), land: false, hop: 0, vhop: 0, hue: Math.random() });
      if (!world.voiceOf(woolly && woolly.card)) audio.boing();
    }
    const huge = Math.min(L.w * 0.94 / 196, deep * 0.62 / 130), stormY = L.top + deep * (L.tall ? 0.33 : 0.4);
    // The giant shrinks a little with every hole in it.
    function bang() {
      const { rig } = job;
      const a = Math.atan2(rig.y - 60 * rig.k - storm.y, rig.x - storm.x);
      vx = Math.cos(a) * 1500 * u; vy = Math.sin(a) * 1500 * u; stun = 0.45; goal = null;
      storm.hits++; storm.jolt = 0.6; storm.goal = huge * (1 - storm.hits / blows * 0.55); job.left = Math.max(1, blows - storm.hits);
      audio.boom(); audio.rumble(); world.shake(20); rig.feel('laugh', 0.8); rig.flipOver(-1);
      sparks.smoke(rig.x, rig.y - 40 * u, 8, { spread: 0.4, up: 0.1, size: 60 * u, ttl: 1 }); fx.stars(rig.x, rig.y, 16, 130 * u); fx.splash(storm.x, storm.y + 60 * storm.k, 26, 1.8);
      jumpOut(storm.x + rand(-60, 60) * storm.k, storm.y);
      if (storm.hits < blows) return;
      sparks.smoke(storm.x, storm.y, 18, { spread: 0.8, up: 0.1, size: 80 * u, ttl: 1.2 }); fx.burst(storm.x, storm.y, '#9fd8ff', 220 * u, 30);
      storm = null; job.ending = true; over = 0; job.left = 0; audio.tada(); audio.shimmer(440); world.shake(28);
    }
    function thunder(g) {
      const { jolt, k } = storm, shake = jolt ? Math.sin(world.time * 60) * jolt * 16 * u : 0, x = storm.x + shake, y = storm.y;
      rain(g, { x: x - 34 * k, y: y - 10 * k, k: k * 0.7, sway: 1 }); rain(g, { x: x + 34 * k, y: y - 10 * k, k: k * 0.7, sway: 3 });
      if (jolt > 0.15) { g.fillStyle = '#ffe14d'; g.strokeStyle = '#d98a1e'; g.lineWidth = 4 * u; g.lineJoin = 'round'; for (const s of [-1, 1]) { const bx = x + s * 52 * k, by = y + 34 * k, q = 0.8 * k; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 20 * q, by + 42 * q); g.lineTo(bx - 2 * q, by + 40 * q); g.lineTo(bx - 14 * q, by + 84 * q); g.lineTo(bx + 24 * q, by + 28 * q); g.lineTo(bx + 5 * q, by + 28 * q); g.lineTo(bx + 18 * q, by); g.closePath(); g.fill(); g.stroke(); } }
      world.paint(g, art.storm, x, y, k * (1 + Math.sin(world.time * 2.4) * 0.02), shake * 0.003);
      face(g, x, y - 4 * k, k * 1.25, jolt ? 'oh' : 'smile');
    }
    function sail(s, dt) {
      if (s.gone) return;
      if (!s.land) { s.vy = Math.min(120 * u, s.vy + 620 * u * dt); s.y += s.vy * dt; s.x = clamp(s.x + Math.sin(world.time * 2 + s.sway) * 32 * u * dt, S * 0.5, L.w - S * 0.5); if (s.y > L.ground - S * 0.2) { s.y = L.ground + 4 * u; s.land = true; audio.boing(); fx.stars(s.x, s.y - S * 0.4, 6, 40); } return; }
      if (s.hop > 0 || s.vhop > 0) { s.vhop -= 1500 * u * dt; s.hop = Math.max(0, s.hop + s.vhop * dt); if (!s.hop) s.vhop = 0; } else if (Math.random() < dt * 2) s.vhop = rand(300, 520) * u;
    }
    function sheep(g, s) {
      if (s.gone || !woolly) return;
      if (!s.land) { const rot = Math.sin(world.time * 2 + s.sway) * 0.16; g.save(); g.translate(s.x, s.y); g.rotate(rot); world.paint(g, art[`chute${s.c}`], 0, -S * 0.72, S / 92); put(g, woolly.little, woolly.box, 0, 0, S, {}); g.restore(); return; }
      put(g, woolly.little, woolly.box, s.x, s.y - s.hop, S, { foot: true, flip: s.hue < 0.5 });
    }
    function rain(g, o) {
      g.strokeStyle = 'rgba(150, 205, 255, 0.8)'; g.lineWidth = 3.6 * u; g.lineCap = 'round'; g.beginPath();
      for (let i = 0; i < 6; i++) { const k = (world.time * 1.5 + i * 0.37 + o.sway) % 1, x = o.x + (-64 + i * 26) * o.k, y = o.y + 40 * o.k + k * 150 * u; g.moveTo(x, y); g.lineTo(x - 3 * u, y + 15 * u); }
      g.stroke();
    }
    function grumpy(g, o) {
      const pop = o.t < 1 ? o.t * (1.8 - 0.8 * o.t) : 1, k = o.k * pop * (1 + Math.sin(world.time * 2.2 + o.sway) * 0.03);
      world.paint(g, art.grey, o.x, o.y, k);
      face(g, o.x, o.y - 6 * k, k, job.rig && Math.hypot(job.rig.x - o.x, job.rig.y - o.y) < 190 * u ? 'oh' : 'smile');
    }
    function face(g, x, y, k, mood) {
      g.save(); g.translate(x, y); g.scale(k, k);
      const { rig } = job, look = rig ? [clamp((rig.x - x) / 140, -1, 1), clamp((rig.y - y) / 140, -1, 1)] : [0, 0.6];
      drawFace(g, 4, 0, 42, { mood, look });
      // Eyebrows make the grump.
      g.strokeStyle = '#3a3357'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-28, -30); g.lineTo(-7, -21); g.moveTo(36, -30); g.lineTo(15, -21); g.stroke();
      g.restore();
    }
    function ribbon(g) {
      if (trail.length < 3) return;
      const wide = 6 * u;
      g.lineCap = g.lineJoin = 'round'; g.lineWidth = wide + 1;
      BOW.forEach((c, i) => {
        g.strokeStyle = c; g.beginPath();
        trail.forEach((p, n) => { const q = trail[Math.min(trail.length - 1, n + 1)], r = trail[Math.max(0, n - 1)], dx = q.x - r.x, dy = q.y - r.y, d = Math.hypot(dx, dy) || 1, off = (i - 2.5) * wide * Math.min(1, n / 14), x = p.x - dy / d * off, y = p.y + dx / d * off; if (n) g.lineTo(x, y); else g.moveTo(x, y); });
        g.stroke();
      });
    }
    const sunSize = () => world.small * 0.3, sunY = () => mix(L.kerb + sunSize(), L.top + deep * (L.tall ? 0.36 : 0.42), step(over, 0.2, 1.4));
    function sun(g) {
      const x = L.w / 2, y = sunY(), r = sunSize() * (1 + Math.sin(world.time * 6) * 0.025), glow = g.createRadialGradient(x, y, r * 0.8, x, y, r * 2.6);
      glow.addColorStop(0, 'rgba(255, 240, 150, 0.8)'); glow.addColorStop(1, 'rgba(255, 240, 150, 0)');
      g.fillStyle = glow; g.fillRect(-40, -40, L.w + 80, L.h + 80);
      rainbow(g, x, L.kerb, Math.min(L.w * 0.72, deep * 0.82), 15 * u, step(over, 1, 2.2), 0.95);
      g.save(); g.translate(x, y); g.rotate(world.time * 0.6); g.fillStyle = '#ffb83d';
      for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-r * 0.17, -r * 1.04); g.lineTo(0, -r * (1.42 + (i % 2) * 0.12)); g.lineTo(r * 0.17, -r * 1.04); g.fill(); }
      g.restore();
      g.fillStyle = '#ffdc4a'; g.strokeStyle = '#d98a1e'; g.lineWidth = 6 * u; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255, 140, 110, 0.6)'; g.beginPath(); g.arc(x - r * 0.62, y + r * 0.2, r * 0.15, 0, 7); g.arc(x + r * 0.62, y + r * 0.2, r * 0.15, 0, 7); g.fill();
      drawFace(g, x, y, r * 0.86, { mood: over > 1.3 ? 'laugh' : 'smile', look: job.rig ? [clamp((job.rig.x - x) / r, -1, 1), clamp((job.rig.y - y) / r, -1, 1)] : [0, 0] });
    }
    function finale(dt) {
      const { rig } = job, was = over;
      over += dt;
      if (was < 1.3 && over >= 1.3) { audio.giggle(); audio.chime(); fx.stars(L.w / 2, sunY(), 24, sunSize() * 1.6); world.shake(10); }
      if (over > 1 && over < 4) world.pulse('bounce', 0.35, () => audio.note([523.3, 587.3, 659.3, 784][drops++ % 4]));
      flock.forEach((s, i) => { const when = 3.4 + i * 0.22; if (i < 5 && !s.gone && over > when) { s.gone = true; rig.take(woolly, s.x, s.y - S * 0.5, S); } });
      if (over > 5.4) { const k = over - 5.4; rig.x = mix(rig.x, L.w * 1.6, Math.min(1, k * dt * 4)); if (rig.x > L.w + 150 * rig.k || k > 2) { rig.rot = 0; job.done = true; } }
    }
    return job;
  },
};
