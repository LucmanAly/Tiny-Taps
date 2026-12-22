// A light particle layer for game scenes: soap bubbles, water, crumbs,
// hearts, stars and little flowers, all drawn on one canvas above the scene
// that never catches a touch. It only animates while something is moving, and
// draws far less when a parent chose Calm or the device asks for less motion.

import { quietMotion } from './calm.js';

const rand = (a, b) => a + Math.random() * (b - a);
const PETALS = ['#ffffff', '#ffd6e0', '#fff0a8', '#e3d0ff', '#ffc9a8'];

function heart(g, s) {
  g.beginPath();
  g.moveTo(0, s * 0.35);
  g.bezierCurveTo(-s, -s * 0.35, -s * 0.5, -s, 0, -s * 0.4);
  g.bezierCurveTo(s * 0.5, -s, s, -s * 0.35, 0, s * 0.35);
  g.fill();
}

function star(g, s) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? s * 0.32 : s;
    const a = (i / 8) * Math.PI * 2;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.fill();
}

const DRAW = {
  bubble(g, p) {
    g.globalAlpha *= 0.9;
    g.fillStyle = 'rgba(214, 240, 255, 0.35)';
    g.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    g.lineWidth = Math.max(1.5, p.r * 0.09);
    g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255, 170, 215, 0.7)';
    g.beginPath(); g.arc(0, 0, p.r * 0.78, 0.4, 1.7); g.stroke();
    g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(-p.r * 0.36, -p.r * 0.4, p.r * 0.22, p.r * 0.13, -0.7, 0, 7); g.fill();
  },
  ring(g, p) {
    const k = p.age / p.ttl;
    g.globalAlpha *= 1 - k * 0.6;
    g.strokeStyle = p.color;
    g.lineWidth = Math.max(1, p.r * 0.2 * (1 - k));
    g.beginPath(); g.arc(0, 0, p.r * (0.7 + k * 0.75), 0, 7); g.stroke();
  },
  drop(g, p) {
    g.rotate(Math.atan2(p.vy, p.vx) - Math.PI / 2);
    g.fillStyle = p.color;
    g.beginPath(); g.ellipse(0, 0, p.r * 0.62, p.r * 1.25, 0, 0, 7); g.fill();
  },
  crumb(g, p) {
    g.fillStyle = p.color;
    g.beginPath(); g.ellipse(0, 0, p.r, p.r * 0.7, 0, 0, 7); g.fill();
  },
  heart(g, p) { g.rotate(-p.rot * 0.2); g.fillStyle = p.color; heart(g, p.r); },
  star(g, p) { g.fillStyle = p.color; star(g, p.r * (0.6 + 0.4 * Math.sin(p.age * 14))); },
  flower(g, p) {
    const grow = Math.min(1, p.age * 5) * p.r;
    g.strokeStyle = '#5f9d4f'; g.lineWidth = Math.max(2, p.r * 0.22); g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -grow * 1.9); g.stroke();
    g.translate(0, -grow * 2.1);
    g.fillStyle = p.color;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      g.beginPath(); g.arc(Math.cos(a) * grow * 0.6, Math.sin(a) * grow * 0.6, grow * 0.48, 0, 7); g.fill();
    }
    g.fillStyle = '#ffc94a'; g.beginPath(); g.arc(0, 0, grow * 0.42, 0, 7); g.fill();
  },
};

// `host` is the full-screen game stage. Positions are the client coordinates
// a pointer event gives.
export function createFx(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-layer';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const g = canvas.getContext('2d');
  let list = [];
  let frame = 0;
  let last = 0;
  let w = 0, h = 0, dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = host.clientWidth; h = host.clientHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  resize();

  function tick(now) {
    // A frame's clock can be a little behind the touch that asked for it.
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    list = list.filter(p => p.age < p.ttl && p.y < h + 60 && p.y > -80);
    for (const p of list) {
      p.age += dt;
      p.vy += p.gravity * dt;
      p.x += (p.vx + (p.sway ? Math.sin(p.age * 3 + p.rot) * p.sway : 0)) * dt;
      p.y += p.vy * dt;
      g.save();
      g.globalAlpha = Math.max(0, Math.min(1, (p.ttl - p.age) * 4));
      g.translate(p.x, p.y);
      DRAW[p.kind](g, p);
      g.restore();
    }
    frame = list.length ? requestAnimationFrame(tick) : 0;
    if (!frame) g.clearRect(0, 0, w, h);
  }

  function add(kind, x, y, count, make) {
    const n = quietMotion() ? Math.max(1, Math.round(count * 0.3)) : count;
    for (let i = 0; i < n && list.length < 220; i++) {
      list.push({ kind, x, y, vx: 0, vy: 0, gravity: 0, r: 6, age: 0, ttl: 1, rot: rand(0, 6), color: '#fff', sway: 0, ...make(i) });
    }
    if (!frame && list.length) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  return {
    resize,
    bubbles(x, y, count = 1, size = 16) {
      add('bubble', x, y, count, () => ({
        x: x + rand(-size, size), y: y + rand(-size, size) * 0.6, vx: rand(-24, 24), vy: rand(-120, -50),
        r: size * rand(0.5, 1.2), ttl: rand(1.6, 3.4), sway: 26,
      }));
    },
    // Pops a floating bubble under a finger; true if there was one.
    pop(x, y) {
      const hit = list.find(p => p.kind === 'bubble' && Math.hypot(p.x - x, p.y - y) < p.r + 22);
      if (!hit) return false;
      hit.age = hit.ttl;
      add('drop', hit.x, hit.y, 6, () => ({ vx: rand(-130, 130), vy: rand(-150, 20), gravity: 500, r: rand(2, 4), ttl: 0.45, color: '#dff4ff' }));
      return true;
    },
    // A colored bubble bursting: two rings and drops flying out all around.
    burst(x, y, color, size = 40, count = 10) {
      add('ring', x, y, 1, () => ({ r: size, ttl: 0.3, color: '#ffffff' }));
      add('ring', x, y, 1, () => ({ r: size * 0.7, ttl: 0.36, color }));
      add('drop', x, y, count, i => {
        const a = (i / count) * Math.PI * 2 + rand(-0.2, 0.2), v = size * rand(4, 7.5);
        return { x: x + Math.cos(a) * size * 0.6, y: y + Math.sin(a) * size * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gravity: 260, r: rand(3, 7), ttl: rand(0.3, 0.55), color: i % 3 ? color : '#ffffff' };
      });
    },
    splash(x, y, count = 16, power = 1) {
      add('drop', x, y, count, () => ({
        x: x + rand(-40, 40) * power, vx: rand(-210, 210) * power, vy: rand(-420, -170) * power, gravity: 980,
        r: rand(3, 7), ttl: rand(0.6, 1), color: Math.random() < 0.5 ? '#8fd3f5' : '#d8f1ff',
      }));
    },
    mud(x, y, count = 10) {
      add('drop', x, y, count, () => ({
        vx: rand(-190, 190), vy: rand(-330, -90), gravity: 1000, r: rand(3, 7), ttl: rand(0.5, 0.8),
        color: Math.random() < 0.5 ? '#7a5230' : '#97693f',
      }));
    },
    rain(x0, x1, y, count = 8) {
      add('drop', x0, y, count, () => ({ x: rand(x0, x1), y: y + rand(-8, 8), vx: rand(-14, 14), vy: rand(380, 560), gravity: 500, r: rand(3, 5), ttl: 0.7, color: '#9bdcfa' }));
    },
    crumbs(x, y, color, count = 9) {
      add('crumb', x, y, count, () => ({ vx: rand(-150, 150), vy: rand(-230, -40), gravity: 820, r: rand(2.5, 6), ttl: rand(0.5, 0.9), color }));
    },
    hearts(x, y, count = 5) {
      add('heart', x, y, count, i => ({ x: x + rand(-50, 50), y: y + rand(-20, 20), vy: rand(-130, -70), r: rand(9, 17), ttl: rand(1, 1.7), sway: 34, color: i % 2 ? '#ff8fab' : '#ff6f8f' }));
    },
    stars(x, y, count = 8, spread = 90) {
      add('star', x, y, count, () => ({ x: x + rand(-spread, spread), y: y + rand(-spread, spread), vy: rand(-26, 4), r: rand(8, 17), ttl: rand(0.5, 1.1), color: Math.random() < 0.6 ? '#fff6b0' : '#ffffff' }));
    },
    flower(x, y) {
      add('flower', x, y, 1, () => ({ r: rand(9, 14), ttl: 5, color: PETALS[Math.floor(Math.random() * PETALS.length)] }));
    },
    stop() { cancelAnimationFrame(frame); frame = 0; list = []; canvas.remove(); },
  };
}
