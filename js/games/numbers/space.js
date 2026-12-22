// The way up and what is out there: clouds, the stars that rush by, things to
// catch in flight, the rainbow a fast rocket leaves, and planets with numbers.

import { rasterize } from '../../engine/storybook.js';
import { cycler, pick, randFloat as rand } from '../../engine/rand.js';
import { CLOUD, STAR, UFO, planetArt } from './art.js';
import { CREW, PLANETS, RAINBOW } from './cast.js';
import { planetSpots } from './layout.js';

const lerp = (a, b, k) => a + (b - a) * k;
const RAINBOW_AT = 6;          // caught stars until the rocket leaves a rainbow

export function createSpace(world) {
  const { audio, fx } = world, art = {}, balls = new Map();
  rasterize(CLOUD, 1.6).then(s => { art.cloud = s; });
  rasterize(STAR, 1.4).then(s => { art.star = s; });
  rasterize(UFO, 1.6).then(s => { art.ufo = s; });
  const nextFriend = cycler(CREW), nextLook = cycler(PLANETS);
  let dots = [], clouds = [], items = [], trail = [], spawnIn = 0, sent = 0, combo = 0, crew = null, call = 0;

  const stranger = () => { const a = nextFriend(); return a === crew ? nextFriend() : a; };

  const self = {
    planets: [], caught: 0, art,
    place() {
      const { w, h } = world;
      dots = Array.from({ length: Math.round(Math.min(120, w * h / 5200)) }, () => ({ x: rand(0, w), y: rand(0, h), z: rand(0.25, 1), r: rand(0.8, 2.3) }));
      clouds = Array.from({ length: 11 }, (_, i) => ({ x: rand(-0.05, 1.05) * w, at: h * (0.75 + i * 0.13 + rand(-0.04, 0.04)), s: rand(0.55, 1.15) * world.small / 330 }));
    },
    // `aboard` never floats about outside as well.
    clear(aboard = null) { call++; crew = aboard; items = []; trail = []; self.planets = []; self.caught = 0; sent = 0; spawnIn = 0.3; combo = 0; },

    /* ---- things to catch ---- */

    rain(dt) {
      spawnIn -= dt * (1 + world.boost);
      if (spawnIn > 0) return;
      spawnIn = rand(0.2, 0.34);
      const { w, h, small } = world, n = ++sent;
      const kind = n % 9 === 4 ? 'ufo' : n % 9 === 8 ? 'friend' : 'star';
      const r = small * { star: 0.085, ufo: 0.15, friend: 0.15 }[kind];
      items.push({ kind, r, x: rand(r, w - r), y: -r * 1.4, vx: kind === 'ufo' ? pick([-1, 1]) * w * 0.22 : 0, v: h * rand(0.32, 0.5), rot: rand(-0.3, 0.3), spin: rand(-0.6, 0.6), who: kind === 'friend' ? stranger() : null, hit: 0 });
    },
    itemAt(x, y, room) { return items.find(o => !o.hit && Math.hypot(o.x - x, o.y - y) < o.r + room); },
    take(o) {
      o.hit = 0.001;
      const { small } = world;
      if (o.kind === 'star') {
        self.caught++;
        audio.bell(combo++ % 8);
        fx.stars(o.x, o.y, 5, o.r);
        if (self.caught === RAINBOW_AT) { audio.sparkle(); audio.shimmer(660); }
        return;
      }
      o.away = { vx: (o.x < world.w / 2 ? 1 : -1) * world.w * 0.9, vy: -world.h * 0.55 };
      fx.stars(o.x, o.y, 9, o.r * 1.4);
      if (o.kind === 'ufo') {
        audio.squeak();
        for (let i = 0; i < 5; i++) items.push({ kind: 'star', r: small * 0.07, x: o.x + (i - 2) * small * 0.12, y: o.y - small * 0.05, vx: (i - 2) * small * 0.2, v: world.h * 0.3, rot: 0, spin: rand(-2, 2), hit: 0 });
      } else world.cry(o.who);
    },
    get rainbow() { return self.caught >= RAINBOW_AT; },

    /* ---- planets ---- */

    async arrive(numbers, right) {
      const mine = ++call, looks = numbers.map(() => nextLook()), at = planetSpots(numbers.length, world.w, world.h);
      await Promise.all(looks.map(async look => { if (!balls.has(look.id)) balls.set(look.id, await rasterize(planetArt(look), 2.2)); }));
      if (!world.alive() || mine !== call) return;
      self.planets = numbers.map((n, i) => ({ n, look: looks[i], right: n === right, home: at[i], x: at[i].x, y: -at[i].r * 1.7 - i * world.h * 0.1, r: at[i].r, age: -i * 0.25, laugh: 0, glow: 0, jump: 0 }));
    },
    planetAt(x, y) { return self.planets.find(p => !p.gone && Math.hypot(p.x - x, p.y - y) < p.r * 1.22); },

    /* ---- the clock ---- */

    update(dt, speed) {
      const { w, h } = world;
      for (const d of dots) { d.y += speed * d.z * dt; if (d.y > h + 4) { d.y -= h + 8; d.x = rand(0, w); } }
      for (const o of items) {
        o.rot += o.spin * dt;
        if (o.hit) {
          o.hit += dt;
          if (o.away) { o.x += o.away.vx * dt; o.y += o.away.vy * dt; o.rot += 13 * dt; }
          continue;
        }
        o.x += o.vx * dt;
        if (o.vx && (o.x < o.r || o.x > w - o.r)) o.vx = -o.vx;
        o.y += o.v * (1 + world.boost * 1.2) * dt;
      }
      items = items.filter(o => o.y < h + o.r * 2 && o.hit < (o.away ? 1.6 : 0.25));
      for (const p of self.planets) {
        p.age += dt;
        p.laugh = Math.max(0, p.laugh - dt);
        p.glow = Math.max(0, p.glow - dt);
        p.jump = Math.max(0, p.jump - dt * 2.2);
        if (p.gone) { p.y -= h * 0.9 * dt; continue; }
        if (p.held || p.age < 0) continue;
        const k = 1 - Math.exp(-4.5 * dt);
        p.x = lerp(p.x, p.home.x, k);
        p.y = lerp(p.y, p.home.y + Math.sin(p.age * 1.7) * h * 0.008, k);
      }
    },
    // Remembers where the rocket's tail was, flowing down at `speed`.
    follow(rocket, dt, speed) {
      for (const q of trail) q.y += speed * dt;
      const c = rocket.at(0, 0);
      trail.unshift({ x: c.x, y: c.y });
      while (trail.length > 2 && trail[trail.length - 1].y > world.h + 80) trail.pop();
      if (trail.length > 90) trail.length = 90;
    },
    drift(dt, speed) {
      for (const q of trail) q.y += speed * dt;
      if (trail.length && trail[0].y > world.h + 80) trail = [];
    },

    /* ---- drawing ---- */

    drawSky(g, night) {
      if (night <= 0.01) return;
      g.fillStyle = '#ffffff';
      const long = world.boost * world.h * 0.05;
      for (const d of dots) {
        g.globalAlpha = night * (0.35 + d.z * 0.65);
        g.fillRect(d.x, d.y - long * d.z, d.r, d.r + long * d.z);
      }
      g.globalAlpha = 1;
    },
    drawClouds(g, cam) {
      if (!art.cloud || cam <= 0) return;
      const [x, y, w, h] = art.cloud.vb;
      for (const c of clouds) {
        const at = world.L.pad.y - c.at + cam;
        if (at < -120 || at > world.h + 160) continue;
        g.globalAlpha = 0.94;
        g.drawImage(art.cloud.canvas, c.x + x * c.s, at + y * c.s, w * c.s, h * c.s);
      }
      g.globalAlpha = 1;
    },
    drawTrail(g, wide) {
      if (!self.rainbow || trail.length < 3) return;
      const band = wide / 6;
      g.lineWidth = band + 1;
      g.lineJoin = 'round';
      g.lineCap = 'butt';
      RAINBOW.forEach((color, i) => {
        g.strokeStyle = color;
        g.beginPath();
        trail.forEach((q, j) => {
          const x = q.x + (i - 2.5) * band + Math.sin(q.y / world.h * 9 + world.time * 5) * band * Math.min(1, j / 8);
          if (j) g.lineTo(x, q.y); else g.moveTo(x, q.y);
        });
        g.stroke();
      });
    },
    drawItems(g) {
      for (const o of items) {
        g.save();
        g.translate(o.x, o.y);
        g.rotate(o.rot);
        if (o.hit && !o.away) { const k = 1 + o.hit * 5; g.scale(k, k); g.globalAlpha = Math.max(0, 1 - o.hit * 4); }
        if (o.kind === 'friend') world.astronaut(g, o.who, 0, o.r, o.r * 2);
        else {
          const s = art[o.kind];
          if (s) { const [, , sw, sh] = s.vb, k = o.r * 2.1 / sw; g.drawImage(s.canvas, -sw * k / 2, -sh * k / 2, sw * k, sh * k); }
        }
        g.restore();
      }
    },
    drawPlanets(g) {
      for (const p of self.planets) {
        const ball = balls.get(p.look.id);
        if (!ball) continue;
        const [x, y, w, h] = ball.vb, shake = p.laugh ? Math.sin(world.time * 46) * p.r * 0.05 : 0;
        const swell = 1 + Math.sin(p.jump * 9) * p.jump * 0.16, k = p.r / 100 * swell * (p.look.kind === 'ring' && !p.held ? 0.88 : 1);
        if (p.glow) {
          g.strokeStyle = '#fff6b0';
          for (let i = 0; i < 2; i++) {
            const q = (world.time * 0.9 + i * 0.5) % 1;
            g.globalAlpha = Math.min(1, p.glow) * (1 - q);
            g.lineWidth = p.r * 0.09;
            g.beginPath(); g.arc(p.x, p.y, p.r * (1.03 + q * 0.42), 0, 7); g.stroke();
          }
          g.globalAlpha = 1;
        }
        g.drawImage(ball.canvas, p.x + shake + x * k, p.y + y * k, w * k, h * k);
        if (p.plain < 1 || p.plain === undefined) { g.globalAlpha = 1 - (p.plain || 0); planetFace(g, p, p.x + shake, p.r * swell); g.globalAlpha = 1; }
      }
    },
  };

  function planetFace(g, p, x, r) {
    const y = p.y - r * 0.44;
    g.lineCap = 'round';
    g.lineWidth = Math.max(2.5, r * 0.045);
    g.strokeStyle = '#4b3040';
    for (const side of [-1, 1]) {
      const ex = x + side * r * 0.27;
      if (p.laugh) { g.beginPath(); g.arc(ex, y + r * 0.05, r * 0.11, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue; }
      const look = world.rocket ? world.rocket.center : { x: world.w / 2, y: world.h }, d = Math.hypot(look.x - ex, look.y - y) || 1;
      g.fillStyle = '#fff';
      g.beginPath(); g.ellipse(ex, y, r * 0.13, r * 0.16, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#33264d';
      g.beginPath(); g.arc(ex + (look.x - ex) / d * r * 0.05, y + (look.y - y) / d * r * 0.06, r * 0.075, 0, 7); g.fill();
    }
    g.fillStyle = '#8c2f45';
    g.beginPath();
    if (p.laugh) { g.ellipse(x, y + r * 0.2, r * 0.12, r * 0.13, 0, 0, 7); g.fill(); g.stroke(); }
    else { g.arc(x, y + r * 0.13, r * 0.11, 0.15, Math.PI - 0.15); g.stroke(); }
    world.write(g, p.n, x, p.y + r * 0.4, r * (p.n > 9 ? 0.92 : 1.06));
  }
  return self;
}
