// The loose pieces: every shape has a face, watches the finger, and can be
// carried, thrown, spat out by a wrong hole and sucked in by the right one.

import { ink, painted, rasterize } from '../../engine/storybook.js';
import { quietMotion } from '../../engine/calm.js';
import { randFloat as rand } from '../../engine/rand.js';
import { chunky, loadImage } from './toy.js';
import { drawFace } from '../../engine/face.js';

const near = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const dark = hex => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 110; };

export async function createPieces(world, build, L, level) {
  const { audio, small } = world, { parts } = build;
  const density = Math.min(3.4, L.s * world.dpr);
  const sprites = new Map();
  await Promise.all(parts.map(async (p, i) => {
    if (p.fixed || p.animal) return;
    const key = `${p.d}|${p.color}`;
    if (!sprites.has(key)) {
      sprites.set(key, null);
      const m = 12, thick = 9;
      const body = `<path d="${p.d}" transform="translate(0 ${thick})" fill="#5a3b2e"/><path d="${p.d}" transform="translate(0 ${thick})" fill="${p.stroke || p.color}" opacity=".55"/>${chunky(p)}<path d="${p.d}" fill="none" ${ink(4.5, 0.9)}/>`;
      sprites.set(key, await rasterize({ vb: [-p.w / 2 - m, -p.h / 2 - m, p.w + m * 2, p.h + m * 2 + thick], body: painted(body, { wobble: false }) }, density));
    }
  }));

  const list = [...L.homes.keys()].map((i, n) => {
    const p = parts[i], home = L.homes.get(i);
    const tilt = level > 2 && !p.animal ? rand(-0.9, 0.9) : 0;
    return {
      i, p, home, word: p.shape, tilt, sprite: () => sprites.get(`${p.d}|${p.color}`), img: p.animal ? loadImage(p.animal.art) : null,
      x: home.x + rand(-10, 10), y: -L.h * 0.12 - n * small * 0.24, k: L.t, vx: 0, vy: 0, rot: rand(-1, 1), hits: 0,
      state: 'fall', mood: 'oh', moodFor: 0, squash: 0, hop: 0, phase: rand(0, 6), blink: rand(1, 4), lifted: 0, glow: 0,
      face: Math.min(p.w, p.h) * (p.shape === 'triangle' || p.shape === 'star' ? 0.27 : 0.36), pale: dark(p.color), missed: false,
    };
  });

  const self = {
    list,
    feel(q, mood, seconds) { q.mood = mood; q.moodFor = seconds; },
    // The piece under a finger, with room to spare around small ones.
    under(x, y) {
      let best = null, least = 1;
      for (const q of list) {
        if (q.state === 'go' || q.state === 'gone') continue;
        const d = Math.hypot((x - q.x) / Math.max(38, q.p.w * q.k * 0.62), (y - q.y) / Math.max(38, q.p.h * q.k * 0.62));
        if (d < least) { least = d; best = q; }
      }
      return best;
    },
    lift(q, x, y) {
      Object.assign(q, { state: 'held', dx: q.x - x, dy: q.y - y, fx: x, fy: y, grow: 0, squash: 0.18, trail: [[x, y, world.time]] });
      self.feel(q, 'oh', 99);
      list.splice(list.indexOf(q), 1);
      list.push(q);
    },
    carry(q, x, y) {
      q.fx = x; q.fy = y;
      q.trail.push([x, y, world.time]);
      if (q.trail.length > 6) q.trail.shift();
    },
    // How fast the finger was going when it let go.
    release(q) {
      const a = q.trail[0], b = q.trail[q.trail.length - 1], dt = Math.max(0.016, b[2] - a[2]);
      const top = L.h * 3.2, v = Math.hypot(b[0] - a[0], b[1] - a[1]) / dt, k = Math.min(1, top / Math.max(1, v));
      return { vx: (b[0] - a[0]) / dt * k, vy: (b[1] - a[1]) / dt * k, v: world.time - b[2] > 0.12 ? 0 : v };
    },
    fly(q, vx, vy) { Object.assign(q, { state: 'air', vx, vy, hits: 0, age: 0 }); },
    rest(q) { q.state = 'back'; self.feel(q, 'smile', 0); },
    // Straight into its hole.
    goto(q, to, done, slow = false) {
      Object.assign(q, { state: 'go', from: { x: q.x, y: q.y, k: q.k, rot: q.rot }, to, done, age: 0, time: slow ? 0.42 : 0.15, arc: slow ? L.h * 0.1 : 0 });
      self.feel(q, 'laugh', 9);
    },

    update(dt, finger) {
      for (const q of list) {
        q.phase += dt;
        q.squash = near(q.squash, 0, 8, dt);
        q.hop = Math.max(0, q.hop - dt * 2.2);
        q.glow = Math.max(0, q.glow - dt);
        q.lifted = near(q.lifted, q.picked ? 1 : 0, 10, dt);
        q.blink -= dt;
        if (q.blink < -0.12) q.blink = rand(1.5, 4.5);
        if (q.moodFor > 0 && (q.moodFor -= dt) <= 0) q.mood = 'smile';
        MOVE[q.state](q, dt);
        const eye = finger || (q.state === 'held' ? null : { x: q.x, y: q.y - 60 });
        q.look = eye ? [Math.max(-1, Math.min(1, (eye.x - q.x) / 120)), Math.max(-1, Math.min(1, (eye.y - q.y) / 120))] : [0, -0.6];
      }
      // Now and then one of them cannot keep still.
      if (!finger && Math.random() < dt * 0.5) {
        const q = list[Math.floor(Math.random() * list.length)];
        if (q && q.state === 'home' && !q.hop) q.hop = 0.7;
      }
    },

    draw(g, q) {
      if (q.state === 'gone') return;
      const jump = Math.abs(Math.sin(q.hop * Math.PI * 2)) * small * 0.05 + q.lifted * (small * 0.03 + Math.abs(Math.sin(q.phase * 6)) * small * 0.03);
      const k = q.k * (1 + q.lifted * 0.14), breathe = q.state === 'home' ? Math.sin(q.phase * 2.4) * 0.014 : 0;
      const high = q.state === 'held' || q.state === 'air';
      if (!high && q.state !== 'go') {
        g.fillStyle = 'rgba(70, 40, 30, 0.16)';
        g.beginPath(); g.ellipse(q.x, q.y + q.p.h * q.k * 0.5 + 5, q.p.w * q.k * 0.42, 7, 0, 0, 7); g.fill();
      }
      g.save();
      g.translate(q.x, q.y - jump);
      if (q.glow || q.picked) {
        const pulse = 0.5 + Math.sin(q.phase * 7) * 0.2;
        g.globalAlpha = pulse;
        g.fillStyle = '#fff3a0';
        g.beginPath(); g.arc(0, 0, Math.max(q.p.w, q.p.h) * k * 0.62, 0, 7); g.fill();
        g.globalAlpha = 1;
      }
      g.rotate(q.rot);
      g.scale(k * (1 + q.squash * 0.7 - breathe), k * (1 - q.squash + breathe));
      if (q.img) {
        if (q.img.complete && q.img.naturalWidth) g.drawImage(q.img, -q.p.w / 2, -q.p.h / 2, q.p.w, q.p.h);
      } else {
        const art = q.sprite();
        if (art) g.drawImage(art.canvas, ...art.vb);
        if (q.face * k > 7) {
          const [mx, my] = q.p.mid || [0, 0];
          drawFace(g, mx, my, q.face, { mood: q.mood, look: q.look, blink: q.blink < 0, line: q.pale ? '#1f1a33' : undefined });
        }
      }
      g.restore();
    },
    // A see-through copy that shows the way.
    ghost(g, q, x, y, k, alpha) {
      g.save();
      g.globalAlpha = alpha;
      g.translate(x, y);
      g.scale(k, k);
      if (q.img) { if (q.img.complete && q.img.naturalWidth) g.drawImage(q.img, -q.p.w / 2, -q.p.h / 2, q.p.w, q.p.h); } else { const art = q.sprite(); if (art) g.drawImage(art.canvas, ...art.vb); }
      g.restore();
    },
  };

  const settle = (q, dt, rate) => {
    q.x = near(q.x, q.home.x, rate, dt); q.y = near(q.y, q.home.y, rate, dt);
    q.k = near(q.k, L.t, rate, dt); q.rot = near(q.rot, q.tilt, rate, dt);
  };
  const MOVE = {
    // Raining into the toy box at the start.
    fall(q, dt) {
      q.vy += L.h * 3.4 * dt;
      q.y += q.vy * dt;
      q.rot = near(q.rot, q.tilt, 3, dt);
      if (q.y < q.home.y) return;
      q.y = q.home.y;
      q.squash = Math.min(0.34, q.vy / L.h * 0.16);
      audio.bell(q.hits * 2 + list.indexOf(q));
      if (++q.hits > 2 || quietMotion()) { q.state = 'home'; q.vy = 0; self.feel(q, 'laugh', 0.8); } else q.vy *= -0.42;
    },
    home(q, dt) { settle(q, dt, 9); },
    back(q, dt) {
      settle(q, dt, 9);
      if (Math.hypot(q.x - q.home.x, q.y - q.home.y) < 5) { q.state = 'home'; q.squash = 0.1; }
    },
    held(q, dt) {
      q.grow = Math.min(1, q.grow + dt * 7);
      const e = 1 - q.grow;
      // A little above the finger, so that it is not hidden under it.
      q.x = near(q.x, q.fx + q.dx * e, 34, dt);
      q.y = near(q.y, q.fy + q.dy * e - Math.min(46, small * 0.09) * q.grow, 34, dt);
      q.k = near(q.k, L.s * 1.04, 14, dt);
      const [px] = q.trail[0], [cx] = q.trail[q.trail.length - 1];
      q.rot = near(q.rot, Math.max(-0.3, Math.min(0.3, (cx - px) / 260)), 10, dt);
    },
    air(q, dt) {
      const r = Math.max(q.p.w, q.p.h) * q.k * 0.42, floor = Math.max(q.home.y, L.h * 0.6);
      q.age += dt;
      q.vy += L.h * 2.4 * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
      q.rot += q.vx / L.h * 5 * dt;
      q.k = near(q.k, L.t, 3, dt);
      const bump = () => { q.squash = 0.22; q.hits++; audio.pluck(); };
      if (q.x < r) { q.x = r; q.vx = Math.abs(q.vx) * 0.7; bump(); }
      if (q.x > L.w - r) { q.x = L.w - r; q.vx = -Math.abs(q.vx) * 0.7; bump(); }
      if (q.y < r) { q.y = r; q.vy = Math.abs(q.vy) * 0.5; bump(); }
      if (q.y > floor && q.vy > 0) { q.y = floor; q.vy *= -0.5; q.vx *= 0.6; bump(); }
      if (q.hits > 2 || q.age > 2.2) { q.state = 'back'; q.rot %= Math.PI * 2; }
    },
    go(q, dt) {
      q.age += dt;
      const k = Math.min(1, q.age / q.time), e = k * k * (3 - 2 * k), f = q.from;
      q.x = f.x + (q.to.x - f.x) * e;
      q.y = f.y + (q.to.y - f.y) * e - Math.sin(k * Math.PI) * q.arc;
      q.k = f.k + (L.s - f.k) * e;
      q.rot = f.rot * (1 - e) + (q.arc && !world.quiet ? e * Math.PI * 2 : 0);
      if (k === 1) { const { done } = q; q.done = null; if (done) done(); }
    },
    gone() {},
  };
  return self;
}
