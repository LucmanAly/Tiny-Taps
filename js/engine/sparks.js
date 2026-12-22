// Fire, smoke and fireworks, drawn on a game's own canvas so smoke can roll
// in front of a rocket and fireworks can glow behind it. `world` is the game's
// shared state: w, h, small (the shorter side), quiet, font and audio.

import { randFloat as rand } from './rand.js';

export const RAINBOW = ['#ff5f5f', '#ff9f3c', '#ffd93c', '#5fd068', '#4fa8f5', '#a875ec'];

// A soft round puff, painted once per color.
function puff(color, solid = 0.5) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d'), fill = g.createRadialGradient(48, 48, 48 * solid * 0.6, 48, 48, 48);
  fill.addColorStop(0, color);
  fill.addColorStop(1, color + '00');
  g.fillStyle = fill;
  g.fillRect(0, 0, 96, 96);
  return c;
}

// A round cartoon cloud: white, with a shaded underside.
function billow(light, shade) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'), fill = g.createRadialGradient(54, 46, 18, 60, 56, 66), edge = g.createRadialGradient(64, 64, 50, 64, 64, 63);
  fill.addColorStop(0, light);
  fill.addColorStop(0.62, light);
  fill.addColorStop(1, shade);
  g.fillStyle = fill;
  g.fillRect(0, 0, 128, 128);
  edge.addColorStop(0, '#000000');
  edge.addColorStop(1, '#00000000');
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = edge;
  g.fillRect(0, 0, 128, 128);
  return c;
}

// Points along a shape, about one unit across, for a firework to fly out to.
const outline = corners => () => Array.from({ length: 48 }, (_, i) => {
  const k = i / 48 * corners.length, c = Math.floor(k), f = k - c, p = corners[c], q = corners[(c + 1) % corners.length];
  return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
});
const SHAPES = {
  circle: () => Array.from({ length: 40 }, (_, i) => [Math.cos(i / 40 * 6.283), Math.sin(i / 40 * 6.283)]),
  square: outline([[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]]),
  triangle: outline([[0, -1], [1, 0.8], [-1, 0.8]]),
  diamond: outline([[0, -1.05], [0.85, 0], [0, 1.05], [-0.85, 0]]),
  ball: () => Array.from({ length: 44 }, () => { const a = rand(0, 6.283), d = Math.sqrt(Math.random()); return [Math.cos(a) * d, Math.sin(a) * d]; }),
  rings: () => Array.from({ length: 48 }, (_, i) => { const a = i / 24 * 6.283, d = i % 2 ? 1 : 0.55; return [Math.cos(a) * d, Math.sin(a) * d]; }),
  heart: () => Array.from({ length: 44 }, (_, i) => { const a = i / 44 * 6.283; return [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; }),
  star: () => Array.from({ length: 50 }, (_, i) => {
    const k = i / 5, c = Math.floor(k), f = k - c, at = n => { const a = n / 10 * 6.283 - 1.571, d = n % 2 ? 0.45 : 1; return [Math.cos(a) * d, Math.sin(a) * d]; };
    const [p, q] = [at(c), at(c + 1)];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  }),
};
const digits = new Map();
// The number itself, as a firework.
function numeral(n, font) {
  if (!digits.has(n)) {
    const c = document.createElement('canvas'), out = [];
    c.width = 90; c.height = 60;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = `900 62px ${font}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), 45, 33);
    const { data } = g.getImageData(0, 0, 90, 60), step = n > 9 ? 5 : 4;
    for (let y = 2; y < 60; y += step) for (let x = 2; x < 90; x += step) if (data[(y * 90 + x) * 4 + 3] > 120) out.push([(x - 45) / 30, (y - 30) / 30]);
    digits.set(n, out);
  }
  return digits.get(n);
}

export function createSparks(world) {
  const { audio } = world;
  const soft = { white: billow('#ffffff', '#cfc6e2'), dust: billow('#fff3dc', '#dcc49a'), fire: puff('#ff8a2a', 0.7), hot: puff('#fff2a0', 0.8), red: puff('#f0433a', 0.6) };
  const glows = new Map();
  const glow = color => { if (!glows.has(color)) glows.set(color, puff(color, 0.15)); return glows.get(color); };
  let smoke = [], fire = [], sparks = [], climbing = [];
  const less = n => world.quiet ? Math.ceil(n * 0.35) : n;

  const self = {
    smoke(x, y, count, { spread = 1, up = 0, size = world.small * 0.09, tint = 'white', ttl = 1.6 } = {}) {
      for (let i = 0; i < less(count) && smoke.length < 64; i++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        smoke.push({ x: x + rand(-1, 1) * size * (0.5 + spread), y: y + rand(-0.3, 0.2) * size, vx: side * rand(0.1, 1) * world.w * 0.62 * spread, vy: -rand(0, 1) * world.h * (0.05 + up), r: size * rand(0.7, 1.3), grow: size * rand(0.9, 1.9), age: 0, ttl: ttl * rand(0.7, 1.2), tint });
      }
    },
    // The flame of an engine `wide` across, pointing down its own axis.
    flame(x, y, wide, power, rot = 0) {
      const n = less(3);
      for (let i = 0; i < n && fire.length < 90; i++) {
        const v = world.h * rand(0.5, 0.95) * power, a = rot + rand(-0.13, 0.13);
        fire.push({ x: x + rand(-0.36, 0.36) * wide, y, vx: -Math.sin(a) * v, vy: Math.cos(a) * v, r: wide * rand(0.42, 0.66), age: 0, ttl: rand(0.16, 0.34) * (0.6 + power * 0.5) });
      }
    },
    // Lets one off from (x0, y0) toward (x, y). `shape` is a number to write or
    // one of: ball, rings, circle, square, triangle, diamond, heart, star.
    firework(x0, y0, x, y, shape, size = world.small * 0.3) {
      if (climbing.length > 9) return;
      audio.whistle();
      climbing.push({ x0, y0, x, y, shape, size, age: 0, ttl: 0.42 });
    },
    burst(x, y, shape, size, r = size * 0.04) {
      const list = typeof shape === 'number' ? numeral(shape, world.font) : SHAPES[shape]();
      const color = RAINBOW[Math.floor(Math.random() * 6)], other = RAINBOW[Math.floor(Math.random() * 6)];
      const skip = world.quiet || sparks.length > 420 ? 2 : 1;
      list.forEach(([dx, dy], i) => {
        if (i % skip) return;
        sparks.push({ x0: x, y0: y, dx: dx * size, dy: dy * size, x, y, px: x, py: y, age: 0, ttl: (typeof shape === 'number' ? 2.6 : 1.7) * rand(0.85, 1.1), color: i % 3 ? color : other, r: Math.max(3.2, r) });
      });
      audio.crackle();
    },
    update(dt, drift = 0) {
      for (const p of smoke) {
        p.age += dt;
        const drag = Math.exp(-2.6 * dt);
        p.vx *= drag; p.vy *= drag;
        p.x += p.vx * dt; p.y += (p.vy + drift) * dt;
        p.r += p.grow * dt;
      }
      for (const p of fire) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (const p of climbing) { p.age += dt; if (p.age >= p.ttl) self.burst(p.x, p.y, p.shape, p.size); }
      for (const p of sparks) {
        p.age += dt;
        const k = 1 - Math.exp(-p.age * 7);
        p.px = p.x; p.py = p.y;
        p.x = p.x0 + p.dx * k;
        p.y = p.y0 + p.dy * k + Math.max(0, p.age - 0.55) ** 2 * world.h * 0.16;
      }
      smoke = smoke.filter(p => p.age < p.ttl && p.y - p.r < world.h);
      fire = fire.filter(p => p.age < p.ttl);
      climbing = climbing.filter(p => p.age < p.ttl);
      sparks = sparks.filter(p => p.age < p.ttl);
    },
    drawFire(g) {
      for (const p of fire) {
        const k = p.age / p.ttl, r = p.r * (1 - k * 0.55), art = k < 0.35 ? soft.hot : k < 0.75 ? soft.fire : soft.red;
        g.globalAlpha = Math.min(1, (1 - k) * 1.8);
        g.drawImage(art, p.x - r, p.y - r, r * 2, r * 2);
      }
      g.globalAlpha = 1;
    },
    drawSmoke(g) {
      for (const p of smoke) {
        const k = p.age / p.ttl;
        g.globalAlpha = Math.min(1, (1 - k) * 1.5) * 0.92;
        g.drawImage(soft[p.tint], p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      g.globalAlpha = 1;
    },
    drawSparks(g) {
      g.lineCap = 'round';
      for (const p of climbing) {
        const k = p.age / p.ttl, e = 1 - (1 - k) ** 2, at = q => [p.x0 + (p.x - p.x0) * q, p.y0 + (p.y - p.y0) * q];
        g.strokeStyle = '#fff3b0'; g.lineWidth = 5; g.globalAlpha = 0.9;
        g.beginPath(); g.moveTo(...at(Math.max(0, e - 0.16))); g.lineTo(...at(e)); g.stroke();
      }
      for (const p of sparks) {
        const left = 1 - p.age / p.ttl;
        g.globalAlpha = Math.min(1, left * 3) * (left < 0.3 && Math.random() < 0.3 ? 0.4 : 1);
        g.drawImage(glow(p.color), p.x - p.r * 3.4, p.y - p.r * 3.4, p.r * 6.8, p.r * 6.8);
        g.strokeStyle = p.color; g.lineWidth = p.r * 2 * (0.5 + left * 0.5);
        g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x + 0.1, p.y); g.stroke();
        g.fillStyle = '#fffbe6';
        g.beginPath(); g.arc(p.x, p.y, p.r * 0.45, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    },
    clear() { smoke = []; fire = []; sparks = []; climbing = []; },
  };
  return self;
}
