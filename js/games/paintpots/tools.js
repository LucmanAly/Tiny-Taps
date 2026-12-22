// Three ways to get paint from the pot onto somebody: shots that fly to the
// finger, a jet that follows it, and a brush the size of a broom.

import { COLORS } from './cast.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// `hit(x, y, r, stroke)` is told where paint lands; r is its radius.
export function createTools(world, pot, hit) {
  let kind = 'shots', balls = [], id = 'red', brushes = new Map(), wet = 0;
  const { audio } = world;
  const reach = () => world.L.small * (world.L.tall ? 1 : 0.95);

  function shoot(x, y) {
    if (balls.length > 14) return;
    balls.push({ x0: pot.x, y0: pot.y, x, y, t: 0, r: reach() * 0.055, id });
    pot.squish(0.8); pot.feel('oh', 0.22);
    audio.puff(Math.floor(Math.random() * 9));
  }
  const self = {
    get kind() { return kind; },
    use(next, color) { kind = next; id = color; balls = []; brushes.clear(); },
    down(x, y, f) {
      f.wait = 0.17;
      if (kind === 'shots') shoot(x, y);
      else { hit(x, y, reach() * (kind === 'jet' ? 0.105 : 0.115), null); f.sx = x; f.sy = y; }
      if (kind === 'jet') audio.hose();
    },
    // Fingers that are still down, once every frame.
    hold(f, dt) {
      if (kind === 'shots') { f.wait -= dt; if (f.wait <= 0) { f.wait = 0.15; shoot(f.x, f.y); } return; }
      const r = reach() * (kind === 'jet' ? 0.105 : 0.115), way = Math.hypot(f.x - (f.sx ?? f.x), f.y - (f.sy ?? f.y)), n = Math.min(12, Math.ceil(way / (r * 0.6)));
      for (let i = 1; i <= n; i++) hit(f.sx + (f.x - f.sx) * i / n, f.sy + (f.y - f.sy) * i / n, r, kind === 'brush' ? [f.sx + (f.x - f.sx) * (i - 1) / n, f.sy + (f.y - f.sy) * (i - 1) / n] : null);
      if (kind === 'jet') { world.pulse('jet', 0.12, () => { audio.hose(); if (!n) hit(f.x + (Math.random() - 0.5) * r, f.y + (Math.random() - 0.5) * r, r, null); }); pot.squish(0.12); pot.feel('oh', 0.2); }
      else if (way > 2) world.pulse('swish', 0.13, () => audio.puff(4 + Math.round(Math.random() * 6)));
      f.sx = f.x; f.sy = f.y;
    },
    update(dt) {
      wet += dt;
      for (const b of balls) { b.t += dt / 0.24; if (b.t >= 1) hit(b.x, b.y, reach() * 0.135, null, true); }
      balls = balls.filter(b => b.t < 1);
    },
    draw(g, fingers) {
      const { u } = world.L, { color, dark } = COLORS[id];
      for (const b of balls) {
        const at = k => [b.x0 + (b.x - b.x0) * k, b.y0 + (b.y - b.y0) * k - Math.sin(k * Math.PI) * world.h * 0.07];
        for (let i = 4; i >= 0; i--) { const k = clamp(b.t - i * 0.07, 0, 1), [x, y] = at(k), r = b.r * (1 - i * 0.16) * (1 + k * 0.7); g.fillStyle = dark; g.beginPath(); g.arc(x, y + r * 0.12, r * 1.1, 0, 7); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      }
      for (const f of fingers) {
        if (kind === 'jet') {
          const mx = (pot.x + f.x) / 2, my = Math.min(pot.y, f.y) - 30 * u + Math.sin(wet * 30) * 6 * u, wide = reach() * 0.075;
          g.lineCap = 'round';
          for (const [c, w] of [[dark, 1.14], [color, 1], ['rgba(255, 255, 255, 0.55)', 0.24]]) { g.strokeStyle = c; g.lineWidth = wide * w; g.beginPath(); g.moveTo(pot.x, pot.y); g.quadraticCurveTo(mx, my, f.x, f.y); g.stroke(); }
          g.fillStyle = color; for (let i = 0; i < 7; i++) { const a = wet * 14 + i * 0.9; g.beginPath(); g.arc(f.x + Math.cos(a) * wide * 0.9, f.y + Math.sin(a * 1.3) * wide * 0.9, wide * (0.34 + 0.12 * Math.sin(a * 3)), 0, 7); g.fill(); }
        } else if (kind === 'brush') {
          const r = reach() * 0.115, lean = clamp((f.x - f.px) * 0.02, -0.5, 0.5);
          f.lean = (f.lean || 0) * 0.8 + lean * 0.2;
          g.save(); g.translate(f.x, f.y); g.rotate(0.5 + f.lean);
          g.strokeStyle = '#6b4a3a'; g.lineJoin = 'round'; g.lineWidth = 3 * u;
          g.fillStyle = '#e8a35c'; g.beginPath(); g.moveTo(-r * 0.2, -r * 1.5); g.quadraticCurveTo(-r * 0.36, -r * 3.4, -r * 0.12, -r * 5.2); g.lineTo(r * 0.12, -r * 5.2); g.quadraticCurveTo(r * 0.36, -r * 3.4, r * 0.2, -r * 1.5); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = '#d5dbe8'; g.fillRect(-r * 0.62, -r * 1.7, r * 1.24, r * 0.7); g.strokeRect(-r * 0.62, -r * 1.7, r * 1.24, r * 0.7);
          g.fillStyle = color; g.strokeStyle = dark; g.beginPath(); g.moveTo(-r * 0.62, -r); g.quadraticCurveTo(-r * 1.1, r * 0.2, -r * 0.2, r * 0.75); g.quadraticCurveTo(r * 0.1, r * 1.05, r * 0.2, r * 0.7); g.quadraticCurveTo(r * 1.1, r * 0.2, r * 0.62, -r); g.closePath(); g.fill(); g.stroke();
          g.restore();
        }
      }
    },
  };
  return self;
}
export const TOOLS = ['shots', 'jet', 'brush'];
