// The page folds itself into a paper plane, everybody jumps on, and off it goes. A
// finger flies it: through rings of stars and clouds, with loops when it is tapped.
// More friends hang on balloons on the way. At the end it dives into the glass.

import { randFloat as rand, pick } from '../../../engine/rand.js';
import { crew, fall, fling, release } from './crew.js';

const SKIES = [['#5cc3f7', '#c9f0ff'], ['#ff9d6e', '#ffe0a8'], ['#3a2f86', '#a06ad0']], RING = ['#ffd93a', '#ff8fc0', '#8fe0ff', '#b8f07a'], LONG = 15;

export function createPlane(world, me) {
  const { audio, fx, sparks, L } = world, { u } = L, { life, cuts } = me, people = crew(world, life, cuts, me.owned, { few: 10, many: 14 });
  const W = Math.min(world.w * 0.94, L.floor * 0.8), sky = pick(SKIES), page = me.paper;
  const p = { x: world.w * 0.5, y: L.floor * 0.5, vy: 0, a: 0, loop: 0, vloop: 0, sq: 0, vsq: 0 }, start = people.slice(0, 5), later = people.slice(5), riders = [];
  let state = 'fold', t = 0, seen = 0, things = [], next = 0.4, speed = 0, nose = 0;
  const clouds = Array.from({ length: 9 }, (_, i) => ({ x: rand(0, 1.4) * world.w, y: (i + rand(0, 0.8)) / 9 * L.floor * 1.05, r: rand(20, 58) * u, z: rand(0.3, 1.1) }));
  people.forEach(b => { b.st = 'ground'; b.vy = 0; b.off = 0; });
  later.forEach(b => { b.st = 'hide'; });
  // Where rider i sits, in the plane's own measure.
  const seat = i => { const n = Math.max(5, riders.length), q = (i + 0.5) / n; return [(q - 0.56) * W * 0.98, -W * (0.045 + 0.05 * q) - (i % 2) * W * 0.05]; };
  const where = (x, y) => { const a = p.a + p.loop, c = Math.cos(a), s = Math.sin(a); return [p.x + x * c - y * s, p.y + x * s + y * c]; };
  function board(b) { b.st = 'jump'; b.t = 0; b.from = [b.x, b.y, b.k, b.rot % 6.283]; b.i = riders.length; riders.push(b); audio.spring(b.i % 8); life.call(b.id, 0.9, 1.1); world.sing(2); }
  const self = {
    done: false,
    down(f) {
      if (state !== 'fly') { p.vsq = 6; audio.boing(); return true; }
      const o = things.find(q => q.who && Math.hypot(q.x - f.x, q.y - f.y) < 70 * u); if (o) { pop(o); return true; }
      if (Math.abs(p.loop) < 0.2 && !p.vloop) { p.vloop = -8.5; audio.whoosh(); audio.jet(); world.sing(2); world.shake(5); riders.forEach(b => { b.vy = -rand(200, 420) * u; life.call(b.id, 0.35, 1.2); }); }
      return true;
    },
    move() {}, up() {},
    help() { if (state === 'fly') self.down({ x: -999, y: 0 }); },
    // Its own sky; the page is away.
    back(g, drawPage) {
      if (state === 'fold' && t < 0.5) { drawPage(); return; }
      const s = g.createLinearGradient(0, 0, 0, L.floor); s.addColorStop(0, sky[0]); s.addColorStop(1, sky[1]); g.fillStyle = s; g.fillRect(-30, -30, world.w + 60, world.h + 60);
      for (const c of clouds) { g.globalAlpha = 0.35 + c.z * 0.5; g.fillStyle = '#ffffff'; g.beginPath(); for (const [dx, dy, q] of [[-1.1, 0.12, 0.62], [-0.3, -0.22, 0.9], [0.65, -0.05, 0.75], [1.3, 0.2, 0.48]]) { g.moveTo(c.x, c.y); g.arc(c.x + dx * c.r, c.y + dy * c.r, q * c.r, 0, 6.3); } g.fill(); } g.globalAlpha = 1;
    },
    update(dt) {
      t += dt; const f = world.finger();
      p.vsq += (-190 * p.sq - 8 * p.vsq) * dt; p.sq += p.vsq * dt;
      for (const b of start) if (b.st === 'ground') { b.y += (b.hy - b.y) * dt * 3; b.x += (b.hx - b.x) * dt * 3; }
      if (state === 'fold') {
        world.pulse('fold', 0.34, () => { audio.clack(Math.floor(t * 6)); audio.rustle(); });
        if (t > 0.5) start.forEach((b, i) => { if (b.st === 'ground' && t > 0.95 + i * 0.13) board(b); });
        if (t > 1.9) { state = 'fly'; t = 0; audio.jet(); audio.tada(); world.shake(10); }
      }
      if (state === 'fly' || state === 'dive') {
        speed += ((state === 'dive' ? 2 : 1 + (f ? 0.35 : 0)) - speed) * dt * 2;
        const v = 330 * u * speed; for (const c of clouds) { c.x -= v * c.z * dt; if (c.x < -c.r * 2.4) { c.x = world.w + c.r * 2.4; c.y = rand(0, 1) * L.floor; } }
        const to = f && state === 'fly' ? f : { x: world.w * 0.46, y: L.floor * (0.48 + 0.2 * Math.sin(world.time * 0.9)) }, py = p.y;
        p.x += (Math.max(W * 0.46, Math.min(world.w - W * 0.4, to.x)) - p.x) * Math.min(1, dt * 4); p.y += (Math.max(L.top + W * 0.24, Math.min(L.floor - W * 0.16, to.y)) - p.y) * Math.min(1, dt * 5);
        const climb = (p.y - py) / (dt || 0.016) / (900 * u); p.a += (Math.max(-0.55, Math.min(0.55, climb)) - p.a) * dt * 8;
        // Whoever sits there is lifted off by every bump, and lands again.
        const jerk = p.vy; p.vy = (p.y - py) / (dt || 0.016); if (p.vy - jerk > 170 * u) riders.forEach(b => { b.vy = Math.min(b.vy, -(p.vy - jerk) * 0.4); });
        if (p.vloop) { p.loop += p.vloop * dt; if (p.loop < -6.283) { p.loop = 0; p.vloop = 0; p.vsq = 5; audio.boing(); } }
        world.pulse('trail', 0.045, () => sparks.smoke(...where(-W * 0.5, 0), 1, { size: 9 * u, spread: 0.05, ttl: 0.6 }));
      }
      if (state === 'fly') {
        next -= dt;
        if (next < 0 && t < LONG - 2.4) {
          next = rand(0.75, 1.15); seen++; const y = L.top + rand(0.16, 0.86) * (L.floor - L.top) * 0.95, who = seen % 3 === 2 && later.find(b => b.st === 'hide');
          if (who) { who.st = 'balloon'; things.push({ x: world.w + 90 * u, y, who, v: rand(200, 260) * u, c: pick(RING) }); } else things.push({ x: world.w + 80 * u, y, ring: true, v: 330 * u, c: RING[seen % 4], r: 62 * u });
        }
        if (t > LONG) { state = 'dive'; t = 0; nose = 0; audio.plummet(1); riders.forEach(b => life.call(b.id, 0.5, 1.2)); }
      }
      for (const o of things) {
        o.x -= o.v * speed * dt;
        if (o.who) { const b = o.who; b.x = o.x; b.y = o.y + 34 * u + Math.sin(world.time * 3 + b.seed) * 6 * u; b.k += (0.85 - b.k) * 0.2; b.rot = Math.sin(world.time * 2.4 + b.seed) * 0.2; if (Math.hypot(o.x - p.x, o.y - p.y) < W * 0.42) pop(o); }
        else if (Math.abs(o.x - p.x) < 26 * u && Math.abs(o.y - p.y) < o.r * 1.35 && !o.hit) { o.hit = 0.001; audio.chime(); audio.sparkle(); world.sing(4); fx.stars(o.x, o.y, 12, 70 * u); world.shake(6); p.vsq = 6; world.pulse('ringcall', 0.5, () => life.call(pick(riders).id, 0.7, 1.15)); }
        if (o.hit) o.hit += dt * 3;
      }
      things = things.filter(o => { const out = o.x < -110 * u || o.hit > 1 || o.gone; if (out && o.who && o.who.st === 'balloon') { o.who.st = 'hide'; } return !out; });
      if (state === 'dive') { nose = Math.min(1, t / 0.95); p.a = -0.5 * Math.sin(nose * 3.14); if (nose === 1) smash(); }
      riders.forEach((b, i) => {
        if (state === 'burst') { fall(b, dt, 1500 * u); b.k += (b.kk - b.k) * dt * 5; if (b.y > L.floor && b.vy > 0) { b.y = L.floor; b.vy *= -0.6; b.vsq = -8; world.pulse('floor', 0.12, () => { audio.boing(); world.sing(1); }); } const r = b.s * 0.4; if (b.x < r || b.x > world.w - r) { b.x = Math.max(r, Math.min(world.w - r, b.x)); b.vx *= -0.8; } return; }
        b.vy += 1500 * u * dt; b.off += b.vy * dt; if (b.off > 0) { if (b.vy > 200 * u) { b.vsq = -6; audio.footstep(); } b.off = 0; b.vy = 0; }
        const [sx, sy] = seat(i), k = Math.min(1.05, W * 0.3 / b.s), [x, y] = where(sx, sy - b.s * k * 0.36 + b.off);
        if (b.st === 'jump') { b.t += dt; const q = Math.min(1, b.t / 0.42); b.x = b.from[0] + (x - b.from[0]) * q; b.y = b.from[1] + (y - b.from[1]) * q - Math.sin(q * 3.14) * 130 * u; b.k = b.from[2] + (k - b.from[2]) * q; b.rot = b.from[3] + (6.283 - b.from[3]) * q; if (q === 1) { b.st = 'ride'; b.rot = 0; b.vsq = -8; p.vsq = -5; audio.footstep(); } } else { b.x = x; b.y = y; b.k += (k - b.k) * 0.2; b.rot = p.a + p.loop + Math.sin(world.time * 6 + b.seed) * 0.09; }
      });
      if (state === 'burst' && t > 1.9) self.done = true;
    },
    draw(g) {
      for (const o of things) if (o.ring) {
        g.save(); g.translate(o.x, o.y); const s = 1 + (o.hit || 0) * 0.8; g.globalAlpha = 1 - (o.hit || 0); g.scale(0.42 * s, s); g.strokeStyle = '#ffffff'; g.lineWidth = 17 * u; g.beginPath(); g.arc(0, 0, o.r, 0, 6.3); g.stroke(); g.strokeStyle = o.c; g.lineWidth = 11 * u; g.stroke(); g.restore();
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + world.time * 2; star(g, o.x + Math.cos(a) * o.r * 0.42 * s, o.y + Math.sin(a) * o.r * s, 11 * u * (1 - (o.hit || 0)), o.c); }
      } else if (o.who) { const b = o.who, y = b.y - b.s * b.k * 0.5; g.strokeStyle = '#ffffff'; g.lineWidth = 2.5 * u; g.beginPath(); g.moveTo(o.x, y + 10 * u); g.lineTo(o.x + 4 * u, y - 34 * u); g.stroke(); g.fillStyle = o.c; g.strokeStyle = '#6b4a3a'; g.beginPath(); g.ellipse(o.x + 4 * u, y - 66 * u, 27 * u, 34 * u, 0, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(o.x - 6 * u, y - 80 * u, 6 * u, 10 * u, 0.5, 0, 6.3); g.fill(); life.draw(g, b); }
      if (state === 'burst') { for (const b of riders) life.draw(g, b); return; }
      if (state === 'fold') {
        // The sheet gets smaller, bends, and is a plane.
        for (const b of start) if (b.st === 'ground') life.draw(g, b);
        if (t < 0.5 || !page) return;
        const k = Math.min(1, (t - 0.5) / 0.55); if (k < 1) { const e = k * k * (3 - 2 * k), w = world.w + (W * 0.9 - world.w) * e, h = L.floor + (W * 0.3 - L.floor) * e; g.save(); g.translate(world.w / 2, L.floor / 2); g.rotate(-e * 0.5 + Math.sin(k * 20) * 0.03); g.transform(1, 0, -e * 0.7, 1, 0, 0); g.drawImage(page, -w / 2, -h / 2, w, h); g.restore(); return; }
      }
      const z = 1 + nose * nose * 2.1; g.save(); if (nose) { g.translate(p.x, p.y); g.scale(z, z); g.translate(-p.x, -p.y); }
      drawPlane(g, true); for (const b of riders) life.draw(g, b); drawPlane(g, false); g.restore();
    },
    look: () => ({ state, x: p.x, y: p.y, riders: riders.length, rings: things.filter(o => o.ring).map(o => [o.x, o.y]), busy: state === 'fly' }),
    stop() { release(world, life, people); },
  };
  function pop(o) { o.gone = true; const b = o.who; audio.pop(); fx.burst(o.x, b.y - b.s * 0.8, o.c, 60 * u, 12); board(b); world.shake(6); }
  function smash() {
    state = 'burst'; t = 0; audio.crash(); audio.boom(); audio.slap(); audio.tada(); world.shake(26); world.flash(); world.smack(p.x, p.y, world.small * 0.5); world.spray(p.x, p.y, ['#ffffff', ...RING], 60, 2.2, 200); sparks.smoke(p.x, p.y, 10, { size: 32 * u, spread: 0.8 }); world.sing(4);
    riders.forEach((b, i) => { b.kk = i < 4 ? rand(2, 2.6) : rand(1, 1.4); fling(b, rand(-700, 700) * u, -rand(500, 1200) * u, rand(-9, 9)); if (i < 5) world.after(i * 80, () => life.call(b.id, 1, 1.2)); });
  }
  // Paper folded in two: the far wing, then the body and the near wing.
  function drawPlane(g, far) {
    g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.loop); g.scale(1 - p.sq * 0.3, 1 + p.sq * 0.6); g.lineJoin = 'round'; g.strokeStyle = '#6b6f9a'; g.lineWidth = 3 * u;
    const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x * W, y * W)); g.closePath(); g.fill(); g.stroke(); };
    if (far) { poly('#dfe6f7', [[0.56, 0], [-0.5, -0.17], [-0.36, 0]]); } else {
      poly('#c3cdea', [[0.56, 0], [-0.36, 0], [-0.28, 0.19]]); poly('#ffffff', [[0.56, 0], [-0.54, -0.03], [-0.4, 0.09]]);
      g.fillStyle = me.tint; g.beginPath(); [[0.36, 0.002], [-0.46, -0.018], [-0.4, 0.056]].forEach(([x, y]) => g.lineTo(x * W, y * W)); g.closePath(); g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#3a3357'; g.beginPath(); g.arc(0.34 * W, 0.028 * W, 0.013 * W, 0, 6.3); g.fill(); g.lineCap = 'round'; g.strokeStyle = '#3a3357'; g.lineWidth = 0.011 * W; g.beginPath(); g.arc(0.38 * W, 0.034 * W, 0.024 * W, 0.4, 2); g.stroke();
    }
    g.restore();
  }
  return self;
}
function star(g, x, y, r, c) { if (r < 1) return; g.fillStyle = c; g.strokeStyle = '#ffffff'; g.lineWidth = r * 0.3; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.571, q = i % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.stroke(); g.fill(); }
