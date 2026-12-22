// The big paint battle. The three who were painted today pop up behind the
// planks, from the sides and even from the ceiling and throw paint; every touch
// throws some back. Then a bomb full of rainbow comes down on a parachute.

import { drawFace } from '../../engine/face.js';
import { pick, randFloat as rand } from '../../engine/rand.js';
import { RAINBOW } from '../../engine/sparks.js';
import { f1, ink, painted, rng } from '../../engine/storybook.js';
import { BRIGHT } from './cast.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// The planks they hide behind, `w` wide with their top at y = 0.
export function planksArt(room, L) {
  const w = L.w, high = L.h * (L.tall ? 0.15 : 0.2) + 40, r = rng(6), n = Math.max(6, Math.round(w / (56 * L.u))), each = w / n;
  let out = '';
  for (let i = 0; i < n; i++) { const up = (r() * 14 - 4) * L.u; out += `<path d="M${f1(i * each + 1.5)},${high} V${f1(-up + 9 * L.u)} L${f1((i + 0.5) * each)},${f1(-up - 6 * L.u)} L${f1((i + 1) * each - 1.5)},${f1(-up + 9 * L.u)} V${high} Z" fill="${i % 2 ? room.wood : room.woodShade}" ${ink(2.6 * L.u, 0.5)}/><circle cx="${f1((i + 0.5) * each)}" cy="${f1(24 * L.u)}" r="${f1(2.6 * L.u)}" fill="#8d86b4"/>`; }
  out += `<rect x="-5" y="${f1(36 * L.u)}" width="${f1(w + 10)}" height="${f1(15 * L.u)}" fill="${room.wood}" ${ink(2.4 * L.u, 0.5)}/>`;
  return { vb: [0, -24 * L.u, w, high + 24 * L.u], body: painted(out, { wobble: false }) };
}

export function createBattle(world, crew, art, { call, explode }) {
  const { L, audio, paints: paint, fx } = world, { w, h, small } = L, line = h - h * (L.tall ? 0.15 : 0.2), s = small * (L.tall ? 0.8 : 0.7);
  // Where somebody can look out: their feet, which way is up, and how far.
  const spots = [
    ...(L.tall ? [0.26, 0.74] : [0.2, 0.5, 0.8]).map(x => ({ x: w * x, y: line, rot: 0 })),
    { x: 0, y: h * (L.tall ? 0.36 : 0.5), rot: Math.PI / 2 }, { x: w, y: h * (L.tall ? 0.54 : 0.46), rot: -Math.PI / 2 }, { x: w * (L.tall ? 0.5 : 0.62), y: 0, rot: Math.PI },
  ];
  // Everybody, and some of them twice.
  const team = [...crew, ...crew.slice(0, L.tall ? 1 : 2).map(c => ({ ...c, id: pick(BRIGHT) }))].map((c, i) => ({ ...c, spot: null, t: -0.4 - i * 0.4, up: 0, hit: 0, thrown: false, jelly: 0, mine: i }));
  let t = 0, shots = [], balls = [], hits = 0, thrown = 0, tint = 0, bomb = null, over = false, smear = 0;
  const next = () => BRIGHT[tint++ % BRIGHT.length];

  function shoot(x, y) {
    if (shots.length > 16) return;
    shots.push({ x0: w / 2 + (x - w / 2) * 0.25, y0: h + 20, x, y, t: 0, id: next() });
    thrown++;
    audio.puff(Math.floor(rand(0, 12)));
  }
  const middle = o => { const { spot, up } = o, d = (up - 0.5) * s * 0.84; return [spot.x + Math.sin(spot.rot) * d, spot.y - Math.cos(spot.rot) * d]; };
  function land(b) {
    audio.splat(); world.shake(4);
    if (bomb && !bomb.lit && Math.hypot(bomb.x - b.x, bomb.y - b.y) < bomb.r * 1.5) { light(); return; }
    const o = team.find(q => q.spot && q.up > 0.3 && Math.hypot(middle(q)[0] - b.x, middle(q)[1] - b.y) < s * 0.5);
    if (o) {
      o.id = b.id === o.id ? next() : b.id; o.jelly = 1; hits++;
      if (!o.hit) { o.hit = 0.001; call(o.cast.card); }
      fx.stars(b.x, b.y, 9, 60); audio.giggle();
      return;
    }
    paint.splat(b.x, b.y, small * rand(0.13, 0.2), b.id, { face: Math.random() < 0.3 });
  }
  function light() { bomb.lit = 0.001; audio.sizzle(); audio.strain(6); }

  const self = {
    get hits() { return hits; },
    get bomb() { return bomb && { x: bomb.x, y: bomb.y, r: bomb.r, lit: !!bomb.lit }; },
    targets: () => (bomb ? [{ x: bomb.x, y: bomb.y }] : team.filter(o => o.spot && o.up > 0.8 && !o.hit).map(o => ({ x: middle(o)[0], y: middle(o)[1] }))),
    down(x, y, f) { f.wait = 0.2; shoot(x, y); },
    hold(f, dt) { f.wait -= dt; if (f.wait <= 0) { f.wait = 0.14; shoot(f.x + rand(-9, 9), f.y + rand(-9, 9)); } },
    update(dt) {
      t += dt; smear += dt;
      for (const b of shots) { b.t += dt / 0.22; if (b.t >= 1) land(b); }
      shots = shots.filter(b => b.t < 1);
      for (const o of team) {
        o.t += dt; o.jelly *= Math.exp(-4 * dt);
        if (!o.spot) {
          if (o.t < 0 || (bomb && o.t < 0.5) || over) continue;
          const free = spots.filter(p => !team.some(q => q.spot === p));
          o.spot = pick(free); o.t = 0; o.up = 0; o.hit = 0; o.thrown = false;
          audio.pop();
          continue;
        }
        if (o.hit) o.hit += dt;
        const stay = o.hit ? 9 : 1.75, down = o.hit > 0.75 || o.t > stay;
        o.up = clamp(o.up + (down ? -dt * 4.2 : dt * 5), 0, 1);
        if (!o.thrown && !o.hit && o.t > 0.75) {
          o.thrown = true; o.jelly = 0.8;
          const [x, y] = middle(o);
          balls.push({ x0: x, y0: y, x: rand(0.12, 0.88) * w, y: rand(0.16, 0.7) * h, t: 0, id: o.id });
          audio.whoosh();
        }
        if (down && o.up <= 0) { o.spot = null; o.t = -rand(0, 0.3); }
      }
      // What they throw grows until it smacks onto the glass.
      for (const b of balls) { b.t += dt / 0.55; if (b.t >= 1) { paint.fling(b.x, b.y, small * rand(0.17, 0.25), b.id, true); audio.splat(); world.shake(6); } }
      balls = balls.filter(b => b.t < 1);
      if (!bomb && t > 8 && (thrown > 50 || hits > 9 || t > 16)) { bomb = { x: w / 2, y: -small * 0.4, goal: h * (L.tall ? 0.42 : 0.44), r: small * 0.21, t: 0, lit: 0 }; audio.whistle(); }
      if (bomb) {
        bomb.t += dt;
        bomb.y += (bomb.goal - bomb.y) * Math.min(1, dt * 1.5);
        bomb.x = w / 2 + Math.sin(bomb.t * 1.6) * w * 0.09;
        if (!bomb.lit && bomb.t > 7) light();
        if (bomb.lit) { bomb.lit += dt; world.pulse('fuse', 0.14, () => { audio.strain(8 + Math.floor(bomb.lit * 9)); }); world.shake(bomb.lit * 9); if (bomb.lit > 0.95 && !over) { over = true; explode(bomb.x, bomb.y); } }
      }
    },
    draw(g) {
      const team2 = team.filter(o => o.spot && o.up > 0);
      const show = o => {
        const { spot, up, cast } = o, { box } = cast, pic = cast.little(o.id), q = Math.sin(world.time * 26) * o.jelly * 0.12, wag = Math.sin(world.time * 7 + o.mine) * 0.07;
        g.save(); g.translate(spot.x, spot.y); g.rotate(spot.rot); g.translate(0, (1 - up) * s * 0.95 + s * 0.14); g.rotate(o.hit ? Math.min(1, o.hit * 1.7) * 6.283 : wag);
        g.scale((spot.x > w * 0.5 ? 1 : -1) * (1 + q), 1 - q);
        g.drawImage(pic, -(box.l + box.r) / 2 * s, -box.b * s, s, s);
        g.restore();
      };
      team2.filter(o => o.spot.rot === 0).forEach(show);
      world.paint(g, art.planks, 0, line);
      team2.filter(o => o.spot.rot !== 0).forEach(show);
      for (const b of shots) { const k = b.t, x = b.x0 + (b.x - b.x0) * k, y = b.y0 + (b.y - b.y0) * k - Math.sin(k * Math.PI) * h * 0.05, r = small * (0.085 - 0.04 * k); ball(g, x, y, r, b.id); }
      for (const b of balls) { const k = b.t ** 1.6; ball(g, b.x0 + (b.x - b.x0) * b.t, b.y0 + (b.y - b.y0) * b.t - Math.sin(b.t * Math.PI) * h * 0.12, small * (0.03 + 0.15 * k), b.id); }
      if (bomb) drawBomb(g);
    },
  };
  function ball(g, x, y, r, id) { paint.stampOn(g, id, 1, x, y, r * 1.5, smear * 9); }
  function drawBomb(g) {
    const { x, y, r, lit } = bomb, k = 1 + (lit ? lit * 0.45 + Math.sin(lit * 60) * 0.05 : Math.sin(world.time * 5) * 0.02), u = L.u;
    g.save(); g.translate(x, y); g.rotate(Math.sin(bomb.t * 1.6 + 0.8) * 0.12);
    g.strokeStyle = '#6b4a3a'; g.lineWidth = 2.4 * u; g.lineJoin = 'round';
    // The parachute.
    if (!lit) {
      g.beginPath(); for (const d of [-1.15, -0.4, 0.4, 1.15]) { g.moveTo(0, -r * 0.8); g.lineTo(d * r, -r * 2.2); } g.stroke();
      for (let i = 0; i < 6; i++) { g.fillStyle = RAINBOW[i]; g.beginPath(); g.moveTo(0, -r * 3.4); const a = (i / 6 * 2.4 - 1.2) * r, b = ((i + 1) / 6 * 2.4 - 1.2) * r; g.quadraticCurveTo(a * 0.95, -r * 3.2, a, -r * 2.2); g.quadraticCurveTo((a + b) / 2, -r * 2.42, b, -r * 2.2); g.quadraticCurveTo(b * 0.95, -r * 3.2, 0, -r * 3.4); g.fill(); g.stroke(); }
    }
    g.scale(k, k);
    g.lineWidth = r * 0.12; g.lineCap = 'round'; g.beginPath(); g.moveTo(r * 0.5, -r * 0.8); g.quadraticCurveTo(r * 0.7, -r * 1.35, r * 1.05, -r * 1.2); g.stroke();
    // Rainbow stripes all around it.
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip();
    for (let i = 0; i < 6; i++) { g.fillStyle = RAINBOW[i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 1.1, i / 6 * 6.283 + world.time, (i + 1) / 6 * 6.283 + world.time + 0.02); g.fill(); }
    g.restore();
    g.lineWidth = 3.4 * u; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255, 255, 255, 0.92)'; g.beginPath(); g.arc(0, 0, r * 0.68, 0, 7); g.fill();
    drawFace(g, 0, r * 0.02, r * 0.5, { mood: lit ? 'oh' : 'laugh' });
    const flick = 0.8 + Math.random() * 0.5;
    for (const [c, q] of [['#ff8a2a', 0.34], ['#ffe07a', 0.2]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + world.time * 6, d = r * q * flick * (i % 2 ? 0.45 : 1); g.lineTo(r * 1.08 + Math.cos(a) * d, -r * 1.2 + Math.sin(a) * d); } g.fill(); }
    g.restore();
  }
  return self;
}
