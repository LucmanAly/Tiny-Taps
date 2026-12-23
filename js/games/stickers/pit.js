// The party after three pages: all the stickers a child has pour onto the screen until
// it is full to the brim. A finger ploughs through them, a tap throws them up. Then
// somebody pulls the plug.

import { randFloat as rand, pick, shuffle } from '../../engine/rand.js';

const LONG = 13, MANY = 44;

export function createPit(world, { life, cuts, owned }) {
  const { audio, sparks, L } = world, { u } = L, all = shuffle([...owned]), n = Math.min(MANY, Math.max(18, all.length)), floor = world.h - L.pad.bottom * 0.5;
  // So big that together they fill two thirds of the screen.
  const r = Math.min(world.small * 0.17, Math.sqrt(world.w * floor * 0.78 / n / 3.6)), balls = [];
  let t = 0, state = 'pour', next = 0, pops = 0, hole = 0;
  all.forEach(id => { cuts.load(id); life.hear(id); });
  const add = i => balls.push({ id: all[i % all.length], x: rand(0.15, 0.85) * world.w, y: -r * 2, vx: rand(-200, 200) * u, vy: rand(300, 700) * u, r: r * rand(0.86, 1.16), rot: rand(-1, 1), vr: rand(-4, 4), sq: 0, vsq: 0, laugh: 0 });
  function boom(x, y, power = 1, reach = world.small * 0.62) { for (const b of balls) { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1; if (d < reach) { const k = (1 - d / reach) * 1500 * u * power; b.vx += dx / d * k; b.vy += dy / d * k - 620 * u * power * (1 - d / reach); b.vr += rand(-9, 9); b.vsq = -6; b.laugh = 1; } } }
  const self = {
    done: false,
    down(f) { pops++; boom(f.x, f.y); audio.boom(); audio.spring(pops % 8); world.shake(10); world.sing(3); const b = balls.find(q => Math.hypot(q.x - f.x, q.y - f.y) < q.r * 1.1); if (b) { life.call(b.id, 0.9); } world.spray(f.x, f.y, ['#ffd93a', '#ff8fc0', '#8fe0ff', '#b8f07a'], 12, 1.2); return true; },
    move() { world.pulse('plough', 0.13, () => { audio.boing(); world.sing(1, 0.7); }); }, up() {},
    help() { boom(rand(0.2, 0.8) * world.w, floor * 0.95, 1.2, world.small); audio.boom(); world.sing(2); },
    update(dt) {
      t += dt; const f = world.finger();
      if (state === 'pour') { next -= dt; while (next < 0 && balls.length < n) { next += 1.7 / n; add(balls.length); if (balls.length % 3 === 0) { audio.pop(); world.sing(1, 0.6); } } if (balls.length >= n && t > 2.4) { state = 'play'; audio.tada(); life.call(pick(balls).id, 1); } }
      if (state === 'play') { world.pulse('rocket', 1.8, () => sparks.firework(rand(0.2, 0.8) * world.w, floor, rand(0.15, 0.85) * world.w, L.top + rand(30, 150) * u, pick(['ball', 'star', 'heart', 'rings', 'circle']), world.small * 0.3)); world.pulse('somebody', 1.3, () => { const b = pick(balls); b.vy = -900 * u; b.laugh = 1; life.call(b.id, 0.4, 1.1); }); if (t > LONG) { state = 'plug'; t = 0; audio.pop(); audio.glug(); audio.bigBurp(0.9); world.shake(12); } }
      if (state === 'plug') { hole = Math.min(1, hole + dt * 2.2); world.pulse('glug', 0.2, () => audio.glug()); if (t > 4.2 || !balls.length) self.done = true; }
      // Two passes a frame: fall, push apart, stay inside.
      for (let pass = 0; pass < 2; pass++) {
        const h = dt / 2;
        for (const b of balls) {
          b.vy += 2300 * u * h; if (f) { const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy) || 1, q = b.r + 46 * u; if (d < q) { b.x += dx / d * (q - d) * 0.5; b.y += dy / d * (q - d) * 0.5; b.vx += (f.dx * 16 + dx / d * 260 * u) * 0.5; b.vy += (f.dy * 16 + dy / d * 260 * u) * 0.5; b.laugh = 0.5; } }
          if (state === 'plug') { const dx = world.w / 2 - b.x; b.vx += Math.sign(dx) * 1500 * u * h; b.vr += dx * 0.02 * h; }
          const v = Math.hypot(b.vx, b.vy), most = 2600 * u; if (v > most) { b.vx *= most / v; b.vy *= most / v; }
          b.x += b.vx * h; b.y += b.vy * h; b.rot += b.vr * h; b.vr += (b.vx / b.r - b.vr) * h * 3; b.vx *= 1 - h * 0.7;
        }
        for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) { const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, q = a.r + b.r; if (dx > q || dx < -q || dy > q || dy < -q) continue; const d = Math.hypot(dx, dy) || 1; if (d >= q) continue; const nx = dx / d, ny = dy / d, p = (q - d) * 0.42; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const m = v * 0.62; a.vx += nx * m; a.vy += ny * m; b.vx -= nx * m; b.vy -= ny * m; } }
        for (const b of balls) { if (b.x < b.r * 0.8) { b.x = b.r * 0.8; b.vx = Math.abs(b.vx) * 0.5; } if (b.x > world.w - b.r * 0.8) { b.x = world.w - b.r * 0.8; b.vx = -Math.abs(b.vx) * 0.5; } const open = hole * world.small * 0.26; if (b.y > floor - b.r * 0.8 && !(open && Math.abs(b.x - world.w / 2) < open)) { b.y = floor - b.r * 0.8; if (b.vy > 420 * u) { b.vsq = -5; } b.vy *= -0.35; b.vx *= 0.94; } }
      }
      for (const b of balls) { b.vsq += (-230 * b.sq - 11 * b.vsq) * dt; b.sq = Math.max(-0.3, Math.min(0.3, b.sq + b.vsq * dt)); b.laugh = Math.max(0, b.laugh - dt); }
      for (let i = balls.length - 1; i >= 0; i--) if (balls[i].y > world.h + r * 2) balls.splice(i, 1);
    },
    back(g) {
      const s = g.createLinearGradient(0, 0, 0, world.h); s.addColorStop(0, '#ff9fd0'); s.addColorStop(1, '#ffe08a'); g.fillStyle = s; g.fillRect(-30, -30, world.w + 60, world.h + 60);
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + world.time * 0.3, q = world.w + world.h; g.fillStyle = i % 2 ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(world.w / 2, floor * 0.6); g.lineTo(world.w / 2 + Math.cos(a) * q, floor * 0.6 + Math.sin(a) * q); g.lineTo(world.w / 2 + Math.cos(a + 0.225) * q, floor * 0.6 + Math.sin(a + 0.225) * q); g.fill(); }
      if (hole) { g.fillStyle = '#5a2b78'; g.beginPath(); g.ellipse(world.w / 2, floor + 4 * u, world.small * 0.3 * hole, world.small * 0.09 * hole, 0, 0, 6.3); g.fill(); }
    },
    draw(g) { for (const b of balls) cuts.draw(g, b.id, b.x, b.y, b.r * 2.45, { rot: b.rot, sx: 1 - b.sq * 0.6, sy: 1 + b.sq, lift: 5 * u, mood: b.laugh ? 'laugh' : 'smile' }); },
    look: () => ({ state, size: balls.length, x: world.w / 2, y: floor * 0.8 }),
    stop() { balls.length = 0; },
  };
  audio.whistle();
  return self;
}
