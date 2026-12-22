// The ride: the toy a child has just built drives, sails, swims or flies off
// with that child at the wheel. A tap jumps (or steers, in the air and under
// water) and a held finger is a turbo. On the way there are friends to pick
// up, shapes to collect, things to splash and crash into, and at the very end
// a wall of blocks to smash.
//
//   start (the toy takes its place) -> ride -> party (behind the wall) -> off

import { rasterize } from '../../engine/storybook.js';
import { pick, randFloat as rand } from '../../engine/rand.js';
import { TOKENS, riders } from './cast.js';
import { blockArt, hayArt, rampArt } from './art.js';
import { drawFace } from '../../engine/face.js';
import { flies, isWater, waves } from './scenery.js';
import { loadImage } from './toy.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = k => k * k * (3 - 2 * k);
const near = (from, to, rate, dt) => lerp(from, to, 1 - Math.exp(-rate * dt));
const PATHS = TOKENS.map(t => new Path2D(t.d));
const PARTY = 4.6;

let blocks = null, hay = null;
const ramps = new Map();
// Painted once, before the first ride needs them.
export function prepareRide(world, scene) {
  const d = Math.min(3, world.small / 390 * world.dpr);
  blocks = blocks || Promise.all(TOKENS.map((_, i) => rasterize(blockArt(i), d * 1.15)));
  hay = hay || rasterize(hayArt(), d);
  const kind = scene === 'snow' ? 'snow' : 'wood';
  if (!ramps.has(kind)) ramps.set(kind, rasterize(rampArt(scene), d));
  return Promise.all([blocks, hay, ramps.get(kind)]);
}

export function createRide(world, toy, scenery, art, { win, done }) {
  const { w, h, audio, fx, sparks } = world, { build } = toy, { scene } = build, u = world.small / 390;
  const [cubes, bale, wedge] = art, tall = h > w * 1.08;
  const free = flies(scene) || scene === 'under', sea = isWater(scene), wheels = build.go.kind === 'roll';
  const line = scene === 'under' ? h * 0.95 : h * (tall ? 0.73 : 0.8);
  const extra = build.go.kind === 'balloons' ? 170 : 0;
  const scale = Math.min(h * (tall ? 0.255 : 0.36) / (toy.height + extra), w * (tall ? 0.52 : 0.28) / toy.width);
  const reach = toy.reach * scale * 0.5, up = tall ? u : u * 0.68;        // `up`: jumps stay on a low, wide screen
  const half = toy.width * scale * 0.5, mid = toy.mid * scale;
  const X0 = w * (tall ? 0.36 : 0.3), G = 2300 * u, pace = (world.quiet ? 190 : 245) * u * (tall ? 1 : 1.12);
  const from = { x: toy.x, y: toy.y, k: toy.k, line: world.line };
  const fly = free ? { x: X0, y: h * 0.45 } : null;

  let state = 'start', t = 0, dist = X0, v = 0, turbo = 0, holding = 0, slow = 0, notes = 0;
  let high = 0, climb = 0, grounded = true, flips = 0, airborne = 0, scroll = 0, puffAt = 0, finished = false;
  let things = [], chunks = [], splats = [], shotAt = 0, tapAt = -9;

  /* ---- the way ahead ---- */

  // Hills begin once the toy is on its way; water never lies still.
  const swell = x => clamp((x - w * 0.9) / (w * 0.8), 0, 1);
  const hills = x => (free ? 0 : sea
    ? waves(x, world.time, u) * (0.45 + 0.75 * swell(x))
    : (Math.sin(x / (205 * u)) * 25 + Math.sin(x / (96 * u) + 1) * 9) * u * swell(x));
  const rampAt = x => { const r = things.find(o => o.kind === 'ramp' && x > o.x - 164 * u && x <= o.x); if (!r) return 0; const k = 1 + (x - r.x) / (164 * u); return 74 * u * (0.25 * k + 0.75 * k ** 2.4); };
  const crew = riders(scene, 4, build.parts.filter(p => p.animal).map(p => p.animal.id)).map(f => ({ ...f, img: loadImage(f.art) }));
  for (const f of crew) if (f.sound) audio.load(`animal:${f.id}`, f.sound);

  function tokens(x, n) {
    for (let i = 0; i < n; i++) things.push({ kind: 'token', x: x + i * 54 * u, i: Math.floor(Math.random() * TOKENS.length), bob: i * 0.7, arc: i / Math.max(1, n - 1) });
  }
  const plan = free
    ? pick([['tokens', 'friend', 'cloud', 'ring', 'friend', 'tower', 'tokens', 'friend', 'ring', 'cloud'], ['friend', 'tokens', 'ring', 'cloud', 'friend', 'tower', 'ring', 'friend', 'tokens', 'cloud']])
    : sea ? pick([['tokens', 'friend', 'whale', 'wave', 'friend', 'tower', 'whale', 'friend', 'wave'], ['friend', 'wave', 'tokens', 'whale', 'friend', 'tower', 'friend', 'whale', 'wave']])
      : pick([['tokens', 'friend', 'tower', 'mess', 'ramp', 'friend', 'tower', 'mess', 'friend', 'ramp'], ['friend', 'mess', 'tokens', 'ramp', 'tower', 'friend', 'mess', 'ramp', 'friend', 'tower']]);
  let x = w * (tall ? 1.35 : 1.05), nextFriend = 0;
  for (const kind of plan) {
    const y = h * rand(0.24, 0.62);
    if (kind === 'tokens') { if (free) snake(x, y); else tokens(x, 5); x += 300 * u; }
    else if (kind === 'friend') { const who = crew[nextFriend++]; if (who) things.push({ kind, x, y, who, phase: rand(0, 6) }); x += 250 * u; }
    else if (kind === 'ramp') { things.push({ kind, x: x + 150 * u }); overRamp(x + 150 * u); x += 640 * u; }
    else if (kind === 'whale') { things.push({ kind, x, img: loadImage('assets/animal-art/whale.webp') }); overRamp(x + 20 * u); x += 560 * u; }
    else if (kind === 'ring') { things.push({ kind, x, y, i: pick([0, 3, 4, 5]), size: 96 * u }); x += 330 * u; }
    else if (kind === 'tower') { things.push({ kind, x, y, pile: pile(pick([[3, 2, 1], [2, 2, 2], [3, 3, 1], [1, 1, 1, 1]])) }); x += 330 * u; }
    else { things.push({ kind, x, y, puffs: Array.from({ length: 3 }, () => [rand(-34, 34) * u, rand(-60, 60) * u, rand(0.75, 1.1)]) }); x += 260 * u; }
  }
  const wallAt = x + 200 * u, cube = 46 * u;
  {
    const rows = free ? Math.ceil(h / cube) : Math.round(h * (tall ? 0.44 : 0.62) / cube);
    things.push({ kind: 'wall', x: wallAt, y: h, pile: pile(Array.from({ length: rows }, () => 3)) });
  }
  function pile(rows) {
    const out = [];
    rows.forEach((n, r) => { for (let c = 0; c < n; c++) out.push({ dx: (c - (n - 1) / 2) * 46 * u, dy: -(r + 0.5) * 46 * u, i: Math.floor(Math.random() * 6), rot: 0 }); });
    return out;
  }
  function snake(x0, y) { for (let i = 0; i < 6; i++) things.push({ kind: 'token', x: x0 + i * 50 * u, y: y + Math.sin(i * 1.05) * 56 * u, i: i % 6, bob: i }); }
  // Shapes hang along the curve of the jump.
  function overRamp(x0) { for (let i = 0; i < 5; i++) { const k = (i + 0.6) / 5; things.push({ kind: 'token', x: x0 + k * 330 * u, i: (i + 2) % 6, bob: i, lift: (92 + Math.sin(k * Math.PI) * 170) * up }); } }

  const baseline = q => line - hills(q);
  const onScreen = q => X0 + scroll + (q - dist);
  const place = o => (o.y != null && free ? o.y : baseline(o.x) - (o.lift || (o.kind === 'token' ? (52 + Math.sin(o.arc * Math.PI) * 40) * u : 0)));

  /* ---- what the toy does ---- */

  function launch(power, turns = 1) {
    grounded = false;
    climb = Math.sqrt(2 * G * power * up);
    airborne = 0;
    flips = world.quiet ? 0 : turns;
    toy.squash = -0.16;
    toy.mood = 'laugh';
    for (const f of toy.friends) f.cheer = 1;
  }
  function jump() {
    if (free || state !== 'ride' && state !== 'party') return;
    if (grounded) { launch(112, 0); audio.boing(); puffs(3); if (sea) fx.splash(X0 + scroll, line, 10); return; }
    // Another tap in the air: a somersault.
    if (!flips && !world.quiet) { flips = 1; airborne = 0; climb = Math.max(climb, Math.sqrt(2 * G * 46 * up)); audio.whoosh(); fx.stars(toy.x, toy.y - mid, 6, 50 * u); }
  }
  function land(hard) {
    grounded = true;
    flips = 0; toy.flip = 0; high = 0;
    toy.squash = hard ? 0.3 : 0.2;
    audio.thud();
    world.shake(hard ? 14 : 6);
    if (sea) { fx.splash(toy.x, line, hard ? 26 : 14, 1.2); audio.splash(); if (hard) splat('#bdeafa', 3); } else puffs(hard ? 9 : 4);
    toy.mood = 'smile';
  }
  const puffs = n => sparks.smoke(toy.x - half * 0.7, toy.y + 4 * u, n, { size: 17 * u, tint: scene === 'snow' || free ? 'white' : 'dust', ttl: 0.6, spread: 0.7 });
  function splat(color, n) {
    if (world.quiet) n = 1;
    for (let i = 0; i < n; i++) splats.push({ x: rand(0.12, 0.88) * w, y: rand(0.12, 0.6) * h, r: rand(26, 52) * u, color, age: -i * 0.06, arms: Array.from({ length: 9 }, () => rand(0.75, 1.35)) });
  }

  /* ---- meeting things ---- */

  function smash(o, power = 1) {
    o.gone = true;
    const ox = onScreen(o.x), oy = o.kind === 'wall' && free ? h : place(o);
    for (const b of o.pile) {
      const toward = !world.quiet && Math.random() < (o.kind === 'wall' ? 0.22 : 0.12);
      chunks.push({ i: b.i, x: ox + b.dx, y: oy + b.dy, vx: rand(0.1, 1.25) * w * 1.1 * power * (Math.random() < 0.25 ? -0.5 : 1), vy: -rand(0.15, 1.15) * h * 0.95 * power, rot: rand(0, 6), vr: rand(-9, 9), k: 1, grow: toward ? rand(2.4, 4.2) : 0, age: 0 });
    }
    chunks = chunks.slice(-90);
    audio.boom();
    audio.crunch();
    world.shake(14 * power);
    toy.squash = 0.2;
    toy.mood = 'laugh';
    for (const f of toy.friends) f.cheer = 1;
    fx.burst(ox, oy - 50 * u, '#ffd93c', 60 * u, 12);
  }
  function takeToken(o) {
    o.gone = true;
    const x1 = onScreen(o.x), y1 = place(o);
    audio.bell(notes++ % 12);
    fx.burst(x1, y1, TOKENS[o.i].color, 26 * u, 8);
    toy.squash = Math.max(toy.squash, 0.06);
    world.count('got');
  }
  function board(o) {
    if (o.leap != null) return;
    const f = { ...o.who, leap: 0, x0: onScreen(o.x), y0: place(o), spin: 0 };
    o.gone = true;
    f.x = f.x0; f.y = f.y0;
    toy.friends.push(f);
    audio.boing();
    if (f.sound && audio.hasBuffer(`animal:${f.id}`)) audio.playVoice(`animal:${f.id}`, { channel: 'animal', volume: 0.8 }); else audio.giggle();
    fx.hearts(f.x0, f.y0 - 50 * u, 4);
    if (free) fx.burst(f.x0, f.y0 - 30 * u, '#ffffff', 46 * u, 10);
    world.count('friends');
  }
  const TOUCH = {
    token: takeToken, friend: board,
    tower: o => { smash(o); audio.giggle(); },
    wall: () => breakWall(),
    ramp(o) { if (grounded && !o.used) { o.used = true; launch(205, 1); climb *= 1.02; slow = world.quiet ? 0 : 0.55; audio.whistle(); world.after(250, audio.giggle); world.count('jumps'); } },
    whale(o) {
      if (o.used) return;
      o.used = true; o.spout = 1;
      launch(215, 1); slow = world.quiet ? 0 : 0.5;
      audio.splash(); audio.blast(); world.after(300, audio.giggle);
      fx.splash(toy.x, line, 34, 1.7);
      splat('#bdeafa', 3);
      world.count('jumps');
    },
    ring(o) {
      if (o.used) return;
      o.used = true; o.flash = 1;
      flips = world.quiet ? 0 : 1; airborne = 0; turbo = 1; slow = world.quiet ? 0 : 0.35;
      audio.shimmer(880); audio.whistle();
      fx.burst(toy.x, toy.y - mid, TOKENS[o.i].color, 90 * u, 16);
      for (const f of toy.friends) f.cheer = 1;
      toy.mood = 'laugh';
      world.count('jumps');
    },
    mess(o) {
      if (o.used) return;
      o.used = true;
      if (scene === 'rails') { o.gone = true; audio.crunch(); audio.rustle(); fx.crumbs(toy.x + half, toy.y - 30 * u, '#f2c14f', 26); fx.crumbs(toy.x + half, toy.y - 50 * u, '#ffe08a', 16); splat('#f2c14f', 2); }
      else if (scene === 'snow') { o.gone = true; audio.crunch(); audio.puff(2); sparks.smoke(toy.x + half, toy.y, 16, { size: 34 * u, ttl: 1, spread: 1.2, up: 0.14 }); splat('#ffffff', 4); }
      else { audio.splash(); audio.raspberry(0.35, 0.16); fx.mud(toy.x, toy.y, 26); fx.mud(toy.x + half, toy.y, 16); splat('#8a5a34', 4); }
      world.shake(8);
      toy.squash = 0.14;
      toy.mood = 'laugh';
    },
    wave(o) { if (o.used) return; o.used = true; launch(70, 0); audio.splash(); fx.splash(toy.x + half * 0.6, toy.y, 26, 1.4); splat('#bdeafa', 3); world.shake(6); toy.mood = 'laugh'; },
    cloud(o) {
      if (o.used) return;
      o.used = o.gone = true;
      const cx = onScreen(o.x), cy = place(o);
      audio.puff(Math.floor(rand(0, 6)));
      if (scene === 'under') { audio.glug(); fx.bubbles(cx, cy, 16, 17 * u); fx.burst(cx, cy, '#bff3ff', 60 * u, 14); } else {
        sparks.smoke(cx, cy, 13, { size: 34 * u, ttl: 0.9, spread: 0.7 });
        if (scene === 'space') { fx.stars(cx, cy, 14, 70 * u); audio.shimmer(987); } else fx.rain(cx - 50 * u, cx + 50 * u, cy + 20 * u, 14);
      }
      toy.squash = 0.12;
    },
  };
  function breakWall() {
    const wall = things.find(o => o.kind === 'wall' && !o.gone);
    if (!wall) return;
    slow = world.quiet ? 0 : 1;
    smash(wall, 1.15);
    state = 'party'; t = 0;
    world.enter('party');
    world.flashUp();
    audio.blast();
    toy.mood = 'laugh';
    if (!free && grounded) launch(130, 1);
    win();
  }

  /* ---- fingers ---- */

  function thingAt(px, py) {
    let best = null, least = Infinity;
    for (const o of things) {
      if (o.gone || o.used || !TOUCH[o.kind] || ['ramp', 'whale', 'ring', 'mess', 'wave'].includes(o.kind)) continue;
      const ox = onScreen(o.x), oy = place(o) - ({ friend: free ? 0 : 38, tower: 50, wall: 120 }[o.kind] || 0) * u;
      const d = Math.hypot(px - ox, o.kind === 'wall' ? 0 : py - oy), r = { token: 38, friend: 62, tower: 78, wall: 76, cloud: 66 }[o.kind] * u;
      if (ox < w + 40 && d < r && d < least) { least = d; best = o; }
    }
    return best;
  }
  const self = {
    down(px, py) {
      holding++;
      tapAt = world.time;
      if (state === 'party' || state === 'off') {
        if (state === 'party') sparks.firework(toy.x, toy.y - mid, px, py, pick(['star', 'heart', 'circle', 'square', 'triangle', 'diamond']), 74 * u);
        else audio.pop();
        jump();
        return;
      }
      const o = thingAt(px, py);
      if (o && state === 'ride') { TOUCH[o.kind](o); return; }
      if (toy.touched(px, py)) { world.ownSound(); toy.squash = 0.22; toy.mood = 'laugh'; fx.stars(px, py, 5, 40 * u); }
      if (free) { steer(px, py); turbo = Math.max(turbo, 0.6); audio.turbo(); } else jump();
    },
    move(px, py) { if (free) steer(px, py); },
    up() { holding = Math.max(0, holding - 1); },
    update, drawBack, drawFront,
    // How far along the ride is, from 0 to 1.
    get way() { return clamp((dist - X0) / (wallAt - half - X0), 0, 1); },
    look: () => ({ state, way: self.way, friends: toy.friends.length, toy: { x: toy.x, y: toy.y - mid }, things: things.filter(o => !o.gone && onScreen(o.x) < w && onScreen(o.x) > 0).map(o => ({ kind: o.kind, x: onScreen(o.x), y: place(o) })) }),
  };
  function steer(px, py) {
    fly.x = clamp(px, half * 0.7, Math.min(w * 0.66, w - reach - 14 * u));
    fly.y = clamp(py, Math.min(h * 0.42, h * 0.13 + toy.friends.length * toy.friendSize * 0.62), h * 0.84);
  }

  /* ---- the clock ---- */

  function update(real) {
    slow = Math.max(0, slow - real);
    const dt = real * (slow > 0 ? 0.42 : 1);
    t += dt;
    const go = state === 'start' ? clamp((t - 0.1) / 1.2, 0, 1) : 1, k = ease(go);
    if (state === 'start') {
      toy.k = lerp(from.k, scale, k);
      if (go === 1) { state = 'ride'; t = 0; world.enter('ride'); }
    }
    // Leaving the ground takes the whole world down with it.
    if (flies(scene)) world.alt = Math.min(1, world.alt + dt / (scene === 'space' ? 2.6 : 1.9) * (state === 'start' ? 0.6 : 1));
    world.line = lerp(from.line, line, k);

    const held = holding > 0 && world.time - tapAt > 0.22 && state === 'ride';
    if (held && turbo < 0.3) audio.turbo();
    turbo = held ? near(turbo, 1, 6, dt) : near(turbo, 0, 1.6, dt);
    const last = wallAt - dist < 420 * u && state === 'ride';
    if (last) turbo = Math.max(turbo, 0.75);
    if (state === 'party') turbo = Math.min(turbo, 0.2);
    v = near(v, pace * (state === 'off' ? 2.6 : state === 'party' ? 0.75 : 1 + turbo * 0.95) * k, state === 'off' ? 3 : 2.6, dt);
    const step = v * dt;
    if (state === 'off') { scroll += step * 1.2; dist += step * 0.4; } else { dist += step; if (!free) scroll = near(scroll, w * 0.1 * turbo, 2.5, dt); }
    world.cam = dist - X0 - scroll;

    if (free) floatOn(dt, k); else drive(dt, k);
    toy.speed = v / Math.max(8, 32 * scale);
    if (turbo > 0.3 || build.go.kind === 'rocket') exhaust();
    if (build.puff && world.time > puffAt) { puffAt = world.time + 0.16; const p = toy.at(build.puff.x, build.puff.y); sparks.smoke(p.x, p.y, 1, { size: 15 * u, ttl: 0.9, spread: 0.2, up: 0.12 }); }
    meet(dt);
    for (const f of toy.friends) if (f.leap != null) leap(f, dt);
    for (const o of things) { if (o.flash) o.flash = Math.max(0, o.flash - dt * 1.4); if (o.spout) o.spout = Math.max(0, o.spout - dt * 0.9); }
    things = things.filter(o => !o.gone && onScreen(o.x) > -220 * u);
    for (const c of chunks) {
      c.age += dt; c.vy += h * 1.9 * dt;
      c.x += (c.vx - v * 0.35) * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
      if (c.grow) c.k += c.grow * dt * 1.25;
      else if (!free && c.y > line + 14 * u && c.vy > 0 && !c.hit) { c.hit = true; c.vy *= -0.45; c.vx *= 0.5; }
    }
    chunks = chunks.filter(c => c.y < h + 90 * u && c.k < 5);
    for (const s of splats) s.age += real;
    splats = splats.filter(s => s.age < 2.3);

    if (state === 'party') {
      if (t > shotAt) { shotAt = t + (world.quiet ? 1.2 : 0.55); sparks.firework(w * rand(0.2, 0.8), h, w * rand(0.14, 0.86), h * rand(0.13, 0.42), pick(['star', 'heart', 'circle', 'square', 'triangle', 'diamond']), rand(66, 104) * u); }
      if (!free && grounded && Math.random() < dt * 1.3) launch(80, Math.random() < 0.4 ? 1 : 0);
      if (t > PARTY) { state = 'off'; t = 0; world.ownSound(); audio.turbo(); }
    }
    if (state === 'off' && !finished && (toy.x - half > w || t > 2.4)) { finished = true; done(); }
  }

  function drive(dt, k) {
    const here = hills(dist) + rampAt(dist);
    if (grounded) high = here; else {
      climb -= G * dt; high += climb * dt; airborne += dt;
      if (high <= here && climb < 0) { const hard = climb < -Math.sqrt(2 * G * 150 * up); land(hard); high = here; }
    }
    if (!grounded && flips) toy.flip = ease(clamp(airborne / 0.62, 0, 1)) * Math.PI * 2 * flips;
    const slope = -Math.atan2(hills(dist + 20 * u) + rampAt(dist + 20 * u) - here, 20 * u) * k;
    toy.rot = near(toy.rot, grounded ? clamp(slope, -0.5, 0.5) : clamp(-climb / (900 * u) * 0.12, -0.25, 0.25), 11, dt);
    toy.x = lerp(from.x, X0 + scroll, k);
    toy.y = lerp(from.y, line - high + (sea ? 5 * u : 0), k);
    if (state === 'party' && grounded && toy.mood === 'smile') toy.mood = 'laugh';
    if (state === 'ride' && grounded && wheels && v > pace * 1.2 && Math.random() < dt * 9) sparks.smoke(toy.x - half, toy.y, 1, { size: 17 * u, tint: 'dust', ttl: 0.6, spread: 0.4 });
  }
  function floatOn(dt, k) {
    airborne += dt;
    if (flips) { toy.flip = ease(clamp(airborne / 0.8, 0, 1)) * Math.PI * 2; if (airborne > 0.8) flips = toy.flip = 0; }
    // Nobody steering: the toy weaves on, and leans toward the next hoop or friend.
    if (!holding && world.time - tapAt > 1.6) {
      const next = things.filter(o => ['ring', 'friend', 'cloud', 'tower', 'token'].includes(o.kind) && onScreen(o.x) > toy.x).sort((a, b) => a.x - b.x)[0];
      fly.x = X0; fly.y = next && onScreen(next.x) < w * 1.2 ? clamp(next.y, h * 0.16, h * 0.8) : h * (0.44 + 0.13 * Math.sin(world.time * 0.9));
    }
    const px = toy.x, py = toy.y, tx = fly.x + scroll, ty = fly.y + mid, rate = 4.6;
    if (state === 'start') { toy.x = lerp(from.x, X0, k); toy.y = lerp(from.y, h * 0.45 + mid, k); } else { toy.x = near(toy.x, tx, rate, dt); toy.y = near(toy.y, ty, rate * 0.85, dt); }
    if (state === 'off') toy.x = Math.max(toy.x, px + v * dt * 0.6);
    const lean = clamp((toy.y - py) / Math.max(dt, 0.001) / (h * 1.4), -0.42, 0.42), sideways = clamp((toy.x - px) / Math.max(dt, 0.001) / w * 0.16, -0.12, 0.2);
    const nose = build.go.kind === 'rocket' ? 1.05 * k : 0;
    toy.rot = near(toy.rot, nose + (toy.build.go.kind === 'float' || build.go.kind === 'balloons' ? sideways : lean + sideways * 0.3), 8, dt);
  }
  function exhaust() {
    const p = build.flame ? toy.at(build.flame.x, build.flame.y) : { x: toy.x - half * 0.92, y: toy.y - mid * 0.55 };
    if (scene === 'under' || sea) { if (Math.random() < 0.4) fx.bubbles(p.x, p.y, 1, 9 * u); return; }
    sparks.flame(p.x, p.y, (build.flame ? 64 * scale : 26 * u), build.flame ? 0.4 + turbo * 0.4 : 0.32 * turbo, build.flame ? toy.rot + toy.flip : Math.PI / 2 + toy.rot);
  }

  function meet(dt) {
    if (state !== 'ride') return;
    const bodyY = toy.y - mid, tallHalf = toy.height * scale * 0.5;
    for (const o of things) {
      if (o.gone || o.used) continue;
      const ox = onScreen(o.x), dx = ox - toy.x;
      if (dx > half + 150 * u) continue;
      // In the air and under water, everything ahead drifts toward the toy.
      if (free && o.y != null && o.kind !== 'wall' && dx > -half) o.y = near(o.y, clamp(bodyY + (o.kind === 'tower' ? 60 * u : 0), h * 0.2, h * 0.78), o.kind === 'ring' ? 7 : 2.6, dt);
      const oy = place(o);
      if (o.kind === 'token') { if (Math.abs(dx) < half + 24 * u && Math.abs(oy - bodyY) < tallHalf + 34 * u + toy.friends.length * 30 * u) takeToken(o); }
      else if (o.kind === 'friend') { if (dx < half + 6 * u && (!free || Math.abs(oy - bodyY) < tallHalf + 74 * u || dx < -half)) board(o); }
      else if (o.kind === 'tower') { if (dx < half + 40 * u && dx > -half && (free ? Math.abs(oy - 60 * u - bodyY) < tallHalf + 90 * u : high < 150 * u)) TOUCH.tower(o); }
      else if (o.kind === 'wall') { if (dx < half + 66 * u) breakWall(); }
      else if (o.kind === 'ring') { if (dx < 8 * u) TOUCH.ring(o); }
      else if (o.kind === 'cloud') { if (dx < half + 30 * u && dx > -half && Math.abs(oy - bodyY) < tallHalf + 64 * u) TOUCH.cloud(o); }
      else if (o.kind === 'mess' || o.kind === 'wave') { if (dx < half * 0.5 && dx > -half && grounded) TOUCH[o.kind](o); }
      else if (o.kind === 'whale') { if (dx < 12 * u && grounded) TOUCH.whale(o); }
      else if (o.kind === 'ramp' && dx <= 4 * u) { if (grounded) TOUCH.ramp(o); else o.used = true; }
    }
  }
  // Up onto the pile in one somersault.
  function leap(f, dt) {
    f.leap = Math.min(1, f.leap + dt / 0.5);
    const top = toy.top(), k = f.leap;
    f.x = lerp(f.x0, top.x, k);
    f.y = lerp(f.y0, top.y, k) - Math.sin(k * Math.PI) * 110 * u;
    f.spin = world.quiet ? 0 : ease(k) * Math.PI * 2;
    if (k < 1) return;
    f.leap = null; f.spin = 0; f.cheer = 1;
    toy.squash = 0.18;
    audio.squeak();
    fx.stars(f.x, f.y, 6, 40 * u);
  }

  /* ---- the picture ---- */

  function cubeAt(g, b, x1, y1, k, rot) {
    const c = cubes[b.i];
    if (!c) return;
    const s = u * k;
    g.save(); g.translate(x1, y1); g.rotate(rot);
    g.drawImage(c.canvas, -26 * s, -26 * s, 52 * s, 52 * s);
    g.restore();
  }
  function shapeAt(g, i, x1, y1, r, rot = 0, fill = true) {
    g.save(); g.translate(x1, y1); g.rotate(rot); g.scale(r, r);
    if (fill) { g.fillStyle = TOKENS[i].color; g.fill(PATHS[i]); }
    g.strokeStyle = fill ? 'rgba(107, 74, 58, 0.85)' : TOKENS[i].color; g.lineWidth = fill ? 0.13 : 0.16; g.lineJoin = 'round';
    g.stroke(PATHS[i]);
    if (fill) { g.fillStyle = 'rgba(255, 255, 255, 0.55)'; g.beginPath(); g.ellipse(-0.26, -0.3, 0.2, 0.12, -0.6, 0, 7); g.fill(); }
    g.restore();
  }
  function drawBack(g) {
    if (turbo > 0.25 && !world.quiet) {
      g.strokeStyle = 'rgba(255, 255, 255, 0.55)'; g.lineCap = 'round'; g.lineWidth = 4 * u;
      for (let i = 0; i < 9; i++) { const y = (i * 0.618 % 1) * h * 0.85, q = w * 1.3 - ((world.time * (1.5 + (i % 3) * 0.5) + i * 0.37) % 1) * w * 1.6; g.globalAlpha = turbo * 0.7; g.beginPath(); g.moveTo(q, y); g.lineTo(q + w * 0.16, y); g.stroke(); }
      g.globalAlpha = 1;
    }
    for (const o of things) {
      const ox = onScreen(o.x);
      if (ox > w + 240 * u) continue;
      const oy = place(o);
      if (o.kind === 'ramp') { if (wedge) { const [vx, vy, vw, vh] = wedge.vb; g.drawImage(wedge.canvas, ox + vx * u, oy + vy * u + 2 * u, vw * u, vh * u); } }
      else if (o.kind === 'mess') drawMess(g, o, ox, oy);
      else if (o.kind === 'wave') { g.fillStyle = 'rgba(255, 255, 255, 0.92)'; for (const [dx, dy, r] of [[-26, 2, 17], [0, -9, 24], [27, 1, 18], [48, 6, 11], [-46, 7, 10]]) { g.beginPath(); g.arc(ox + dx * u, oy + (dy + Math.sin(world.time * 5 + dx) * 4) * u, r * u, 0, 7); g.fill(); } }
      else if (o.kind === 'whale') drawWhale(g, o, ox, oy);
      else if (o.kind === 'friend') drawWaiting(g, o, ox, oy);
      else if (o.kind === 'token') shapeAt(g, o.i, ox, oy + Math.sin(world.time * 4 + o.bob) * 5 * u, 17 * u, Math.sin(world.time * 3 + o.bob) * 0.25);
      else if (o.kind === 'cloud') drawCloud(g, o, ox, oy);
      else if (o.kind === 'ring') hoop(g, o, ox, oy);
      else if (o.pile) { const wob = Math.sin(world.time * 5 + o.x) * 0.018, float = free && o.kind === 'tower' ? Math.sin(world.time * 2) * 8 * u : 0; for (const b of o.pile) cubeAt(g, b, ox + b.dx + b.dy * wob * -1, oy + b.dy + float, 1, wob * 2); }
    }
  }
  function hoop(g, o, ox, oy) {
    const beat = o.size * (1 + Math.sin(world.time * 6) * 0.03);
    g.save(); g.translate(ox, oy); g.scale(beat, beat);
    for (const [color, wide] of [['rgba(107, 74, 58, 0.85)', 0.3], [TOKENS[o.i].color, 0.22], [o.flash ? '#ffffff' : 'rgba(255, 255, 255, 0.75)', 0.06 + (o.flash || 0) * 0.14]]) { g.strokeStyle = color; g.lineWidth = wide; g.lineJoin = 'round'; g.stroke(PATHS[o.i]); }
    g.restore();
  }
  function drawMess(g, o, ox, oy) {
    if (scene === 'rails') { if (bale) { const [vx, vy, vw, vh] = bale.vb, s = u * 0.95; g.drawImage(bale.canvas, ox + vx * s, oy + vy * s + 6 * u, vw * s, vh * s); } return; }
    if (scene === 'snow') {
      g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(107, 74, 58, 0.4)'; g.lineWidth = 2.5 * u;
      g.beginPath(); g.moveTo(ox - 62 * u, oy + 4 * u); g.bezierCurveTo(ox - 50 * u, oy - 62 * u, ox + 50 * u, oy - 62 * u, ox + 62 * u, oy + 4 * u); g.closePath(); g.fill(); g.stroke();
      return;
    }
    const tilt = Math.atan2(baseline(o.x + 20 * u) - baseline(o.x - 20 * u), 40 * u);
    g.save(); g.translate(ox, oy + 10 * u); g.rotate(tilt);
    g.fillStyle = '#7a5230'; g.beginPath(); g.ellipse(0, 0, 66 * u, 15 * u, 0, 0, 7); g.fill();
    g.fillStyle = '#97693f'; g.beginPath(); g.ellipse(-4 * u, -2 * u, 52 * u, 9 * u, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.4)'; g.beginPath(); g.ellipse(-20 * u, -4 * u, 14 * u, 3 * u, 0, 0, 7); g.fill();
    g.restore();
  }
  function drawWhale(g, o, ox, oy) {
    if (o.img.complete && o.img.naturalWidth) { const s = 170 * u; g.drawImage(o.img, ox - s * 0.5, oy - s * 0.42 + Math.sin(world.time * 3) * 5 * u, s, s); }
    if (o.spout) {
      g.fillStyle = 'rgba(214, 245, 255, 0.9)';
      const top = 230 * u * Math.sin(Math.min(1, o.spout * 1.4) * Math.PI * 0.5);
      g.beginPath(); g.moveTo(ox - 13 * u, oy - 40 * u); g.quadraticCurveTo(ox - 8 * u, oy - top * 0.6, ox - 44 * u, oy - top); g.quadraticCurveTo(ox, oy - top * 1.16, ox + 44 * u, oy - top); g.quadraticCurveTo(ox + 8 * u, oy - top * 0.6, ox + 13 * u, oy - 40 * u); g.fill();
    }
  }
  function drawWaiting(g, o, ox, oy) {
    const s = 84 * u, { img } = o.who, hop = Math.abs(Math.sin(world.time * 5 + o.phase)) * 20 * u;
    if (!img.complete || !img.naturalWidth) return;
    if (!free) { g.drawImage(img, ox - s / 2, oy - s * 0.95 - hop, s, s); return; }
    const y = oy + Math.sin(world.time * 2 + o.phase) * 9 * u, r = s * 0.66;
    if (scene === 'sky') {
      // Hanging from a balloon.
      g.strokeStyle = '#6b4a3a'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(ox, y - s * 0.3); g.lineTo(ox, y - s * 0.95); g.stroke();
      g.fillStyle = TOKENS[Math.floor(o.phase) % 6].color; g.beginPath(); g.ellipse(ox, y - s * 1.35, s * 0.36, s * 0.42, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255, 255, 255, 0.55)'; g.beginPath(); g.ellipse(ox - s * 0.12, y - s * 1.52, s * 0.07, s * 0.11, 0.5, 0, 7); g.fill();
      g.drawImage(img, ox - s / 2, y - s / 2, s, s);
      return;
    }
    g.drawImage(img, ox - s / 2, y - s / 2, s, s);
    g.fillStyle = 'rgba(214, 240, 255, 0.28)'; g.strokeStyle = 'rgba(255, 255, 255, 0.95)'; g.lineWidth = 3 * u;
    g.beginPath(); g.arc(ox, y, r, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ox - r * 0.45, y - r * 0.5, r * 0.2, r * 0.11, -0.7, 0, 7); g.fill();
  }
  function drawCloud(g, o, ox, oy) {
    if (scene === 'under') { for (const [dx, dy, s] of o.puffs) { const r = 30 * u * s, bx = ox + dx, by = oy + dy + Math.sin(world.time * 3 + dx) * 6 * u; g.fillStyle = 'rgba(214, 240, 255, 0.35)'; g.strokeStyle = 'rgba(255, 255, 255, 0.95)'; g.lineWidth = 3 * u; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(bx - r * 0.36, by - r * 0.4, r * 0.22, r * 0.13, -0.7, 0, 7); g.fill(); } return; }
    if (scene === 'space') {
      // A big happy star.
      const r = 50 * u * (1 + Math.sin(world.time * 5) * 0.05);
      shapeAt(g, 3, ox, oy, r, Math.sin(world.time * 2 + o.x) * 0.2);
      drawFace(g, ox, oy + r * 0.1, r * 0.42, { mood: 'laugh', look: [-0.8, 0] });
      return;
    }
    const c = scenery.cloud;
    if (!c) return;
    const [vx, vy, vw, vh] = c.vb, s = u * 0.62;
    g.drawImage(c.canvas, ox + vx * s, oy + vy * s, vw * s, vh * s);
  }
  function drawFront(g) {
    // The near side of a hoop: the toy goes through it, not past it.
    for (const o of things) if (o.kind === 'ring') { const ox = onScreen(o.x), oy = place(o); g.save(); g.beginPath(); g.rect(ox, oy - o.size * 2, o.size * 2, o.size * 4); g.clip(); hoop(g, o, ox, oy); g.restore(); }
    for (const c of chunks) cubeAt(g, c, c.x, c.y, c.k, c.rot);
  }
  // Mud, snow and water that hit the window. It slides down and is gone.
  self.drawSplats = g => {
    for (const s of splats) {
      if (s.age < 0) continue;
      const grow = Math.min(1, s.age * 9), y = s.y + Math.max(0, s.age - 0.35) ** 2 * 60 * u;
      g.globalAlpha = Math.min(1, (2.3 - s.age) * 1.3) * 0.88;
      g.fillStyle = s.color;
      // A round middle with drops flung out all around it.
      g.beginPath();
      g.arc(s.x, y, s.r * 0.72 * grow, 0, 7);
      s.arms.forEach((long, i) => {
        const a = i / s.arms.length * Math.PI * 2, far = s.r * grow * long, dot = s.r * grow * (0.36 - long * 0.12);
        for (const [d, r] of [[0.66, dot * 1.2], [1.12, dot * 0.72]]) { const cx = s.x + Math.cos(a) * far * d, cy = y + Math.sin(a) * far * d; g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 7); }
      });
      g.fill();
      if (s.age > 0.3) {
        g.strokeStyle = s.color; g.lineCap = 'round';
        for (const [dx, wide, long] of [[-0.35, 0.2, 0.9], [0.25, 0.26, 1.35]]) { g.lineWidth = s.r * wide; g.beginPath(); g.moveTo(s.x + s.r * dx, y); g.lineTo(s.x + s.r * dx, y + s.r * (0.5 + Math.min(1, s.age - 0.3) * long)); g.stroke(); }
      }
      g.fillStyle = 'rgba(255, 255, 255, 0.35)';
      g.beginPath(); g.ellipse(s.x - s.r * 0.25, y - s.r * 0.28, s.r * 0.16, s.r * 0.09, -0.6, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  };
  self.rise = hills;
  toy.friendSize = (tall ? 78 : 62) * u;
  if (build.go.kind === 'rocket') audio.blast();
  return self;
}
