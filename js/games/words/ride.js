// The ride at the end: up the first hill click by click, over the top, and
// then down, up, around loops, through a pool and a yawning mountain, over a
// gap on two small wings, and into a bouncy castle where every word is thrown
// into the air and named once more.
//
// The track is a line of points six units apart. A unit is a pixel on a phone;
// bigger screens see the same ride, bigger. The ground is y = 0, up is less.

import { rasterize } from '../../engine/storybook.js';
import { hill } from '../../engine/scenery.js';
import { drawFace } from '../../engine/face.js';
import { pick, randFloat as rand, shuffle } from '../../engine/rand.js';
import { BALLOONS, CASTLE, TUNNEL, castleArt, stripArt, tunnelArt } from './art.js';
import { CAR, trainLength } from './layout.js';
import { put } from '../../engine/cutouts.js';

const STEP = 6, SCALE = 0.62;         // the dragon on the ride, in units
const LOW = -14;                      // the height of the rails near the ground
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

export const rideScale = world => world.small / 390 * SCALE;

/* ---------------- the track ---------------- */

export function buildTrack(gentle, tall) {
  const pts = [], marks = [];
  // An upright screen has room for much higher hills and loops.
  const up = tall ? 1.6 : 1, round = tall ? 1.4 : 1;
  let x = 0, y = LOW, a = 0;
  const step = flag => { x += Math.cos(a) * STEP; y += Math.sin(a) * STEP; pts.push({ x, y, a, flag }); };
  const straight = (len, flag = '') => { for (let i = 0; i < len / STEP; i++) step(flag); };
  const turn = (len, to, flag = '') => { const a0 = a, n = Math.round(len / STEP); for (let i = 1; i <= n; i++) { a = mix(a0, to, ease(i / n)); step(flag); } };
  const rise = (len, a0, to) => { let sum = 0; const n = Math.round(len / STEP); for (let i = 1; i <= n; i++) sum += Math.sin(mix(a0, to, ease(i / n))) * STEP; return sum; };
  // Up or down at `angle` until level again at height `to`.
  const slope = (angle, to, bend1, bend2, flag) => {
    turn(bend1, angle, flag);
    const left = to - y - rise(bend2, angle, 0);
    if (left * Math.sign(angle) > 0) straight(left / Math.sin(angle), flag);
    turn(bend2, 0, flag);
  };
  const mark = (kind, extra = {}) => marks.push({ kind, s: pts.length * STEP, x, y, ...extra });
  const loop = len => {
    const n = Math.round(len / STEP), bend = i => 0.5 + Math.sin(i / n * Math.PI) ** 2;
    let sum = 0;
    for (let i = 1; i <= n; i++) sum += bend(i);
    mark('loop');
    for (let i = 1; i <= n; i++) { a -= Math.PI * 2 * bend(i) / sum; step('loop'); }
    a = 0;
  };
  const air = (len, from, to) => { const n = Math.round(len / STEP); mark('air'); for (let i = 1; i <= n; i++) { a = mix(from, to, i / n); step('air'); } };

  const parts = {
    hill() { slope(-0.8, -230 * up, 150, 130); mark('balloons'); slope(0.85, LOW, 130, 170); },
    bumps() { slope(-0.6, -120 * up, 90, 80); slope(0.6, -60, 80, 80); slope(-0.7, -180 * up, 80, 80); mark('balloons'); slope(0.8, LOW, 90, 130); },
    loop() { straight(70); gentle ? parts.hill() : loop(960 * round); straight(70); },
    twice() { straight(60); if (gentle) { parts.hill(); parts.bumps(); } else { loop(900 * round); straight(120); loop(760 * round); } straight(60); },
    splash() { slope(-0.6, -110 * up, 90, 80); slope(0.7, LOW, 90, 110); mark('water', { wide: 430 }); straight(430, 'water'); },
    tunnel() { straight(150); mark('tunnel', { x: x + TUNNEL.wide * 0.41, wide: TUNNEL.wide * 0.82 }); straight(TUNNEL.wide * 0.82 + 60); },
    jump() { turn(150, -0.62); straight(90); air(540, -0.62, 0.66); straight(20); turn(120, 0); slope(0.4, LOW, 60, 60); },
  };
  straight(300 + 60);
  turn(180, -0.82); straight(tall ? 760 : 540, 'chain'); turn(170, 0, 'chain'); straight(60, 'top');
  mark('top');
  slope(1.12, LOW, 170, 230);
  for (const name of [pick(['hill', 'bumps']), ...shuffle(['loop', 'splash', pick(['tunnel', 'jump'])]), pick(['bumps', 'hill']), pick(['twice', 'tunnel', 'jump'])]) parts[name]();
  // Off the end of the rails and down into the castle.
  straight(40); turn(150, -0.7); straight(110);
  const s0 = pts.length * STEP;
  let len = 480;
  for (; len < 900; len += STEP) { let yy = y; const n = Math.round(len / STEP); for (let i = 1; i <= n; i++) yy += Math.sin(mix(-0.7, 0.92, i / n)) * STEP; if (yy > -70) break; }
  air(len, -0.7, 0.92);
  mark('castle');
  const lands = pts.length * STEP;
  air(1500, -0.95, 0.5);
  return { pts, marks, end: s0, lands, length: pts.length * STEP };
}

/* ---------------- what is painted for it ---------------- */

export async function paintRide(world, place) {
  const unit = world.small / 390, px = unit * world.dpr, wide = 860;
  const tunnel = tunnelArt(place.dark), castle = castleArt();
  const [strip, hills, tunnelBack, tunnelFront, castleBack, castleFront] = await Promise.all([
    rasterize(stripArt(place, wide, 1), px * 0.8),
    rasterize({ vb: [0, 0, wide, 240], body: hill(wide, 60, 38, 1.2, place.far, 260) + hill(wide, 120, 26, 4.2, place.near, 260) }, px * 0.6),
    rasterize(tunnel.back, px * 0.82), rasterize(tunnel.front, px * 0.82), rasterize(castle.back, px), rasterize(castle.front, px),
  ]);
  return { strip, hills, wide, tunnelBack, tunnelFront, castleBack, castleFront };
}

/* ---------------- the ride ---------------- */

export function createRide(world, { place, art, balloons, clouds, dragon, start, done }) {
  const { w, h, audio, fx, sparks, small, quiet } = world, unit = small / 390;
  const track = buildTrack(quiet, h > w * 1.2), { pts, marks } = track;
  const train = trainLength(dragon.cars.length) * SCALE;
  const at = s => {
    const q = clamp(s / STEP, 0, pts.length - 1.001), i = Math.floor(q), k = q - i, a = pts[i], b = pts[i + 1];
    return { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), rot: a.a + (Math.abs(b.a - a.a) < 1 ? (b.a - a.a) * k : 0), flag: a.flag };
  };
  let s = 0, v = 0, t = 0, turbo = 0, clicks = 0, state = 'go', party = 0, over = false, zoom = 1, tilt = 0, lift = 0, wet = 0, dent = 0, vdent = 0, whee = 0, lines = [];
  const top = Math.min(...pts.slice(0, 320).map(p => p.y)), fast = quiet ? 640 : h > w * 1.2 ? 920 : 830, pull = (fast ** 2 - 110 ** 2) / 2 / (LOW - top);
  const castle = marks.find(m => m.kind === 'castle'), view = { x: 0, y: 0, z: unit };
  const soft = castle.y + 8, size = Math.min(w / unit * 0.95 / CASTLE.wide, h / unit * 0.76 / 380);
  // Balloons over the hilltops, and some along the way.
  const bunches = marks.filter(m => m.kind === 'balloons').map(m => ({ x: m.x, y: m.y - 118, n: 7 }));
  for (const m of marks) if (m.kind === 'loop') bunches.push({ x: m.x + 60, y: LOW - (h > w * 1.2 ? 235 : 175), n: 5 });
  const floating = bunches.flatMap(b => Array.from({ length: b.n }, (_, i) => ({ x: b.x + rand(-80, 80), y: b.y + rand(-46, 46), color: Math.floor(rand(0, BALLOONS.length)), t: i, gone: false })));
  const riders = [];

  // The first frame shows the station exactly as it was: same size, same place.
  s = train + 40;
  const from = { x: at(s).x - (start.x - w / 2) / start.k * SCALE, y: LOW - (start.y - h / 2) / start.k * SCALE, z: start.k / SCALE };
  Object.assign(view, from);

  const screen = (x, y) => [w / 2 + (x - view.x) * view.z, h / 2 + (y - view.y) * view.z];
  const inside = m => { const p = at(s - train * 0.3); return p.x > m.x - m.wide / 2 && p.x < m.x + m.wide / 2; };

  function land() {
    state = 'party'; party = 0;
    audio.boom(); audio.trampoline(4); audio.boing();
    world.shake(26); vdent = 340;
    dragon.roar(false);
    dragon.cars.forEach((c, i) => {
      if (!c.rider) return;
      const p = at(s - (CAR * i + CAR + 10) * SCALE);
      riders.push({ i, pic: c.rider, x: clamp(p.x, castle.x - 130 * size, castle.x + 130 * size), y: Math.min(p.y - 50, soft - 60), vx: rand(-110, 110), vy: -rand(560, 760), rot: rand(-0.6, 0.6), vr: rand(-6, 6), big: 1, t: 0, grow: 0 });
    });
    dragon.empty();
    fx.stars(w / 2, h * 0.6, 22, small * 0.4);
  }

  const self = {
    get over() { return over; },
    get state() { return state; },
    get s() { return s; },
    look: () => ({ state, s: Math.round(s), of: Math.round(track.lands), v: Math.round(v), riders: riders.map(r => { const [x, y] = screen(r.x, r.y); return { id: r.pic.card.id, x, y }; }) }),
    tap(x, y) {
      if (state === 'party') {
        let best = null, least = 105 * view.z;
        for (const r of riders) { const [rx, ry] = screen(r.x, r.y); const d = Math.hypot(rx - x, ry - y); if (d < least) { least = d; best = r; } }
        if (best) { best.vy = -820; best.vr = rand(-11, 11); best.grow = 0.7; world.say(best.pic.card); fx.stars(x, y, 9, 50); audio.spring(3); vdent += 60; return; }
        vdent += 240; audio.trampoline(2); riders.forEach(r => { if (soft - r.y < 60) r.vy = -640; });
        fx.stars(x, y, 6, 40);
        return;
      }
      const b = floating.find(o => { if (o.gone) return false; const [bx, by] = screen(o.x, o.y); return Math.hypot(bx - x, by - y) < 60 * view.z; });
      if (b) burst(b);
      // Whoever is touched says who it is.
      const c = dragon.cars.find(o => { if (!o.rider) return false; const [cx, cy] = screen(o.x, o.y); return Math.hypot(cx - x, cy - y) < 44 * view.z; });
      if (c) world.say(c.rider.card);
      // Faster! And everybody flies out of their seats.
      turbo = 0.9;
      dragon.cheer(0.9); dragon.puff();
      audio.turbo(); if (world.time - whee > 0.8) { whee = world.time; audio.giggle(); }
      sparks.burst(x, y, pick(['star', 'heart', 'rings', 'ball']), small * 0.16);
    },
    update(dt) {
      t += dt;
      const here = at(s), flag = here.flag;
      turbo = Math.max(0, turbo - dt);
      if (state === 'go' || state === 'party') {
        let want = flag === 'chain' || s < 520 ? Math.min(h > w * 1.2 ? 370 : 300, 40 + t * 260) : flag === 'top' ? 120 : Math.sqrt(Math.max(110 ** 2, 110 ** 2 + 2 * pull * (here.y - top)));
        if (flag === 'air') want = Math.max(want, 520) * 0.92;
        v += (want * (1 + turbo * 0.32) - v) * Math.min(1, dt * (flag === 'chain' ? 5 : 7));
        const old = s;
        s += v * dt;
        for (const m of marks) if (old < m.s && s >= m.s) passed(m);
        if (state === 'go' && s >= track.lands) land();
        if (flag === 'chain' && s / 34 > clicks) { clicks = Math.floor(s / 34) + 1; audio.clack(clicks % 60 - 10); }
        const i = clamp(Math.floor((s - train * 0.45) / STEP), 1, pts.length - 2), turnBy = pts[i + 1].a - pts[i - 1].a;
        lift = pts[i].flag === 'air' ? 0.9 : clamp((Math.abs(turnBy) < 1 ? turnBy : 0) / (2 * STEP) * v * v / 1500, -0.35, 1);
      }
      if (flag === 'water') { wet = 1; const [x, y] = screen(at(s).x, LOW); if (Math.random() < 0.7) fx.splash(x, y, 5, 1.3 * unit); if (Math.random() < 0.12) audio.splash(); }
      for (const m of marks) if (m.kind === 'tunnel') m.full = inside(m);
      for (const b of floating) if (!b.gone) { const p = at(s); if (Math.hypot(p.x + 40 - b.x, p.y - 100 - b.y) < 95) burst(b); }
      dragon.update(dt, { target: null, lift, wings: flag === 'air' ? 1 : 0 });
      vdent += (-dent * 190 - vdent * 6) * dt; dent += vdent * dt;
      if (state === 'party') partyTime(dt);
      follow(dt, here);
      const rush = state === 'go' ? clamp((v - 480) / 350, 0, 1) : 0;
      if (rush > 0 && !quiet && Math.random() < rush) lines.push({ x: w * rand(0.7, 1.2), y: rand(0, h), len: w * rand(0.15, 0.4), t: 0 });
      for (const l of lines) { l.t += dt; l.x -= w * 3.4 * dt; }
      lines = lines.filter(l => l.x + l.len > 0 && l.t < 1);
    },
    draw(g) {
      const { x, y, z } = view, ground = h / 2 - y * z;
      const sky = g.createLinearGradient(0, ground - 1150 * z, 0, ground);
      place.sky.forEach((c, i) => sky.addColorStop(i / 2, c));
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      if (place.dark) { g.fillStyle = '#fff6c8'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(((i * 97.3 - x * 0.02) % w + w) % w, (i * 61.7) % (h * 0.8), 1 + i % 3 * 0.8, 0, 7); g.fill(); } }
      g.save();
      if (tilt) { g.translate(w / 2, h / 2); g.rotate(tilt); g.scale(1.06, 1.06); g.translate(-w / 2, -h / 2); }
      for (let i = 0; i < 7; i++) { const c = clouds[i % 2], q = (0.5 + (i % 3) * 0.22) * unit, span = w + 320 * unit, cx = (((i * 233 * unit - x * (0.12 + i % 3 * 0.08) * z) % span) + span) % span - 160 * unit, cy = ground - (330 + (i * 137) % 560) * z * 0.9; if (c && cy > -90 * unit && cy < h + 60) { g.save(); g.translate(cx, cy); g.scale(q, q); g.globalAlpha = 0.95; g.drawImage(c.canvas, ...c.vb); g.restore(); } }
      band(g, art.hills, 0.22, 1.05, ground + 70 * z);
      band(g, art.strip, 0.5, 0.92, ground + 10 * z);
      g.fillStyle = place.deep; g.fillRect(-w * 0.1, ground - 2, w * 1.2, h * 1.2 - ground + 60);
      g.fillStyle = place.near; g.globalAlpha = 0.5;
      for (let i = 0; i < 12; i++) { const gx = (((i * 90 - x) * z % (1080 * z)) + 1080 * z) % (1080 * z) - 60; g.beginPath(); g.ellipse(gx, ground + (24 + (i * 37) % 90) * z, 34 * z, 6 * z, 0, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      g.translate(w / 2, h / 2); g.scale(z, z); g.translate(-x, -y);
      const x0 = x - w / z * 0.62, x1 = x + w / z * 0.62, seen = m => m.x + (m.wide || 500) > x0 && m.x - (m.wide || 500) < x1;
      const piece = (sprite, px, py, k = 1, ky = k) => { if (!sprite) return; g.save(); g.translate(px, py); g.scale(k, ky); g.drawImage(sprite.canvas, ...sprite.vb); g.restore(); };
      for (const m of marks) if (m.kind === 'tunnel' && seen(m)) piece(art.tunnelBack, m.x, 4, 0.82);
      if (seen(castle)) piece(art.castleBack, castle.x, soft + 6, size, size * (1 - dent * 0.0016));
      drawTrack(g, x0, x1);
      for (const b of floating) if (!b.gone && b.x > x0 - 60 && b.x < x1 + 60) { const c = balloons[b.color]; g.save(); g.translate(b.x, b.y + Math.sin(t * 2 + b.t) * 6); g.rotate(Math.sin(t * 1.4 + b.t) * 0.1); if (c) g.drawImage(c.canvas, c.vb[0] * 0.8, c.vb[1] * 0.8, c.vb[2] * 0.8, c.vb[3] * 0.8); g.restore(); }
      if (turbo > 0 || lift > 0.6) streamers(g);
      dragon.draw(g, SCALE, d => at(s - d * SCALE));
      for (const m of marks) {
        if (!seen(m)) continue;
        if (m.kind === 'tunnel') { piece(art.tunnelFront, m.x, 4, 0.82, 0.82 * (m.full ? 1 + Math.sin(t * 20) * 0.012 : 1)); drawFace(g, m.x, 4 - 262 * 0.82, 82, { mood: m.full ? 'laugh' : s > m.s + m.wide ? 'dizzy' : 'oh', look: [clamp((at(s).x - m.x) / 200, -1, 1), 0.4] }); }
        if (m.kind === 'water') pool(g, m);
      }
      if (seen(castle)) {
        for (const r of riders) put(g, r.pic.big || r.pic.little, r.pic.box, r.x, r.y, 118 * size * r.big, { rot: r.rot, sx: 1 + r.flat * 0.2, sy: 1 - r.flat * 0.24 });
        piece(art.castleFront, castle.x, soft + 6 + dent * 0.16, size, size * (1 - dent * 0.003));
      }
      g.restore();
      if (lines.length) { g.strokeStyle = 'rgba(255, 255, 255, 0.7)'; g.lineWidth = 3.5 * unit; g.lineCap = 'round'; g.beginPath(); for (const l of lines) { g.moveTo(l.x, l.y); g.lineTo(l.x + l.len, l.y); } g.stroke(); }
    },
  };

  function burst(b) { b.gone = true; const [x, y] = screen(b.x, b.y); audio.pop(); fx.burst(x, y, BALLOONS[b.color], 24 * unit, 8); }

  function passed(m) {
    if (m.kind === 'top') { dragon.roar(); world.after(150, () => { audio.plummet(1.1); audio.giggle(); dragon.cheer(1.2); }); }
    else if (m.kind === 'loop') { audio.whoosh(); audio.shimmer(620); if (world.time - whee > 1) { whee = world.time; audio.giggle(); } }
    else if (m.kind === 'air') { audio.whoosh(); audio.spring(5); dragon.cheer(1); }
    else if (m.kind === 'water') { audio.splash(); audio.splat(); world.shake(8); const [x, y] = screen(at(s).x + 60, LOW); fx.splash(x, y, 34, 1.9 * unit); }
    else if (m.kind === 'tunnel') { audio.roar(0.8); audio.whoosh(); }
    else if (m.kind === 'balloons') { audio.trampoline(3); dragon.cheer(0.8); }
  }

  function follow(dt, here) {
    const k = Math.min(1, dt * 5.5), in0 = ease(clamp(t / 1.4, 0, 1));
    let goal;
    if (state === 'party') goal = { x: castle.x, y: soft - h / unit * 0.5 + 118 * size + 34, z: unit };
    else {
      const p = at(s - train * 0.34), rush = clamp((v - 300) / 500, 0, 1);
      zoom = 1 - rush * 0.13;
      goal = { x: p.x + Math.cos(here.rot) * 40 + 24, y: Math.min(mix(p.y, here.y, 0.5) - 40, 60 - h / unit / zoom * 0.5 + 40), z: unit * zoom };
    }
    view.x += (goal.x - view.x) * (in0 < 1 ? in0 * 0.2 + k * in0 : Math.min(1, k * 1.7)); view.y += (goal.y - view.y) * k * in0; view.z += (goal.z - view.z) * Math.min(1, dt * 3) * in0;
    const lean = quiet || state === 'party' || here.flag === 'loop' ? 0 : clamp(here.rot, -1, 1) * -0.09;
    tilt += (lean - tilt) * Math.min(1, dt * 4);
    if (Math.abs(tilt) < 0.0005) tilt = 0;
  }

  function partyTime(dt) {
    const was = party, count = riders.length;
    party += dt;
    for (const r of riders) {
      r.t += dt;
      r.vy += 1500 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt;
      r.flat = Math.max(0, (r.flat || 0) - dt * 5);
      const wall = 138 * size;
      if (r.x < castle.x - wall) { r.x = castle.x - wall; r.vx = Math.abs(r.vx); }
      if (r.x > castle.x + wall) { r.x = castle.x + wall; r.vx = -Math.abs(r.vx); }
      const low = soft - 46 * size * r.big;
      if (r.y > low && r.vy > 0) { r.y = low; r.vy = -rand(430, 640); r.vx = rand(-120, 120); r.vr = -r.rot * 1.6 + (Math.random() < 0.3 ? pick([-9, 9]) : 0); r.flat = 1; vdent += 90; if (Math.random() < 0.7) audio.trampoline(r.i % 7); }
      r.grow = Math.max(0, r.grow - dt * 0.8);
      r.big += (1 + Math.min(1, r.grow * 2.4) * 0.85 - r.big) * Math.min(1, dt * 9);
      // Everybody gets a turn: up, bigger, and its name.
      const turn = 1 + r.i * 1.15;
      if (was < turn && party >= turn) { r.vy = -900; r.vx = (castle.x - r.x) * 1.1; r.vr = pick([-1, 1]) * 9; r.grow = 1; world.say(r.pic.card); audio.spring(r.i + 1); const [x, y] = screen(castle.x, soft - 260 * size); sparks.burst(x, y, pick(['star', 'heart', 'rings']), small * 0.3); }
    }
    riders.sort((a, b) => a.big - b.big);
    if (was < 0.3 && party >= 0.3) done('landed');
    if (party > 1 + count * 1.15 + 1.2 && !over) { over = true; done('over'); }
  }

  /* ---- drawing ---- */

  function band(g, sprite, speed, k, foot) {
    if (!sprite) return;
    const wide = sprite.vb[2] * k * unit, tall = sprite.vb[3] * k * unit, off = ((-view.x * speed * unit) % wide + wide) % wide;
    if (foot - tall > h * 1.1) return;
    for (let px = off - wide; px < w * 1.06; px += wide) if (px + wide > -w * 0.06) g.drawImage(sprite.canvas, px, foot - tall, wide + 1, tall);
  }

  function drawTrack(g, x0, x1) {
    const near = [];
    for (let i = 0; i < pts.length; i++) if (pts[i].x > x0 - 30 && pts[i].x < x1 + 30) near.push(i);
    if (!near.length) return;
    g.lineCap = g.lineJoin = 'round';
    // Posts down to the grass, and a brace between each two.
    g.strokeStyle = place.dark ? '#8f8fd8' : '#fff7ea'; g.lineWidth = 7;
    g.beginPath();
    let last = null;
    for (const i of near) { const p = pts[i]; if (i % 14 || p.flag === 'air' || p.flag === 'loop' || p.y > -34) { if (i % 14 === 0) last = null; continue; } g.moveTo(p.x, p.y + 8); g.lineTo(p.x, 6); if (last && p.x - last.x < 95) { for (let yy = 0; yy > Math.max(p.y, last.y) + 60; yy -= 110) { g.moveTo(last.x, yy); g.lineTo(p.x, yy - 80); } } last = p; }
    g.stroke();
    g.strokeStyle = 'rgba(107, 74, 58, 0.35)'; g.lineWidth = 1.6; g.stroke();
    const run = (color, width, dash) => {
      g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash || []); g.beginPath();
      let on = false, before = -9;
      for (const i of near) { const p = pts[i]; if (p.flag === 'air') { on = false; continue; } const px = p.x - Math.sin(p.a) * 5, py = p.y + Math.cos(p.a) * 5; if (on && i === before + 1) g.lineTo(px, py); else g.moveTo(px, py); on = true; before = i; }
      g.stroke(); g.setLineDash([]);
    };
    run('rgba(75, 52, 62, 0.75)', 14); run('#ff6b8a', 9.5); run('#ffd45e', 9.5, [14, 20]); run('rgba(255, 255, 255, 0.55)', 2.4);
  }

  // Ribbons behind the train when it flies.
  function streamers(g) {
    g.lineCap = 'round'; g.globalAlpha = 0.75;
    ['#ff5f5f', '#ffd93c', '#5fd068', '#4fa8f5', '#a875ec'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 8; g.beginPath(); for (let d = 0; d < 260; d += 20) { const p = at(s - train * 0.92 - d), o = -14 - i * 9 + Math.sin(d * 0.04 + t * 14 + i) * 5; g[d ? 'lineTo' : 'moveTo'](p.x - Math.sin(p.rot) * -o, p.y + Math.cos(p.rot) * o); } g.stroke(); });
    g.globalAlpha = 1;
  }

  function pool(g, m) {
    const a = m.x - 10, b = m.x + m.wide + 10;
    g.beginPath(); g.moveTo(a, 40);
    for (let x = a; x <= b; x += 12) g.lineTo(x, -20 + Math.sin(x * 0.05 + t * 6) * 4);
    g.lineTo(b, 40); g.closePath();
    g.fillStyle = 'rgba(70, 175, 240, 0.8)'; g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); for (let x = a; x <= b; x += 12) g[x === a ? 'moveTo' : 'lineTo'](x, -20 + Math.sin(x * 0.05 + t * 6) * 4); g.stroke();
    g.fillStyle = '#ffd45e'; g.strokeStyle = 'rgba(107, 74, 58, 0.7)'; g.lineWidth = 3;
    for (const x of [a, b]) { g.beginPath(); g.roundRect(x - 12, -34, 24, 80, 10); g.fill(); g.stroke(); }
    // The water stands up on both sides of the train.
    if (at(s).x > a && at(s - train).x < b) {
      g.fillStyle = 'rgba(200, 238, 255, 0.72)';
      const x0 = clamp(at(s).x + 50, a, b), x1 = clamp(at(s - train).x, a, b);
      g.beginPath(); g.moveTo(x0, 0);
      for (let i = 0; i <= 16; i++) { const k = i / 16, x = mix(x0, x1, k); g.lineTo(x + Math.sin(i * 2.4 + t * 22) * 7, -20 - Math.sin(Math.min(1, k * 2.4 + 0.1) * Math.PI * 0.6) * (1 - k) * 96 - (i % 2 ? 16 : 0)); }
      g.lineTo(x1, 0); g.closePath(); g.fill();
    }
  }
  return self;
}
