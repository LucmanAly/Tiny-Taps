// What stickers do once they are alive. Each has a home on the page, the place where
// it was stuck, and always comes back to it. In between it leaps at the glass, runs
// for food, drives off with passengers or is thrown from wall to wall.
//
// A sticker: { id, p, hx, hy (home), x, y, s, k (how much bigger than it is), h, vh
// (a hop), rot, sq (squash), run (what it is doing), busy, front, guest, act }

import { sticker } from '../../engine/stickers.js';
import { pick, randFloat as rand } from '../../engine/rand.js';
import { flies, goOf, kindOf, loves, NOISE, soundOf } from './cast.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
const inOut = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 2, into = k => k * k;
const ROUND = 6.283;

export function createLife(world, cuts) {
  const { audio, fx, sparks } = world, list = [], tricks = {};
  let next = 3, crowd = 1, snow = 0, flakes = [];

  function call(id, volume = 0.8, rate = 1) {
    if (soundOf(id)) { audio.playVoice(`sticker:${id}`, { channel: 'animal', volume, rate }); return; }
    const item = sticker(id), sfx = NOISE[id] || (item && item.sfx) || 'giggle';
    if (sfx.startsWith('animal:')) audio.playVoice(`sticker:${sfx.slice(7)}`, { channel: 'animal', volume, rate });
    else if (kindOf(id) === 'treat') audio.squeak(); else (audio[sfx] || audio.giggle)();
  }
  function hear(id) {
    const s = soundOf(id), sfx = !s && (sticker(id) || {}).sfx;
    if (s) audio.load(`sticker:${id}`, s); else if (sfx && sfx.startsWith('animal:')) audio.load(`sticker:${sfx.slice(7)}`, soundOf(sfx.slice(7)));
  }

  function add(id, { p = null, x, y, hx, hy, guest = false } = {}) {
    const { L } = world;
    hear(id); cuts.load(id);
    const b = { id, p, guest, kind: kindOf(id), hx: hx ?? L.x(p.x), hy: hy ?? L.y(p.y), k: 1, h: 0, vh: 0, rot: 0, sq: 0, vsq: 0, lean: 0, mud: 0, cool: 0, dizzy: 0, eaten: 0, away: 0, alpha: 1, seed: rand(0, 9), blink: rand(1, 4), run: null, busy: false, front: false, held: null, act: null, flip: false };
    b.x = x ?? b.hx; b.y = y ?? b.hy;
    list.push(b); fit();
    return b;
  }
  function fit() { const n = list.filter(b => !b.guest).length; crowd = clamp(Math.sqrt(13 / Math.max(1, n)), 0.58, 1); for (const b of list) b.s = world.L.s * (b.kind === 'treat' ? 0.74 : 1) * crowd; }
  function remove(b) { const i = list.indexOf(b); if (i >= 0) list.splice(i, 1); fit(); }

  /* ---- moving in steps ---- */

  // Runs steps one after the other: { time, start(b), at(k, dt, b), end(b) }.
  function play(b, steps, busy = false) {
    let i = 0, t = 0, fresh = true;
    const me = dt => {
      const o = steps[i];
      if (!o) return true;
      if (fresh) { fresh = false; if (o.start) { o.start(b); if (b.run !== me) return false; } }
      t += dt;
      const k = Math.min(1, t / o.time);
      if (o.at) o.at(k, dt, b);
      if (b.run === me && k === 1) { if (o.end) o.end(b); i++; t = 0; fresh = true; }
      return b.run === me && i >= steps.length;
    };
    b.run = me; b.busy = busy;
  }
  // Along a curve to a point (or to whatever the function says), growing to `k`.
  function arc(x, y, { time = 0.45, up = 90, k = 1, spin = 0, front = null, land = null, ease = inOut, alpha = null } = {}) {
    let f = null;
    const goal = v => (typeof v === 'function' ? v() : v);
    return {
      time,
      start(b) { f = { x: b.x, y: b.y, k: b.k, rot: b.rot % ROUND, a: b.alpha }; if (front !== null) b.front = front; },
      at(q, dt, b) { const e = ease(q); b.x = mix(f.x, goal(x), e); b.y = mix(f.y, goal(y), e) - Math.sin(q * Math.PI) * up * world.L.u; b.k = mix(f.k, k, e); b.rot = mix(f.rot, spin, e); if (alpha !== null) b.alpha = mix(f.a, alpha, e); },
      end(b) { b.rot = 0; if (land) land(b); },
    };
  }
  const wait = (time, at = null, start = null) => ({ time, at, start });
  function goHome(b, { time = 0.42, up = 110, spin = 0 } = {}) {
    play(b, [arc(() => b.hx, () => b.hy, { time, up, spin, k: 1, land: thump })]);
  }
  function thump(b) { b.front = false; b.vsq = -7; audio.thud(); fx.burst(b.x, b.y + b.s * 0.42, '#ffffff', 16 * world.L.u, 5); }

  // Up to the glass, as big as the screen, a smack, and squeaking down again.
  function glass({ hold = 0.36, from = 0.3, turn = null, loud = true } = {}) {
    let x = 0, y = 0;
    const big = b => world.L.giant / b.s;
    const fly = { time: from, start(b) { cuts.ahead(b.id); b.front = true; const w = world.L.giant / 2; x = clamp(b.x, w * 0.82, world.w - w * 0.82); y = clamp(b.y, world.L.top + w * 0.86, Math.max(world.L.top + w * 0.86, world.L.floor - w * 0.7)); b.f = [b.x, b.y, b.k, b.rot, turn ?? pick([-1, 1]) * ROUND]; audio.whoosh(); }, at(q, dt, b) { const e = into(q), f = b.f; b.x = mix(f[0], x, e); b.y = mix(f[1], y, e) - Math.sin(q * 3.14) * 60 * world.L.u; b.k = mix(f[2], big(b), e); b.rot = f[3] + f[4] * q; }, end(b) { b.rot = 0; } };
    const smack = { time: hold, start(b) { b.sq = -0.3; b.vsq = 0; audio.slap(); world.shake(13); if (loud) call(b.id, 1); world.smack(b.x, b.y, world.L.giant * 0.5); world.sing(2); }, at() {} };
    const slide = { time: 0.3, start() { audio.squeak(); }, at(q, dt, b) { b.y += dt * 150 * world.L.u; b.sq = 0.12 * q; } };
    return [fly, smack, slide];
  }

  /* ---- what each one can do ---- */

  const free = (b, animals = true) => list.filter(o => o !== b && !o.busy && !o.held && !o.act && !o.away && (!animals || o.kind === 'animal'));
  const near = (b, n, r = Infinity) => free(b).map(o => [Math.hypot(o.x - b.x, o.y - b.y), o]).filter(q => q[0] < r).sort((p, q) => p[0] - q[0]).slice(0, n).map(q => q[1]);
  function hop(b, v = 420) { if (b.h < 6) { b.vh = v * world.L.u * rand(0.85, 1.15); b.vsq = 5; } }
  // The page is hit so hard that everybody jumps.
  function quake(k = 1) { world.shake(12 * k); for (const b of list) if (!b.busy && !b.held && !b.act) hop(b, 460 * k); }

  tricks.glass = b => play(b, [...glass(), arc(() => b.hx, () => b.hy, { land: thump })]);
  tricks.flip = b => play(b, [
    { ...arc(() => b.hx, () => world.L.top + b.s * 0.8, { time: 0.5, up: 0, k: 1.9, spin: ROUND * 2, ease: out, front: true }), },
    wait(0.12), arc(() => b.hx, () => b.hy, { time: 0.4, up: 0, k: 1, spin: -ROUND, ease: into, land(o) { thump(o); quake(0.6); } }),
  ]);
  // Out on one side of the page, around the back of the book, and in on the other.
  tricks.around = b => {
    const d = b.x > world.w / 2 ? 1 : -1, off = b.s * 1.3;
    play(b, [
      { ...wait(0.25), at(q, dt, o) { o.sq = -0.25 * Math.sin(q * 3.14); o.x -= d * dt * 90 * world.L.u; } },
      { ...arc(() => (d > 0 ? world.w + off : -off), () => b.hy - 30 * world.L.u, { time: 0.36, k: 1.5, spin: d * ROUND, ease: into, front: true }) },
      { time: 0.3, start(o) { audio.plummet(0.3); o.x = d > 0 ? -off * 1.3 : world.w + off * 1.3; o.k = 1.9; } },
      arc(() => b.hx, () => b.hy, { time: 0.5, up: 160, k: 1, spin: d * ROUND, land: thump }),
    ]);
  };

  // Everybody runs for a treat. Whoever loves it most eats it, swells up and burps.
  function feed(b) {
    const { u } = world.L, all = free(b).sort((p, q) => loves(q.id, b.id) - loves(p.id, b.id) || Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)).slice(0, 4);
    if (!all.length || b.away) { tricks.flip(b); call(b.id); return; }
    const [best, ...rest] = all, side = best.x < b.hx ? -1 : 1, fond = loves(best.id, b.id);
    b.x = b.hx; b.y = b.hy; b.k = 1; b.rot = 0; b.front = false; b.eaten = 0;
    play(b, [wait(6, (q, dt) => { b.rot = Math.sin(world.time * 18) * 0.09 * (b.eaten ? 0.4 : 1); })], true);
    call(best.id, 1); audio.whoosh();
    rest.forEach((o, i) => play(o, [wait(0.02 + 0.08 * i), arc(() => b.hx + Math.cos(i * 1.4 + (side < 0 ? 0 : 3)) * b.s * 1.1, () => b.hy + b.s * (0.1 + 0.25 * i), { time: 0.5, up: 80, land: q => { q.vsq = -6; audio.footstep(); } }), wait(1.1, (q, dt, a) => { a.rot = Math.sin(world.time * 12 + i) * 0.1; if (a.h <= 0) hop(a, 230); }), wait(0.5, null, a => { a.sq = -0.2; if (!i) audio.giggle(); }), arc(() => o.hx, () => o.hy, { land: thump })], true));
    const bite = { time: 0.26, start(o) { audio.chomp(); audio.crunch(); o.vsq = -9; b.eaten = Math.min(1, b.eaten + 0.34); fx.crumbs(b.x, b.y, pick(['#ffd86a', '#ff9f5a', '#a6e07c']), 9); world.sing(1); }, at(q, dt, o) { o.rot = -side * 0.22 * Math.sin(q * 3.14); } };
    play(best, [
      arc(() => b.hx + side * b.s * 0.62, () => b.hy - b.s * 0.08, { time: 0.36, up: 110, k: 1.15, front: true, land: q => { q.vsq = -7; audio.footstep(); } }), bite, bite, bite,
      { time: 0.55, start() { b.run = null; b.busy = false; b.away = 5; b.eaten = 0; audio.strain(3); if (fond) fx.hearts(b.x, b.y - 30 * u, 12); }, at(q, dt, o) { o.k = 1.15 + (fond ? 1.5 : 0.9) * out(q); o.sq = Math.sin(q * 40) * 0.05; o.x += (clamp(o.x, o.s * o.k * 0.42, world.w - o.s * o.k * 0.42) - o.x) * q; } },
      { time: 0.7, start(o) { audio.bigBurp(fond ? 1.2 : 0.7); world.shake(fond ? 16 : 8); sparks.smoke(o.x, o.y - o.s * 0.3, 5, { size: 26 * u, spread: 0.5 }); quake(0.8); world.sing(3); }, at(q, dt, o) { o.k = Math.max(1, o.k - dt * 1.7); o.sq = Math.sin(q * 30) * 0.12 * (1 - q); } },
      arc(() => best.hx, () => best.hy, { land: thump }),
    ], true);
  }

  // Passengers leap onto something that is about to leave, and off again.
  function board(b, n) {
    const seats = near(b, n, world.small * 1.2);
    seats.forEach((o, i) => {
      const seat = () => [b.x + (i - (seats.length - 1) / 2) * b.s * b.k * 0.36, b.y - b.s * b.k * 0.42 - b.h];
      play(o, [arc(() => seat()[0], () => seat()[1], { time: 0.4, up: 130, k: 0.9, front: true, land: q => { q.vsq = -8; audio.spring(i); call(q.id, 0.6, 1.15); } }), wait(30, (q, dt, a) => {
        const [x, y] = seat(); a.vx = (x - a.x) * 0.5; a.x = x; a.y = y - Math.abs(Math.sin(world.time * 11 + i)) * 9 * world.L.u; a.k = b.k * 0.9; a.rot = Math.sin(world.time * 9 + i * 2) * 0.12; a.alpha = b.alpha;
        if (!b.run) { a.alpha = 1; play(a, [arc(() => a.hx, () => a.hy, { land: thump })]); }
      })], true);
    });
    return seats;
  }
  const rev = b => ({ time: 0.62, start(o) { o.front = true; call(o.id, 1); audio.rev(2); }, at(q, dt, o) { o.sq = Math.sin(world.time * 60) * 0.035; o.rot = -0.12 * inOut(q); o.x = o.hx - 14 * world.L.u * q; } });
  const pass = o => { for (const q of free(o, false)) if (Math.abs(q.x - o.x) < o.s * o.k * 0.5 && Math.abs(q.y - o.y) < o.s * o.k * 0.8) hop(q, 560); };
  const go = {
    // Out to the right, past the glass three times as big, and home from the left.
    ride(b) {
      const { L } = world, wave = o => { o.h = Math.abs(Math.sin(world.time * 13)) * 9 * L.u; };
      const race = (x0, x1, y, k, time, ease) => ({ time, start(o) { if (x0 !== null) { o.x = x0(); o.y = y(); o.k = k; } o.f = [o.x, o.y, o.k]; audio.rev(k); audio.skid(); }, at(q, dt, o) { const e = ease(q); o.x = mix(o.f[0], x1(), e); o.y = mix(o.f[1], y(), e); o.k = mix(o.f[2], k, e); o.rot = -0.05 + Math.sin(world.time * 24) * 0.03; wave(o); pass(o); world.pulse('dust', 0.06, () => sparks.smoke(o.x - o.s * o.k * 0.4, o.y + o.s * o.k * 0.4, 1, { size: 15 * L.u * o.k, spread: 0.1, ttl: 0.5 })); } });
      play(b, [rev(b), race(null, () => world.w + b.s * 1.4, () => b.hy, 1.2, 0.6, into), { time: 0.12, start: () => call(b.id, 1) },
        race(() => -b.s * 2.4, () => world.w + b.s * 2.4, () => L.floor - b.s * 1.05, 2.5, 1.15, k => k), { time: 0.1, start: () => world.shake(9) },
        race(() => -b.s, () => b.hx, () => b.hy, 1, 0.75, out), { time: 0.25, start(o) { o.h = 0; o.vsq = 6; o.front = false; audio.skid(); audio.tada(); }, at(q, dt, o) { o.rot = 0.12 * (1 - q); } }], true);
      board(b, 3);
    },
    // Loops all over the sky, with a trail of stars.
    air(b) {
      const { L } = world, cx = world.w / 2, cy = (L.top + L.floor) * 0.42, rx = world.w * 0.34, ry = (L.floor - L.top) * 0.27, a0 = Math.atan2((b.hy - cy) / ry, (b.hx - cx) / rx);
      play(b, [{ ...rev(b), end: () => audio.jet() }, { time: 3.4, at(q, dt, o) { const a = a0 + inOut(q) * ROUND * 2, w = Math.sin(q * 3.14), k = Math.min(1, w * 3), x = o.x; o.x = mix(b.hx, cx + Math.cos(a) * rx, k); o.y = mix(b.hy, cy + Math.sin(a) * ry, k); o.k = 1 + w * (0.55 + 0.75 * Math.max(0, Math.sin(a))); o.rot = clamp((o.x - x) / (dt || 0.016) / (900 * L.u), -0.35, 0.35); world.pulse('trail', 0.05, () => fx.stars(o.x, o.y, 1, 20 * L.u)); world.pulse('air', 0.3, () => world.sing(1, 0.6)); pass(o); } }], true);
      board(b, 2);
    },
    // Straight through the top of the page and down again.
    rocket(b) {
      const { L } = world, fire = o => { sparks.flame(o.x, o.y + o.s * o.k * 0.42, o.s * o.k * 0.34, 1); world.pulse('rsmoke', 0.05, () => sparks.smoke(o.x, o.y + o.s * o.k * 0.5, 2, { size: 24 * L.u, spread: 0.3 })); };
      play(b, [{ time: 0.95, start(o) { o.front = true; audio.rumble(); audio.ignite(0.5); }, at(q, dt, o) { o.x = o.hx + Math.sin(world.time * 90) * 4 * L.u * q; o.sq = -0.12 * q; fire(o); world.shake(5 * q); } },
        { time: 0.6, start() { audio.blast(); quake(1); world.sing(3); }, at(q, dt, o) { o.y = mix(o.hy, -o.s * 2.2, into(q)); o.k = 1 + q * 0.5; fire(o); } },
        { time: 0.55, start() { sparks.firework(world.w * 0.5, L.top + 40 * L.u, world.w * rand(0.3, 0.7), L.top + (L.floor - L.top) * 0.24, pick(['star', 'heart', 'ball']), world.small * 0.34); } },
        { time: 0.75, start(o) { o.x = o.hx; audio.plummet(0.7); }, at(q, dt, o) { o.y = mix(-o.s * 2.4, o.hy, into(q)); o.k = mix(2, 1, q); o.rot = Math.sin(q * 14) * 0.2 * (1 - q); }, end(o) { o.front = false; o.vsq = -10; audio.boom(); quake(1.2); sparks.smoke(o.x, o.y + o.s * 0.4, 8, { size: 26 * L.u, spread: 0.5 }); } }], true);
      board(b, 2);
    },
    // Hops at the glass, and it snows for a while.
    snow(b) { snow = 7; audio.jingle(); play(b, [...glass(), arc(() => b.hx, () => b.hy, { land: thump })]); },
    // Comes stamping closer and closer until it fills the screen.
    stomp(b) {
      const { L } = world, steps = [1.35, 1.8, 2.4, 3.1].map((k, i) => ({ time: 0.36, start(o) { o.front = true; cuts.ahead(o.id); o.f = [o.x, o.y, o.k]; audio.robot(); }, at(q, dt, o) { const g = Math.min(k, L.giant / o.s * 1.06); o.k = mix(o.f[2], g, q); o.x = mix(o.f[0], mix(o.hx, world.w / 2, (i + 1) / 4), q); o.y = mix(o.f[1], mix(o.hy, (L.top + L.floor) / 2, (i + 1) / 4), q) - Math.sin(q * 3.14) * 34 * L.u; o.rot = Math.sin(q * 3.14) * (i % 2 ? 0.2 : -0.2); }, end(o) { o.vsq = -7; audio.boom(); quake(0.7 + i * 0.2); world.sing(1); } }));
      play(b, [...steps, { time: 0.8, start(o) { call(o.id, 1); audio.roar(0.8); world.shake(22); world.smack(o.x, o.y, L.giant * 0.5); }, at(q, dt, o) { o.sq = Math.sin(q * 50) * 0.08; } }, arc(() => b.hx, () => b.hy, { time: 0.6, up: 160, spin: ROUND, land: thump })], true);
    },
  };
  const drive = b => { b.x = b.hx; b.y = b.hy; b.k = 1; b.rot = 0; (world.quiet ? tricks.flip : go[goOf(b.id)])(b); };

  // Two that are stuck side by side rub noses.
  function greet(b, o) {
    const d = Math.sign(o.x - b.x) || 1;
    for (const [q, s] of [[b, d], [o, -d]]) play(q, [{ time: 0.8, at(k, dt, a) { a.x = a.hx + s * Math.abs(Math.sin(k * 9.4)) * 15 * world.L.u; a.rot = s * Math.sin(k * 9.4) * 0.12; }, end(a) { a.rot = 0; } }], true);
    fx.hearts((b.x + o.x) / 2, Math.min(b.y, o.y) - b.s * 0.3, 9); call(b.id, 0.9); world.after(260, () => call(o.id, 0.9, 1.1)); audio.chime();
  }

  const turns = ['glass', 'flip', 'glass', 'around'];
  let turn = 0;
  // A finger touched somebody.
  function poke(b) {
    if (b.away || b.act) return;
    if (b.busy) { b.vsq = -6; if (b.h < 20) hop(b, 300); audio.boing(); world.sing(1); return; }
    world.sing(1);
    if (b.kind === 'treat') feed(b); else if (b.kind === 'toy') drive(b); else { tricks[turns[turn++ % turns.length]](b); call(b.id, 0.9); }
  }
  // Somebody has just been stuck on the page, or was put somewhere else.
  function arrive(b) {
    if (b.kind === 'treat') { feed(b); return; }
    if (b.kind === 'toy') { drive(b); return; }
    const o = near(b, 1, b.s * 1.05)[0];
    if (o) greet(b, o); else if (!list.some(q => q.kind === 'treat' && !q.away && !q.busy && !q.held && loves(b.id, q.id) && (feed(q), true))) hop(b, 520);
  }

  /* ---- in a finger, and out of it ---- */

  function grab(b, f) { b.run = null; b.busy = false; b.eaten = 0; b.held = f; b.front = true; b.alpha = 1; b.vsq = 6; b.dizzy = 0; cuts.ahead(b.id); audio.unstick(); f.vx = f.vy = 0; list.splice(list.indexOf(b), 1); list.push(b); }
  // Lets go. A slow hand sticks it there, a quick one throws it.
  function drop(b, f, { over = null, settle }) {
    b.held = null;
    const { L } = world, v = Math.hypot(f.vx, f.vy), y1 = L.floor - b.s * 0.3;
    if (v < 620 * L.u) { settle(b); return; }
    const c = Math.min(1, 2300 * L.u / v); let vx = f.vx * c, vy = f.vy * c, t = 0, bumps = 0;
    call(b.id, 1, 1.15); audio.whoosh(); world.sing(2);
    b.busy = true;
    b.run = dt => {
      t += dt; vy += 2100 * L.u * dt; b.x += vx * dt; b.y += vy * dt; b.rot += vx / (b.s * 1.1) * dt; b.k += (1.25 - b.k) * dt * 5;
      const r = b.s * 0.36, bump = (px, py) => { bumps++; b.vsq = -9; world.shake(9); audio.slap(); audio.boing(); world.smack(px, py, 60 * L.u); world.sing(1); };
      if (b.x < r || b.x > world.w - r) { b.x = clamp(b.x, r, world.w - r); vx *= -0.78; bump(b.x < world.w / 2 ? 0 : world.w, b.y); }
      if (b.y < r) { b.y = r; vy = Math.abs(vy) * 0.6; bump(b.x, 0); }
      if (b.y > y1) { b.y = y1; if (vy > 260 * L.u) bump(b.x, L.floor); vy *= -0.55; vx *= 0.7; }
      if (t > 0.18 && over && over(b)) return false;
      if (bumps > 3 || t > 2.4 || (t > 0.3 && Math.hypot(vx, vy) < 160 * L.u && b.y >= y1 - 2)) { b.dizzy = 2; b.run = null; b.busy = false; settle(b); }
      return false;
    };
  }

  /* ---- every moment ---- */

  function update(dt, beat) {
    const { L } = world, { u } = L, finger = world.finger();
    for (const b of [...list]) {
      b.vsq += (-230 * b.sq - 11 * b.vsq) * dt; b.sq = clamp(b.sq + b.vsq * dt, -0.36, 0.36);
      if (b.h > 0 || b.vh > 0) { b.vh -= 2100 * u * dt; b.h += b.vh * dt; if (b.h <= 0) { b.h = 0; if (b.vh < -300 * u) b.vsq = -5; b.vh = 0; } }
      b.mud = Math.max(0, b.mud - dt * 0.16); b.cool = Math.max(0, b.cool - dt); b.dizzy = Math.max(0, b.dizzy - dt);
      b.blink -= dt; if (b.blink < -0.12) b.blink = rand(1.4, 4.5);
      if (b.away) { b.away = Math.max(0, b.away - dt); if (!b.away) { b.x = b.hx; b.y = b.hy; b.k = 1; b.rot = 0; b.sq = -0.34; audio.pop(); fx.stars(b.x, b.y, 5, 30 * u); } }
      if (b.act) continue;
      if (b.held) {
        const f = b.held, k = 1 - Math.exp(-22 * dt); b.x += (f.x - b.x) * k; b.y += (f.y - b.s * 0.22 - b.y) * k; b.k += (1.3 - b.k) * k;
        b.rot += (clamp(f.vx / (1500 * u), -0.6, 0.6) - b.rot) * k; f.vx *= Math.exp(-6 * dt); f.vy *= Math.exp(-6 * dt); continue;
      }
      if (b.run) { const run = b.run; if (run(dt) && b.run === run) { b.run = null; b.busy = false; b.front = false; } continue; }
      if (Math.hypot(b.x - b.hx, b.y - b.hy) > 6 * u || Math.abs(b.k - 1) > 0.05) { goHome(b); continue; }
      b.x = b.hx; b.y = b.hy; b.k = 1; b.front = false; b.eaten = 0;
      // At home it sways with the music and leans toward a finger.
      const d = finger ? clamp((finger.x - b.x) / (180 * u), -1, 1) * Math.max(0, 1 - Math.hypot(finger.x - b.x, finger.y - b.y) / (260 * u)) : 0;
      b.lean += (d * 0.3 - b.lean) * Math.min(1, dt * 6);
      b.rot = b.lean + Math.sin(world.time * 1.9 + b.seed) * 0.035 * (world.quiet ? 0.5 : 1) + (beat === null ? 0 : Math.sin(beat * 3.14159 + b.seed) * 0.07);
    }
    next -= dt;
    if (next < 0 && !world.quiet) { next = rand(3.2, 5.4); const some = free(null, false).filter(b => !b.run); if (some.length) ambient(pick(some)); }
    if (snow > 0) { snow -= dt; if (flakes.length < 90) for (let i = 0; i < 2; i++) flakes.push({ x: rand(0, world.w), y: -10, v: rand(70, 190) * u, r: rand(3, 8) * u, a: rand(0, 6) }); }
    for (const f of flakes) { f.y += f.v * dt; f.x += Math.sin(world.time * 2 + f.a) * 26 * u * dt; }
    flakes = flakes.filter(f => f.y < world.h + 10);
  }
  // Now and then somebody does something without being asked.
  function ambient(b) {
    if (!world.idle()) return;
    if (b.kind === 'animal' && world.visit && Math.random() < 0.4 && world.visit(b)) return;
    if (b.kind === 'treat' && Math.random() < 0.6) feed(b); else hop(b, rand(380, 640));
  }

  function draw(g, b) {
    if (b.away || b.alpha <= 0) return;
    const { u } = world.L, breath = b.run || b.held ? 0 : Math.sin(world.time * 2.6 + b.seed) * 0.014, s = b.s * b.k, y = b.y - b.h;
    const how = { rot: b.rot, sx: 1 - (b.sq + breath) * 0.7, sy: 1 + b.sq + breath, alpha: b.alpha, flip: b.flip, lift: (3 + (b.k - 1) * 14) * u + b.h * 0.3, shades: Math.min(1, b.cool * 3), blink: b.blink < 0, look: [clamp(b.lean * 3, -1, 1), 0], mood: b.dizzy ? 'dizzy' : b.run || b.held || b.act ? 'laugh' : 'smile' };
    if (b.eaten > 0) {
      const w = s * 0.62; g.save(); g.beginPath(); const x0 = b.x - w + w * 2 * b.eaten; g.moveTo(b.x + w, y - w); g.lineTo(x0, y - w);
      for (let i = 0; i < 6; i++) g.arc(x0, y - w + (i + 0.5) * w / 3, w / 6, -1.571, 1.571); g.lineTo(b.x + w, y + w); g.closePath(); g.clip(); cuts.draw(g, b.id, b.x, y, s, how); g.restore(); return;
    }
    cuts.draw(g, b.id, b.x, y, s, how);
    if (b.mud > 0) { g.save(); g.globalAlpha = Math.min(1, b.mud * 3); g.translate(b.x, y); g.rotate(b.rot); g.fillStyle = '#7d5230'; for (let i = 0; i < 9; i++) { const a = b.seed + i * 2.4, d = (0.1 + (i * 0.37) % 0.26) * s; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d + s * 0.06, s * (0.05 + (i % 3) * 0.022), s * (0.045 + (i % 2) * 0.03), a, 0, 6.3); g.fill(); } g.restore(); }
  }

  const self = {
    list, tricks, add, remove, fit, play, arc, wait, glass, goHome, thump, near, free, hop, quake, poke, arrive, feed, drive, greet, grab, drop, draw, update, call, hear, flies,
    get crowd() { return crowd; },
    // Whoever is at a point; those on top first.
    at(x, y, reach = 0.46) { let best = null; for (const b of list) if (!b.away && b.alpha > 0.3 && Math.hypot(b.x - x, b.y - b.h - y) < b.s * Math.max(0.9, b.k) * reach) if (!best || b.front >= best.front) best = b; return best; },
    drawPage(g) { for (const b of list) if (!b.front && !b.act) draw(g, b); },
    drawFront(g) { for (const b of list.filter(q => q.front && !q.act).sort((p, q) => p.k - q.k)) draw(g, b); if (flakes.length) { g.fillStyle = '#ffffff'; for (const f of flakes) { g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill(); } } },
    clear() { list.length = 0; flakes = []; snow = 0; },
  };
  return self;
}
