// The theatre of silly faces. A blank head lands on the stage; the animals in
// the front row throw eyes, noses, mouths and hats at it. As soon as it is whole
// it comes alive, and does something as big as the screen (acts.js). After three
// faces the animals want one too (party.js), and the next theatre opens.
//
//   load -> enter -> dress -> wake -> act -> hang -> enter ... -> party -> close
//
// At any time the face is rubber: every bit of it can be pulled.

import { quietMotion } from '../../engine/calm.js';
import { createPictures } from '../../engine/cutouts.js';
import { tapPlaceEnabled } from '../../engine/drag.js';
import { createFx } from '../../engine/fx.js';
import { cycler, pick, randFloat as rand, shuffle } from '../../engine/rand.js';
import { createSparks } from '../../engine/sparks.js';
import { rasterize } from '../../engine/storybook.js';
import { createAct, nextAct } from './acts.js';
import { beams, curtainArt, drawFrame, drawPoster, footlights, theatreArt } from './art.js';
import { choose, LEVELS, needs, nextFan, nextHead, SHOWS, wholeFace } from './cast.js';
import { createCrowd } from './crowd.js';
import { createFace, portrait } from './face.js';
import { measure } from './layout.js';
import { createParty } from './party.js';
import { drawPart, feeling, PART } from './parts.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const nextShow = cycler(SHOWS), nextWay = cycler(['drop', 'roll', 'trap']);
const SOUND = { eyes: 'squeak', nose: 'honk', mouth: 'raspberry', hat: 'boing', extra: 'pop' };
const LAUGHS = { 'boy-laugh-': 5, 'baby-laugh-': 7, 'baby-delight-': 3, 'baby-sneeze-': 2 };
const clip = (prefix, i) => `assets/audio/playhouse/${prefix}${i}.mp3`;

// `book` is the child's saved face and the last faces of the show (faces.js).
export function openShow(ctx, book) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'fc';
  const canvas = document.createElement('canvas');
  canvas.className = 'fc-play';
  root.append(canvas);
  stage.append(root);
  const g = canvas.getContext('2d');

  let alive = true, visit = 0, state = 'load', t = 0, level = 1, jolt = 0, patience = 0, lastComfort = -99;
  let round = null, face = null, act = null, party = null, left = [], poster = null, flyers = [], swap = 0, slips = 0, way = 'drop', from = null, wish = {}, curtain = 1, wantCurtain = 1, glow = 0, wrongs = 0, doing = null;
  const timers = new Set(), pulses = new Map(), fingers = new Map();
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); };

  const world = {
    w: stage.clientWidth, h: stage.clientHeight, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion(),
    font: getComputedStyle(document.body).fontFamily || 'sans-serif', audio, L: null,
    // Something that only happens if the same round is still going on.
    after(ms, fn) { const mine = visit; later(ms, () => { if (mine === visit) fn(); }); },
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    pulse(key, gap, fn) { if (world.time - (pulses.get(key) ?? -99) < gap) return; pulses.set(key, world.time); fn(); },
    raster(def, k) { return rasterize(def, Math.min(k, 1600 / Math.max(def.vb[2], def.vb[3]))); },
    finger: () => [...fingers.values()].pop() || null,
  };
  const fx = world.fx = createFx(root);
  const sparks = world.sparks = createSparks(world);
  const crowd = createCrowd(world);
  let pictures = createPictures(world);
  for (const [prefix, n] of Object.entries(LAUGHS)) for (let i = 1; i <= n; i++) audio.load(`ph:${clip(prefix, i)}`, clip(prefix, i));

  function enter(next) { state = next; t = 0; patience = 0; root.dataset.state = next; crowd.row.forEach(o => { o.hint = false; }); }
  // A child's recorded laugh or sneeze, as high or low as this face speaks.
  function sample(prefix, n, who) { return audio.playVoice(`ph:${clip(prefix, 1 + Math.floor(Math.random() * n))}`, { channel: 'face', volume: 0.9, rate: 2 ** (who.head.voice.up / 15) * rand(0.95, 1.06) }); }
  function laugh(who) {
    who.laugh(1.1);
    if (who.head.voice.robot) audio.robot();
    const [prefix, n] = pick(Object.entries(LAUGHS).slice(0, 3));
    if (!sample(prefix, n, who)) audio.giggle();
  }
  const call = fan => { if (!fan.sound || !audio.playVoice(fan.voiceKey, { channel: 'animal', volume: 0.75 })) audio.giggle(); };
  const api = { get face() { return face; }, crowd, laugh, sample, call, photo: () => { audio.tada(); celebrate.big(); } };

  /* ---- getting ready ---- */

  function size() {
    world.w = stage.clientWidth; world.h = stage.clientHeight;
    world.small = Math.min(world.w, world.h);
    canvas.width = Math.floor(world.w * world.dpr); canvas.height = Math.floor(world.h * world.dpr);
    const pad = getComputedStyle(root), px = side => parseFloat(pad[`padding${side}`]) || 0;
    world.L = measure(world.w, world.h, { top: px('Top'), bottom: px('Bottom'), left: px('Left'), right: px('Right') });
  }
  const outgrown = () => stage.clientWidth && (stage.clientWidth !== world.w || stage.clientHeight !== world.h);

  async function hang(show) {
    const [back, cloth] = await Promise.all([world.raster(theatreArt(show, world.L), world.dpr), world.raster(curtainArt(show, world.L), world.dpr * 0.8)]);
    return { show, back, cloth };
  }
  async function cast(n, keep = []) {
    const list = keep.slice(0, n);
    for (let i = 0; list.length < n && i < 40; i++) { const f = nextFan(); if (!list.includes(f)) list.push(f); }
    const got = await Promise.all(list.map(f => { if (f.sound) audio.load(f.voiceKey, f.sound); return pictures.get(f); }));
    return { fans: list, got };
  }
  function seat({ fans, got }) { crowd.seat(fans); crowd.row.forEach((o, i) => { o.pic = got[i]; }); }

  // `star` is a face that is already there: the one the child made last.
  async function begin({ show = null, star = null, faces = [], fans = [] } = {}) {
    const mine = ++visit;
    enter('load'); wantCurtain = 1;
    act = party = face = poster = null; flyers = []; sparks.clear();
    const [scene, people] = await Promise.all([hang(show || (round ? nextShow() : pick(SHOWS))), cast(LEVELS[difficulty()].choices, fans)]);
    if (!alive || mine !== visit) return;
    world.show = scene.show;
    round = { ...scene, i: faces.length, faces: faces.slice(), frames: faces.map(frameOf), star };
    crowd.leave(); seat(people);
    wantCurtain = 0;
    audio.whoosh();
    nextFace(star);
  }
  const frameOf = saved => ({ art: portrait(world, saved, world.L.frames[0].s * world.dpr), jolt: 0 });

  /* ---- a head and nothing on it ---- */

  function nextFace(star = null) {
    level = difficulty();
    root.dataset.round = Number(root.dataset.round || 0) + 1; root.dataset.level = level;
    const copy = LEVELS[level].copy && !star;
    face = createFace(world, star || { base: wish.base || nextHead() });
    wish.base = null;
    poster = null; swap = 0; slips = 0; flyers = []; wrongs = 0;
    left = needs(level).filter(k => !face.has(k) && !(star && (k === 'hat' || k === 'extra')));
    if (copy) { const want = wholeFace(left, face.base); poster = { want: new Map(want.parts.map(p => [PART.get(p.id).kind, PART.get(p.id)])), art: portrait(world, want, world.L.poster.h * world.dpr), k: 0, jolt: 0 }; }
    Object.assign(face, copy ? world.L.beside : world.L.head);
    face.home = { x: face.x, y: face.y, s: face.s };
    face.holes = { kinds: left, now: LEVELS[level].mixed && copy ? 'all' : left[0] };
    root.dataset.head = face.base;
    way = nextWay();
    enter('enter');
    if (way === 'drop') audio.plummet(0.42); else if (way === 'roll') audio.rumble(); else audio.spring(4);
  }
  function moveIn() {
    const { x, y, s } = face.home, { L } = world;
    if (way === 'drop') {
      const k = Math.min(1, t / 0.42); face.y = mix(-160 * s, y, k * k); face.arms = 1; face.stretch = -0.2 * (1 - k);
      if (k >= 1) land(11);
    } else if (way === 'roll') {
      const k = Math.min(1, t / 0.62), e = 1 - (1 - k) ** 2; face.x = mix(-130 * s, x, e); face.rot = mix(-9.42, 0, e); face.limbs = clamp((k - 0.8) * 5, 0, 1); face.y = y + (1 - face.limbs) * 34 * s;
      if (k >= 1) land(7);
    } else {
      const k = Math.min(1, t / 0.5); face.y = mix(L.floor + 170 * s, y, Math.sin(k * 1.9) / Math.sin(1.9)); face.arms = 1; face.stretch = -0.16 * (1 - k);
      if (k >= 1) land(8);
    }
  }
  function land(k) {
    Object.assign(face, { x: face.home.x, y: face.home.y, rot: 0, stretch: 0, arms: 0, limbs: 1 });
    face.jelly(k); audio.boing(); audio.thud(); world.shake(k); crowd.cheer(0.7);
    sparks.smoke(face.x, world.L.floor, 5, { spread: 0.4, size: world.small * 0.06, ttl: 0.7, tint: 'dust' });
    if (!left.length) { wake(); return; }
    enter('dress');
    serve(true);
  }

  /* ---- the front row throws ---- */

  function serve(first = false) {
    const { mixed } = LEVELS[level], choices = crowd.row.length, now = left[0];
    let parts;
    if (poster && mixed) {
      // Two that belong and two that do not, of any kind that is still missing.
      const good = shuffle(left).slice(0, 2).map(k => poster.want.get(k)), other = [];
      for (let i = 0; other.length < choices - good.length && i < 40; i++) { const p = choose(pick(left), 1)[0]; if (poster.want.get(p.kind) !== p && !other.includes(p)) other.push(p); }
      parts = shuffle([...good, ...other]);
    } else parts = choose(now, choices, poster ? poster.want.get(now) : null);
    crowd.serve(parts);
    crowd.row.forEach(o => { o.right = !poster || poster.want.get(o.part.kind) === o.part; if (!first) crowd.jump(o, 0.6); });
    swap = 0; patience = 0; wrongs = 0;
    face.holes.now = poster && mixed ? 'all' : now;
    root.dataset.kind = now;
  }
  // `at` is where on the face it was dropped, in face units.
  function fling(o, at = null, x0 = null, y0 = null) {
    if (!o.part || state !== 'dress') return;
    const [x, y] = x0 == null ? crowd.at(o) : [x0, y0], part = o.part, fit = o.right;
    o.part = null; o.hint = false; patience = 0;
    crowd.jump(o, 1); audio.whoosh(); audio.spring(crowd.row.indexOf(o) * 3);
    flyers.push({ part, x, y, x0: x, y0: y, t: 0, dur: x0 == null ? 0.36 : 0.16, high: x0 == null ? 0.13 : 0.03, rot: 0, spin: rand(0.8, 1.4) * (Math.random() < 0.5 ? -1 : 1) * (x0 == null ? 9.42 : 0), size: o.place.r * 1.5, seat: o, fit, at: !poster && at ? at : part.at });
  }
  function moveFlyers(dt) {
    for (const f of flyers) {
      f.t += dt;
      const k = Math.min(1, f.t / f.dur), goal = f.back ? [f.seat.place.x, f.seat.place.y + 30 * world.L.u] : face.toScreen(...f.at);
      f.x = mix(f.x0, goal[0], k); f.y = mix(f.y0, goal[1], k) - Math.sin(k * 3.1416) * world.h * f.high; f.rot = f.spin * (1 - k);
      f.now = mix(f.size, f.back ? f.seat.place.r * 1.5 : Math.min(f.part.w, 130) * face.s, k);
      if (k < 1) continue;
      f.over = true;
      if (f.back) { audio.slap(); crowd.wear(f.seat, f.part.id); fx.burst(f.x, f.y, '#ffffff', 30 * world.L.u, 9); crowd.row.forEach(o => { if (o !== f.seat) crowd.jump(o, 0.5); }); } else hit(f);
    }
    flyers = flyers.filter(f => !f.over);
  }
  // Smack.
  function hit(f) {
    const [u, v] = f.at, { part } = f, [x, y] = face.toScreen(u, v);
    const old = face.stick(part.id, u, v), side = Math.sign(f.x0 - f.x) || 1;
    audio.slap(); world.shake(9); face.knock(u, v, -side * 0.8, part.kind === 'hat' ? 0.9 : 0.15, 1);
    fx.burst(x, y, '#ffffff', 44 * world.L.u, 12); fx.stars(x, y, 8, 50 * world.L.u);
    face.pop = part.kind === 'eyes' ? 1.3 : Math.max(face.pop, 0.7);
    crowd.rock(0.8);
    if (old) {
      // The one that sat there is knocked off, right onto somebody's own nose.
      const o = pick(crowd.row), at = face.toScreen(old.x, old.y);
      flyers.push({ part: PART.get(old.id), back: true, seat: o, x: at[0], y: at[1], x0: at[0], y0: at[1], t: 0, dur: 0.5, high: 0.2, rot: 0, spin: 12, size: PART.get(old.id).w * face.s, at: [0, 0] });
    }
    if (f.fit) right(part); else wrong(f);
  }
  function right(part) {
    left = left.filter(k => k !== part.kind);
    if (poster) { recordOutcome(true, `part:${part.kind}`); poster.jolt = 1; audio.sparkle(); }
    if (part.kind === 'mouth' && face.has('mouth')) laugh(face); else if (part.kind === 'nose') { audio.honk(); face.chat(0.3); } else if (part.kind === 'eyes') { audio.squeak(); face.laugh(0.4); } else { audio.boing(); face.laugh(0.6); }
    if (left.length) { swap = poster ? 0.75 : 1; return; }
    face.holes = null; crowd.row.forEach(o => { o.part = null; });
    world.after(poster ? 350 : 520, () => { if (state === 'dress') wake(); });
  }
  // Not that one: it tastes funny, and is blown back at whoever threw it.
  function wrong(f) {
    const mine = face.parts[face.parts.length - 1], { seat: o } = f;
    if (!slips++) recordOutcome(false, `part:${f.part.kind}`);
    wrongs++;
    face.red = 0.4; audio.babble(); poster.jolt = 1;
    world.after(560, () => {
      if (state !== 'dress') return;
      const [x, y] = face.toScreen(mine.x, mine.y);
      face.remove(mine); face.red = 0; face.jelly(9); face.wide = 1.4; world.after(260, () => { face.wide = 0; });
      audio.raspberry(0.4); audio.whoosh(); world.shake(7);
      flyers.push({ part: f.part, back: true, seat: o, x, y, x0: x, y0: y, t: 0, dur: 0.42, high: 0.12, rot: 0, spin: 14, size: f.part.w * face.s, at: [0, 0] });
      if (world.time - lastComfort > 9) { lastComfort = world.time; later(900, () => speech.encourage()); }
      if (wrongs > 1) help();
      if (!crowd.row.some(q => q.part && q.right)) serve();
    });
  }

  /* ---- alive ---- */

  function wake() {
    const [x, y] = [face.x, face.y];
    root.dataset.made = Number(root.dataset.made || 0) + 1;
    if (!poster && !round.star) recordOutcome(true, 'face');
    enter('wake'); poster = null; crowd.clear(); face.holes = null;
    audio.tada(); laugh(face); face.arms = 1; face.pop = 1.2; world.shake(12); glow = 1;
    sparks.burst(x, y, pick(['heart', 'star', 'rings']), world.small * 0.55, world.small * 0.017); fx.stars(x, y, 20, world.small * 0.4);
    speech.praise({ quick: true }); crowd.cheer(1.1);
  }
  function startAct() {
    const { L } = world;
    // Whoever stood beside the poster now has the stage to itself.
    Object.assign(face, L.head, { rot: 0, stretch: 0, arms: 0, wide: 0, pop: 0, step: 0 });
    face.home = { ...L.head };
    doing = wish.act || nextAct(); wish.act = null;
    act = createAct(doing, world, { ...api, face });
    enter('act');
  }
  function endAct() {
    if (act && act.stop) act.stop();
    act = null;
    Object.assign(face, { ...face.home, rot: 0, stretch: 0, wide: 0, red: 0, bulge: 0, glass: 0, limbs: 1, alpha: 1, look: null });
    face.parts.forEach(p => { p.gone = false; p.big = 1; p.rot = 0; p.move = null; });
    const saved = face.save();
    if (!round.star) book.keep(saved);
    from = { x: face.x, y: face.y, s: face.s, f: frameOf(saved), saved };
    enter('hang'); audio.whoosh(); face.arms = 1;
  }
  function moveOut() {
    const k = Math.min(1, t / 0.55), f = world.L.frames[Math.min(2, round.i)], e = ease(k);
    face.x = mix(from.x, f.x, e); face.y = mix(from.y, f.y, e) - Math.sin(k * 3.1416) * world.h * 0.05; face.s = mix(from.s, f.s / 290, e); face.rot = 6.2832 * e; face.limbs = 1 - e;
    if (k < 1) return;
    face = null; round.star = null;
    round.faces.push(from.saved); round.frames.push({ ...from.f, jolt: 1 }); round.i++;
    audio.bell(5 + round.i * 2); fx.stars(f.x, f.y, 10, 40);
    if (round.i >= 3) startParty(); else nextFace();
  }
  async function startParty() {
    const mine = visit;
    enter('load'); crowd.leave();
    const { fans, got } = await cast(5, crowd.row.map(o => o.fan));
    if (!alive || mine !== visit) return;
    party = createParty(world, fans.map((fan, i) => ({ fan, pic: got[i] })).filter(o => o.pic), round.faces, api);
    enter('party'); audio.toot();
  }
  function closeShow() {
    enter('close'); wantCurtain = 1; audio.whoosh();
    root.dataset.shows = Number(root.dataset.shows || 0) + 1;
    later(700, () => { if (state === 'close') { pictures.clear(); begin({}); } });
  }

  function help() {
    if (state === 'dress') {
      const good = crowd.row.filter(o => o.part && o.right);
      good.forEach(o => { o.hint = true; crowd.jump(o, 0.8); });
      if (good.length) audio.pluck(4);
      if (poster) poster.jolt = 1;
    } else if (state === 'act' && act) act.help(); else if (state === 'party' && party) party.help();
  }

  /* ---- fingers ---- */

  const spot = ev => { const b = canvas.getBoundingClientRect(); return [(ev.clientX - b.left) * world.w / b.width, (ev.clientY - b.top) * world.h / b.height]; };
  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    const f = { x, y, x0: x, y0: y, at: performance.now(), creak: 0 };
    fingers.set(ev.pointerId, f);
    patience = 0;
    if (state === 'party' && party) { party.down(x, y); return; }
    if (state === 'act' && act && act.down(f)) { f.act = act; return; }
    if (state === 'dress') {
      const o = crowd.find(x, y);
      if (o) {
        crowd.jump(o, 0.45);
        if (o.part && o.bubble > 0.3) { f.seat = o; f.part = o.part; audio.pop(); } else { call(o.fan); o.worn.forEach(q => { q.react = 1; }); }
        return;
      }
      if (poster && Math.abs(x - world.L.poster.x) < world.L.poster.w * 0.6 && Math.abs(y - world.L.poster.y) < world.L.poster.h * 0.6) { poster.jolt = 1; audio.pluck(3); help(); return; }
    }
    if (face && state !== 'hang' && state !== 'enter' && face.covers(x, y, 24)) { hold(f, x, y); return; }
    const i = world.L.frames.findIndex(o => Math.abs(o.x - x) < o.s * 0.6 && Math.abs(o.y - y) < o.s * 0.6);
    if (i >= 0 && round && round.frames[i]) { round.frames[i].jolt = 1; const who = createFace(world, round.faces[i]); laugh(who); fx.stars(x, y, 8, 30); return; }
    const o = crowd.find(x, y);
    if (o) { crowd.jump(o); call(o.fan); return; }
    // Anywhere else: confetti, and everybody looks.
    world.pulse('spot', 0.05, () => { audio.pluck(Math.floor(rand(0, 9))); fx.burst(x, y, pick(['#ffd54a', '#ff8fc4', '#62d9d0', '#ffffff']), 30 * world.L.u, 10); fx.stars(x, y, 4, 30); crowd.rock(0.4); if (face) face.pop = Math.max(face.pop, 0.4); });
  }
  // Taking hold of the rubber.
  function hold(f, x, y) {
    f.grip = face.grab(x, y); f.face = face;
    const p = face.partAt(x, y);
    face.knock(...face.toFace(x, y), 0, 0.4, 0.4);
    if (p && !p.gone) { face.react(p); audio[SOUND[PART.get(p.id).kind]](); } else { const { poke } = face.head.voice; audio[poke](); }
    if (face.has('mouth')) face.chat(0.3);
  }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    [f.x, f.y] = spot(ev);
    if (f.act) { if (f.act === act) act.move(f); return; }
    if (f.grip && f.face === face) {
      face.pull(f.grip, f.x, f.y);
      const step = Math.floor(face.pulled / 17);
      if (step > f.creak) audio.strain(step * 3);
      f.creak = step;
    } else if (f.seat && f.seat.part === f.part && Math.hypot(f.x - f.x0, f.y - f.y0) > 14) { if (!f.drag) { f.drag = true; audio.boing(); } f.seat.held = true; }
  }
  function up(ev) {
    const f = fingers.get(ev.pointerId);
    fingers.delete(ev.pointerId);
    if (!f) return;
    if (f.act) { f.act.up(f); return; }
    if (f.grip) {
      if (f.face !== face || !face) return;
      const d = face.letGo(f.grip);
      if (d > 20) { audio.twang(); fx.stars(f.x, f.y, 6, 30); }
      if (d > 48) { laugh(face); world.shake(d / 14); crowd.cheer(0.7); face.pop = 1; }
      return;
    }
    const o = f.seat;
    if (!o) return;
    o.held = false;
    if (o.part !== f.part || state !== 'dress' || ev.type === 'pointercancel') return;
    if (f.drag) {
      if (face.covers(f.x, f.y, 34)) { const [a, b] = face.toFace(f.x, f.y); fling(o, [clamp(a, 0, 200), clamp(b, -20, 215)], f.x, f.y); } else { o.bubble = 0.2; audio.pop(); }
    } else if (tapPlaceEnabled()) fling(o); else { o.rock = 1; o.hint = true; crowd.jump(o); audio.boing(); later(900, () => { o.hint = false; }); }
  }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  for (const e of ['pointerup', 'pointercancel']) canvas.addEventListener(e, up);

  /* ---- every frame ---- */

  function update(dt) {
    world.time += dt; t += dt; patience += dt;
    curtain += clamp(wantCurtain - curtain, -dt * 1.9, dt * 1.9);
    glow += ((state === 'act' || state === 'wake' ? 1 : 0.35) - glow) * (1 - Math.exp(-4 * dt));
    if (poster) { poster.k = Math.min(1, poster.k + dt * 2.4); poster.jolt = Math.max(0, poster.jolt - dt * 1.8); }
    if (round) round.frames.forEach(f => { f.jolt = Math.max(0, f.jolt - dt * 1.6); });
    if (state === 'enter' && curtain < 0.6) moveIn(); else if (state === 'enter') t = 0;
    if (state === 'hang') moveOut();
    if (state === 'wake') { if (face) { face.step += dt * 16; face.rot = Math.sin(t * 13) * 0.07; } if (t > 1.15) startAct(); }
    if (state === 'act' && act) { act.update(dt); root.dataset.act = `${doing}:${act.state}`; if (act.done) endAct(); }
    if (state === 'party' && party) { party.update(dt); if (party.done) { party = null; closeShow(); } }
    if (state === 'dress') {
      if (swap > 0 && (swap -= dt) <= 0 && left.length) serve();
      if (patience > 6) { patience = 1; help(); }
    }
    crowd.update(dt); moveFlyers(dt); sparks.update(dt);
    if (face) { if (state !== 'act') { const f = world.finger(); face.look = f && !f.grip ? [f.x, f.y] : flyers.length ? [flyers[0].x, flyers[0].y] : null; } face.update(dt); }
    jolt *= Math.exp(-7 * dt);
  }
  function draw() {
    const { w, h, L, dpr } = world, { u } = L;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!round) { g.fillStyle = '#3b2553'; g.fillRect(0, 0, w, h); return; }
    const { show } = round, k = 1 - curtain;
    g.save();
    if (jolt > 0.4) g.translate(Math.sin(world.time * 71) * jolt * 0.5, Math.cos(world.time * 57) * jolt * 0.5);
    g.drawImage(round.back.canvas, 0, 0, w, h);
    const cx = party ? w / 2 : L.head.x, cy = party ? h * 0.45 : L.head.y;
    g.save(); g.beginPath(); g.rect(0, L.pad.top + 24 * u, w, L.floor - (L.tall ? 34 : 46) * u - L.pad.top - 24 * u); g.clip(); beams(g, show, cx, cy, w + h, world.time * (0.1 + glow * 0.25), 0.4 + glow * 0.9); g.restore();
    L.frames.forEach((f, i) => { const q = round.frames[i]; drawFrame(g, L, f, q && q.art, q ? q.jolt : 0, world.time); });
    if (act) act.under(g);
    const near = act && act.dim ? act.dim() : 0;
    // Seen through the glass, a face is in front of everybody.
    if (near) { crowd.draw(g); g.fillStyle = `rgba(28, 12, 52, ${0.5 * near})`; g.fillRect(-40, -40, w + 80, h + 80); }
    if (face && face.alpha > 0 && state !== 'load') {
      g.fillStyle = 'rgba(40, 20, 60, 0.2)';
      if (state !== 'hang' && face.limbs > 0.5 && !face.glass) { g.beginPath(); g.ellipse(face.x, L.floor + 5 * u, 62 * face.s, 8 * face.s, 0, 0, 7); g.fill(); }
      const trap = state === 'enter' && way === 'trap';
      if (trap) { g.save(); g.beginPath(); g.rect(0, -h, w, h + L.floor + 12 * u); g.clip(); }
      if (!(state === 'enter' && curtain >= 0.6)) face.draw(g);
      if (trap) g.restore();
    }
    if (!near) footlights(g, L, show, (i, n) => state === 'act' || state === 'party' ? 0.6 + 0.4 * Math.sin(world.time * 9 - i * 1.4) : i / n < 0 ? 0 : 0.55 + 0.25 * Math.sin(world.time * 2 + i));
    if (party) party.draw(g);
    if (!near) crowd.draw(g);
    if (poster) drawPoster(g, L, poster.art, ease(poster.k), poster.jolt, world.time);
    for (const f of flyers) drawPart(g, f.part, f.x, f.y, f.now || f.size, feeling({ t: world.time, look: [Math.cos(f.rot), Math.sin(f.rot)], pop: f.part.kind === 'eyes' ? 0.4 : 0 }), f.rot);
    for (const f of fingers.values()) if (f.drag && f.seat.held && f.seat.part === f.part) drawPart(g, f.part, f.x, f.y - 18 * u, Math.min(f.part.w, 130) * (face ? face.s : 1.4), feeling({ t: world.time, look: [0, -1] }), Math.sin(world.time * 14) * 0.12);
    if (act) act.over(g);
    sparks.drawSmoke(g); sparks.drawSparks(g);
    if (party) party.over(g);
    if (curtain > 0.001) {
      const c = round.cloth, half = w / 2 + 14 * u, wide = half * (0.12 + 0.88 * curtain), off = -half * 0.14 * k * (curtain < 0.12 ? 1 + (0.12 - curtain) * 8 : 1), sway = Math.sin(world.time * 6) * 4 * u * k;
      g.drawImage(c.canvas, off + sway, -6, wide, h + 12);
      g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(c.canvas, off + sway, -6, wide, h + 12); g.restore();
    }
    g.restore();
  }
  let last = performance.now(), frame = 0;
  function tick(now) {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (world.L) { update(dt); draw(); }
  }

  // Turned to the other side: the same faces, in a theatre of the new shape.
  let resizing = 0;
  function resized() {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (!alive || !outgrown()) return;
      const before = round, half = face && !['load', 'hang'].includes(state) ? face.save() : null;
      if (act && act.stop) act.stop();
      size(); fx.resize(); pictures = createPictures(world);
      if (!before) { begin({ star: book.star() }); return; }
      curtain = 1;
      begin({ show: before.show, faces: before.faces.slice(0, 2), fans: crowd.row.map(o => o.fan), star: half && ['eyes', 'nose', 'mouth'].some(k => half.parts.some(p => PART.get(p.id).kind === k)) ? half : null });
    }, 180);
  }
  // A bar of the browser that slides away is no reason to start again.
  const watch = new ResizeObserver(() => { if (stage.clientWidth === world.w && Math.abs(stage.clientHeight - world.h) < world.h * 0.16 && state !== 'load') { later(4000, () => { if (outgrown()) resized(); }); return; } if (outgrown()) resized(); });

  size();
  watch.observe(stage);
  begin({ star: book.star() });
  frame = requestAnimationFrame(tick);
  setReprompt(() => help());

  // For the browser tests: what is on the screen, and a way to choose it.
  root.look = () => ({
    state, level, act: act ? { ...act.look(), kind: doing } : null, face: face ? { ...face.save(), x: face.x, y: face.y, s: face.s } : null,
    left: left.slice(), seats: crowd.row.map(o => { const [x, y] = crowd.at(o); return { id: o.fan.id, part: o.part && o.bubble > 0.9 ? o.part.id : null, right: !!o.right, x, y }; }),
    want: poster ? [...poster.want.values()].map(p => p.id) : null, faces: round ? round.faces.length : 0, party: party ? party.look() : null, show: round ? round.show.id : null, busy: flyers.length,
  });
  root.play = ({ base, act: kind, show, faces, party: now }) => {
    wish = { base, act: kind };
    const list = faces || (now ? [0, 1, 2].map(() => wholeFace(['eyes', 'nose', 'mouth', pick(['hat', 'extra'])])) : []);
    return begin({ show: SHOWS.find(s => s.id === show) || null, faces: list.slice(0, 2), star: list[2] || null });
  };
  root.next = kind => { wish.act = kind; };

  return () => {
    alive = false; visit++;
    if (act && act.stop) act.stop();
    cancelAnimationFrame(frame); clearTimeout(resizing); watch.disconnect();
    timers.forEach(clearTimeout); timers.clear();
    fx.stop(); pictures.clear(); root.remove();
  };
}
