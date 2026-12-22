// A little creature made of wet paint, and the pots they live in. Tap one and
// it dives into the big pot; carry it, throw it, or just let it splash.

import { drawFace } from '../../engine/face.js';
import { randFloat as rand } from '../../engine/rand.js';
import { COLORS } from './cast.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Its middle is at (x, y). `up` is how far its arms are thrown up, 0 to 1.
export function drawCreature(g, x, y, r, id, { sx = 1, sy = 1, rot = 0, mood = 'smile', look = [0, 0], blink = false, up = 0, time = 0, feet = true } = {}) {
  const { color, dark } = COLORS[id], line = id === 'white' ? '#8d86b4' : dark;
  g.save();
  g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = line;
  // Arms and feet, then the round body with its curl on top.
  for (const side of [-1, 1]) {
    const wave = Math.sin(time * 9 + side) * 0.12 * (0.3 + up), ax = side * r * 1.32, ay = r * (0.42 - up * 1.15 + wave);
    for (const [c, w] of [[line, 0.36], [color, 0.25]]) { g.strokeStyle = c; g.lineWidth = r * w; g.beginPath(); g.moveTo(side * r * 0.8, r * 0.2); g.quadraticCurveTo(side * r * 1.18, r * (0.35 - up * 0.3), ax, ay); g.stroke(); }
    if (feet) { g.fillStyle = color; g.strokeStyle = line; g.lineWidth = r * 0.07; g.beginPath(); g.ellipse(side * r * 0.42, r * 0.95, r * 0.3, r * 0.17, 0, 0, 7); g.fill(); g.stroke(); }
  }
  const curl = Math.sin(time * 5) * 0.08;
  const body = () => {
    g.beginPath();
    g.moveTo(-r * 0.24, -r * 0.9);
    g.quadraticCurveTo(-r * 0.12, -r * (1.42 + curl), r * 0.3, -r * (1.42 - curl));
    g.quadraticCurveTo(r * 0.06, -r * 1.18, r * 0.3, -r * 0.9);
    g.bezierCurveTo(r * 1.12, -r * 0.62, r * 1.2, r * 0.7, r * 0.5, r * 0.93);
    g.quadraticCurveTo(0, r * 1.06, -r * 0.5, r * 0.93);
    g.bezierCurveTo(-r * 1.2, r * 0.7, -r * 1.12, -r * 0.62, -r * 0.24, -r * 0.9);
    g.closePath();
  };
  body(); g.fillStyle = color; g.fill();
  g.save(); g.clip();
  g.fillStyle = dark; g.globalAlpha = id === 'white' ? 0.24 : 0.3;
  g.beginPath(); g.arc(-r * 0.24, -r * 0.3, r * 1.62, 0, 7); g.arc(-r * 0.24, -r * 0.3, r * 1.2, 0, 7, true); g.fill('evenodd');
  g.restore();
  body(); g.strokeStyle = line; g.lineWidth = r * 0.075; g.stroke();
  g.strokeStyle = 'rgba(255, 255, 255, 0.75)'; g.lineWidth = r * 0.13;
  g.beginPath(); g.arc(-r * 0.05, 0, r * 0.76, 3.45, 4.2); g.stroke();
  drawFace(g, 0, r * 0.06, r * 0.62, { mood, look, blink });
  g.restore();
}

// Somebody who lives in a pot at `home` and can jump out of it.
export function createCreature(world, id, home, r, tin) {
  let squash = 0, vs = 0, hop = 0, vhop = 0, blink = rand(1, 4), laugh = 0, grow = 0, arms = 0;
  const self = {
    id, home, r, state: 'home', x: home.x, y: home.y, rot: 0, vx: 0, vy: 0, t: 0, asleep: false, ask: 0,
    // Where it sits: its lower half is in the pot.
    get seat() { return [home.x, home.y - r * 0.42]; },
    covers(x, y) { return Math.hypot(x - self.x, y - (self.state === 'home' ? home.y - r * 0.2 : self.y)) < r * 1.32; },
    welcome(delay = 0) { self.state = 'home'; grow = -delay; [self.x, self.y] = self.seat; self.rot = 0; },
    squish(k = 1) { vs -= 9 * k; },
    giggle(s = 0.8) { laugh = Math.max(laugh, s); },
    bounce(v = 1) { if (hop <= 0) vhop = 330 * v * world.L.u; },
    grab() { self.state = 'held'; self.t = 0; laugh = 0.6; },
    // Flies to (x, y) in `ttl` seconds, `high` above the straight way.
    leap(x, y, high, ttl, then) { Object.assign(self, { state: 'leap', t: 0, from: [self.x, self.y - (hop || 0)], to: [x, y], high, ttl, then }); hop = vhop = 0; vs += 5; },
    // Thrown: flies until it hits something; `hit` decides what.
    throw(vx, vy, hit) { Object.assign(self, { state: 'fly', t: 0, vx, vy, hit }); },
    update(dt) {
      vs += (-190 * squash - 13 * vs) * dt; squash += vs * dt;
      laugh = Math.max(0, laugh - dt); blink -= dt; if (blink < -0.13) blink = rand(1.4, 4.5);
      if (hop > 0 || vhop > 0) { vhop -= 1500 * world.L.u * dt; hop += vhop * dt; if (hop <= 0) { hop = vhop = 0; vs -= 5; } }
      grow = Math.min(1, grow + dt * 3.2);
      self.ask = Math.max(0, self.ask - dt);
      arms += ((self.ask > 0 || self.state !== 'home' ? 1 : 0) - arms) * Math.min(1, dt * 10);
      self.t += dt;
      if (self.state === 'home') {
        const [sx, sy] = self.seat, k = Math.min(1, dt * 14);
        self.x += (sx - self.x) * k; self.y += (sy - self.y) * k;
        if (!self.asleep && hop <= 0 && Math.random() < dt * 0.4) self.bounce(rand(0.5, 0.9));
      } else if (self.state === 'leap') {
        const k = clamp(self.t / self.ttl, 0, 1);
        self.x = self.from[0] + (self.to[0] - self.from[0]) * k;
        self.y = self.from[1] + (self.to[1] - self.from[1]) * k - Math.sin(k * Math.PI) * self.high;
        self.rot = (self.to[0] < self.from[0] ? -1 : 1) * k * 6.283;
        if (k >= 1) { const { then } = self; self.state = 'gone'; if (then) then(); }
      } else if (self.state === 'fly') {
        self.vy += 1700 * world.L.u * dt; self.x += self.vx * dt; self.y += self.vy * dt; self.rot += self.vx * 0.012 * dt * 2;
        self.hit(self);
      }
    },
    drawTin(g) { world.paint(g, tin, home.x, home.y, r * 0.98); },
    draw(g) {
      if (self.state === 'gone' || grow <= 0) return;
      const k = grow < 1 ? 1 - (1 - grow) ** 2 : 1, q = clamp(squash, -0.34, 0.34), f = world.finger(), y = self.y - hop;
      const mood = self.asleep ? 'sleep' : self.state === 'held' ? 'oh' : laugh > 0 || self.state === 'leap' || self.state === 'fly' ? 'laugh' : 'smile';
      const at = { sx: (1 - q) * k, sy: (1 + q) * k, rot: self.rot + (self.state === 'home' ? Math.sin(world.time * 2.3 + home.x) * 0.05 : 0), mood, blink: blink < 0, look: f && !self.asleep ? world.toward({ x: self.x, y }, f) : [Math.sin(world.time * 0.8 + home.x), -0.5], up: self.state === 'home' ? 0.42 + arms * 0.58 : arms, time: world.time + home.x, feet: self.state !== 'home' };
      if (self.state === 'home') {
        // Only what looks out of the pot.
        g.save(); g.beginPath();
        g.rect(home.x - r * 3, -999, r * 6, home.y + 999);
        g.ellipse(home.x, home.y, r * 0.88, r * 0.22, 0, 0, Math.PI); g.clip();
        drawCreature(g, self.x, y + (1 - k) * r * 0.8, r * 0.86, id, at);
        g.restore();
      } else drawCreature(g, self.x, y, r * 0.86, id, at);
    },
  };
  return self;
}
