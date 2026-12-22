// The crane and its wrecking ball. An old tower of sleepy blocks has somebody
// very big shut in behind it. The ball whips after the finger and everything it
// meets goes flying. Whoever was behind it gets a swing on the ball.

import { drawFace } from '../../../engine/face.js';
import { put } from '../../../engine/cutouts.js';
import { ink, painted } from '../../../engine/storybook.js';
import { pick } from '../../../engine/rand.js';
import { LARGE } from '../cast.js';
import { limb } from '../fleet.js';
import { clamp, mix, rand, step } from './kit.js';

const COLORS = ['#ff7f6b', '#ffb83d', '#5fc4e8', '#a98bea', '#7ed08a', '#ff93c0'];
const blockArt = (c, i) => ({ vb: [-54, -54, 108, 108], body: painted(`<rect x="-49" y="-49" width="98" height="98" rx="11" fill="${c}" ${ink(5)}/><rect x="-38" y="-38" width="76" height="76" rx="8" fill="none" stroke="#fff" stroke-width="5" opacity=".45"/>${i % 3 === 0 ? '<path d="M-49,20 L-20,49 M-49,-16 L16,49 M-20,-49 L49,20 M16,-49 L49,-16" stroke="#fff" stroke-width="6" opacity=".22"/>' : ''}`) });

export const smash = {
  friends: () => 0,
  star: () => [pick(LARGE)],
  art: L => Object.fromEntries(COLORS.map((c, i) => [`block${i}`, [blockArt(c, i), L.small / 390]])),
  create(world, { art, stars, level, L }) {
    const { audio, fx, sparks } = world, u = L.u, cols = L.tall ? 3 : 4, rows = L.tall ? [4, 5, 6][level - 1] : [2, 3, 3][level - 1];
    const size = Math.min(L.w * (L.tall ? 0.21 : 0.105), (L.ground - L.top) * (L.tall ? 0.66 : 0.72) / rows), midX = L.w * (L.tall ? 0.63 : 0.66), left = midX - cols * size / 2, big = stars[0], tallness = rows * size;
    const friend = { s: Math.min(tallness * 1.42, L.w * (L.tall ? 0.95 : 0.5)), x: midX, hop: 0 };
    const blocks = [];
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) blocks.push({ c, r, x: left + (c + 0.5) * size, y: L.ground - (r + 0.5) * size, vx: 0, vy: 0, rot: 0, vrot: 0, art: (c * 2 + r * 5) % 6, face: (c + r * 2) % 3 !== 1, hits: level === 3 && (c + r) % 4 === 0 ? 2 : 1, free: false, age: 0, crack: false });
    const pivot = L.tall ? { x: L.w * 0.24, y: L.top + 26 * u } : { x: L.w * 0.36, y: L.top + 6 * u }, cable = (L.ground - pivot.y) * (L.tall ? 0.44 : 0.56), R = world.small * (L.tall ? 0.1 : 0.095);
    const park = { x: L.w * (L.tall ? 0.27 : 0.16), y: L.ground, k: L.park * (L.tall ? 0.72 : 0.9) }, total = blocks.length;
    const ball = { x: pivot.x + cable * 0.2, y: pivot.y + cable, vx: 0, vy: 0, roll: 0 };
    let aim = null, over = 0, swing = 0, rider = false;
    const job = {
      park, focus: { x: midX, y: L.ground - tallness * 0.62, r: Math.min(L.w * 0.42, Math.max(tallness * 0.72, size * 2.2)) }, live: false, done: false, ending: false, left: total,
      start(rig) { job.rig = rig; rig.folded = false; audio.crane(); },
      targets: () => blocks.filter(b => !b.free).sort((a, b) => b.r - a.r).map(b => ({ x: b.x, y: b.y, r: size * 0.7 })),
      down(x, y, f) { if (job.ending) return false; aim = { x, y, f, hit: false, t: 0 }; audio.whoosh(); return true; },
      move(x, y, f) { if (job.ending) return; if (aim && aim.f === f) { aim.x = x; aim.y = y; } else aim = { x, y, f, hit: false, t: 0 }; },
      update(dt) {
        friend.hop = Math.abs(Math.sin(world.time * 3.4)) * 12 * u;
        for (const b of blocks) moveBlock(b, dt);
        if (!job.live) return;
        const { rig } = job;
        if (job.ending) { finale(dt); return; }
        // On the finger's lead while there is one, else a heavy pendulum.
        for (let n = 0; n < 3; n++) {
          const h = dt / 3, held = aim && (world.fingers.has(aim.f.id) || !aim.hit);
          if (held) { aim.t += h; ball.vx += ((aim.x - ball.x) * 190 - ball.vx * 17) * h; ball.vy += ((aim.y - ball.y) * 190 - ball.vy * 17) * h; if (Math.hypot(aim.x - ball.x, aim.y - ball.y) < R * 0.7 || aim.t > 0.6) aim.hit = true; } else ball.vy += 1900 * u * h;
          ball.x += ball.vx * h; ball.y += ball.vy * h;
          if (!held) {
            const dx = ball.x - pivot.x, dy = ball.y - pivot.y, d = Math.hypot(dx, dy) || 1;
            if (d > cable) { const nx = dx / d, ny = dy / d, out = ball.vx * nx + ball.vy * ny, back = mix(d, cable, 0.3); ball.x = pivot.x + nx * back; ball.y = pivot.y + ny * back; if (out > 0) { ball.vx -= out * nx; ball.vy -= out * ny; } }
            ball.vx *= 1 - 0.5 * h; ball.vy *= 1 - 0.3 * h;
          }
          if (ball.y > L.ground - R) { ball.y = L.ground - R; ball.vy *= -0.3; }
          knock(!!held);
        }
        rig.look = [clamp((ball.x - rig.x) / 90, -1, 1), clamp((ball.y - rig.y + 60) / 120, -1, 1)];
      },
      draw(g, rig) {
        if (big && !rider) put(g, big.big, big.box, friend.x, L.ground - friend.hop, friend.s, { foot: true, rot: Math.sin(world.time * 4) * 0.03 });
        for (const b of blocks) if (b.age < 2.4) drawBlock(g, b);
        if (!rig) return;
        rig.draw(g);
        crane(g, rig);
      },
    };
    function moveBlock(b, dt) {
      if (b.free) { b.age += dt; b.vy += 1700 * u * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vrot * dt; if (b.y > L.ground - size * 0.4 && b.vy > 0) { b.y = L.ground - size * 0.4; if (b.vy > 420 * u) { world.pulse('knock', 0.07, () => audio.thud()); sparks.smoke(b.x, L.ground, 2, { spread: 0.2, size: 20 * u, tint: 'dust', ttl: 0.6 }); } b.vy *= -0.42; b.vx *= 0.7; b.vrot *= 0.6; } return; }
      // Nothing underneath: down it comes, one storey.
      const under = blocks.filter(o => !o.free && o.c === b.c && o.r < b.r).length, y = L.ground - (under + 0.5) * size;
      if (b.y < y - 1) { b.vy += 2200 * u * dt; b.y += b.vy * dt; if (b.y >= y) { b.y = y; b.vy = 0; world.pulse('land', 0.09, () => audio.thud()); b.jolt = 0.3; } }
      b.jolt = Math.max(0, (b.jolt || 0) - dt);
    }
    function knock(held) {
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed < 110 * u && !held) return;
      for (const b of blocks) {
        if (b.free || Math.abs(b.x - ball.x) > size / 2 + R * 0.8 || Math.abs(b.y - ball.y) > size / 2 + R * 0.8) continue;
        if (b.wait > world.time) continue;
        if (--b.hits > 0) { b.crack = true; b.wait = world.time + 0.25; b.jolt = 0.35; audio.clack(2); audio.thud(); world.shake(6); ball.vx *= -0.4; continue; }
        const k = Math.max(speed, 520 * u) / (speed || 1);
        loose(b, ball.vx * k * 0.62 + rand(-120, 240) * u, ball.vy * k * 0.4 - rand(240, 620) * u);
        ball.vx *= 0.86; ball.vy *= 0.86;
        world.pulse('crash', 0.12, () => audio.crash()); audio.bell((total - job.left) % 12); world.shake(11);
        sparks.smoke(b.x, b.y, 4, { spread: 0.3, size: 30 * u, tint: 'dust', ttl: 0.9 }); fx.stars(b.x, b.y, 7, size);
      }
      if (!job.ending && job.left <= Math.floor(total * 0.2)) tumble();
    }
    function loose(b, vx, vy) { Object.assign(b, { free: true, vx, vy, vrot: rand(-9, 9), age: 0 }); job.left--; }
    function tumble() {
      job.ending = true; over = 0;
      for (const b of blocks) if (!b.free) loose(b, rand(-520, 520) * u, rand(-900, -300) * u);
      job.left = 0;
      audio.crash(); audio.boom(); audio.tada(); world.shake(26);
      sparks.smoke(midX, L.ground - size, 16, { spread: 0.8, size: 52 * u, tint: 'dust' }); fx.stars(midX, L.ground - tallness * 0.5, 22, tallness * 0.6);
      job.rig.feel('laugh', 3); job.rig.jump(0.7);
    }
    const HOP = 1.35, OFF = 6.1;
    function finale(dt) {
      const was = over, { rig } = job;
      over += dt;
      if (was < 0.35 && over >= 0.35) { world.voiceOf(big && big.card) || audio.giggle(); fx.hearts(midX, L.ground - friend.s * 0.7, 8); }
      if (over < HOP) { friend.hop = Math.abs(Math.sin(over * 9)) * 60 * u; ball.x = mix(ball.x, pivot.x + cable * 0.3, dt * 4); ball.y = mix(ball.y, pivot.y + cable * 0.95, dt * 4); return; }
      if (was < HOP) { audio.spring(3); }
      if (over < HOP + 0.7) return;
      if (!rider) { rider = true; swing = 0.55; audio.thud(); audio.boing(); rig.squash(1.2); world.shake(10); }
      // Higher with every swing, right across the screen.
      const t = over - HOP - 0.7, pull = cable * (L.tall ? 1.12 : 1), wide = Math.asin(Math.min(0.95, L.w * 0.3 / pull)), reach = wide * Math.min(1, 0.4 + t * 0.2), before = swing;
      swing = Math.cos(t * 3.4) * reach;
      ball.x = pivot.x + (L.w * 0.5 - pivot.x) * step(t, 0, 1) + Math.sin(swing) * pull; ball.y = pivot.y + Math.cos(swing) * pull;
      if (Math.sign(before) !== Math.sign(swing)) { audio.whoosh(); audio.giggle(); fx.stars(ball.x, ball.y, 10, 90 * u); }
      if (was < OFF && over >= OFF) { audio.plummet(0.6); rig.take(big, ball.x, ball.y - R, friend.s * 0.7, 2.2); rig.folded = true; }
      if (over > OFF + 1) { rig.speed = 900; const k = over - OFF - 1; rig.rot = -0.16 * step(k, 0, 0.3); world.pulse('off', 1.2, () => rig.call()); rig.x += k * 1900 * u * dt; if (rig.x > L.w + 180 * rig.k) job.done = true; }
    }
    function drawBlock(g, b) {
      const k = b.free ? clamp((2.4 - b.age) * 2.5, 0, 1) : 1, wob = b.jolt ? Math.sin(world.time * 60) * b.jolt * 0.2 : 0;
      g.save(); g.translate(b.x, b.y); g.rotate(b.rot + wob); g.scale(size / 100 * k, size / 100 * k);
      const s = art[`block${b.art}`]; if (s) g.drawImage(s.canvas, ...s.vb);
      if (b.crack) { g.strokeStyle = 'rgba(80, 50, 70, 0.75)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-34, -40); g.lineTo(-8, -8); g.lineTo(-22, 12); g.lineTo(10, 40); g.moveTo(-8, -8); g.lineTo(30, -20); g.stroke(); }
      if (b.face) drawFace(g, 0, 4, 38, { mood: b.free ? 'laugh' : b.jolt || b.crack ? 'oh' : 'sleep' });
      g.restore();
    }
    function crane(g, rig) {
      const [bx, by] = rig.at(-22, -100), tx = job.ending && rider ? mix(pivot.x, L.w * 0.5, step(over - HOP - 0.7, 0, 1)) : pivot.x, ty = pivot.y;
      if (rig.folded) return;
      limb(g, bx, by, tx, ty, 17 * u, '#ffc53d');
      // The lattice of the boom.
      const dx = tx - bx, dy = ty - by, d = Math.hypot(dx, dy), n = Math.floor(d / (24 * u)), nx = -dy / d * 7 * u, ny = dx / d * 7 * u;
      g.strokeStyle = '#d99224'; g.lineWidth = 3.5 * u; g.beginPath();
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, s = i % 2 ? 1 : -1; g.moveTo(bx + dx * a + nx * s, by + dy * a + ny * s); g.lineTo(bx + dx * b - nx * s, by + dy * b - ny * s); }
      g.stroke();
      g.fillStyle = '#e9453c'; g.beginPath(); g.arc(tx, ty, 11 * u, 0, 7); g.fill(); g.strokeStyle = '#6b4a3a'; g.lineWidth = 3 * u; g.stroke();
      const gone = job.ending && over > OFF;
      if (gone) return;
      limb(g, tx, ty, ball.x, ball.y - R * 0.8, 4 * u, '#8f87a8', '#4d4560');
      rig.ball(g, ball.x, ball.y, R / 42);
      if (big && job.ending && over >= HOP) {
        const s = mix(friend.s, friend.s * 0.82, step(over, HOP, HOP + 0.7)), k = step(over, HOP, HOP + 0.7), x = mix(friend.x, ball.x, k), y = mix(L.ground - s * 0.45, ball.y - R - s * 0.28, k) - Math.sin(k * Math.PI) * 130 * u;
        rider = true; put(g, big.big, big.box, x, y, s, { rot: over < HOP + 0.7 ? 0 : -swing * 1.1 });
      }
    }
    return job;
  },
};
