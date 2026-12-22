// A water park where every letter, number, shape and animal is a slide. A finger
// pulls an animal in a swim ring along it, and the water shoots in behind them.
// When the slide is whole everybody races through it (rush.js), something as big
// as the screen happens to it (acts.js), and it plops into the pool as a toy with
// a face. After three of them, or a whole name, the pool runs over (party.js).
//
//   load -> trace -> whole -> rush -> act -> toy -> trace ... -> party -> load

import { createBand } from '../../engine/audio/band.js';
import { quietMotion } from '../../engine/calm.js';
import { createPictures, put } from '../../engine/cutouts.js';
import { createFx } from '../../engine/fx.js';
import { cycler, pick, randFloat as rand } from '../../engine/rand.js';
import { createSparks } from '../../engine/sparks.js';
import { rasterize, still } from '../../engine/storybook.js';
import { createAct } from './acts.js';
import { parkArt, SNACKS } from './art.js';
import { ACTS, company, DIVERS, LEVELS, PARKS, RINGS } from './cast.js';
import { measure } from './layout.js';
import { createParty } from './party.js';
import { along, layPath, nearest } from './path.js';
import { createRider, drawRider, G, spread, swim, toss } from './rider.js';
import { createRush } from './rush.js';
import { createSlide, INK } from './slide.js';
import { createToy } from './toy.js';
import { nextPathPoint, START, TOLERANCE, TRAVEL } from './follow.js';
import { createWater } from './water.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const nextPark = cycler(PARKS), nextDiver = cycler(DIVERS);
const PEOPLE = 11, TOYS = 3;
const ROW = [0, 0, 0, 2, 4, 4, 2, 4, 5, 7, 12, 12, 12, 7, 7, 7, 4, 4, 4, 0, 0, 0, 7, 5, 4, 2, 0];

// `book` says what to trace (sets.js) and `width` how far a finger may stray.
export function openPark(ctx, book, width) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'tz';
  const canvas = document.createElement('canvas');
  canvas.className = 'tz-play';
  root.append(canvas);
  stage.append(root);
  const g = canvas.getContext('2d');

  let alive = true, visit = 0, state = 'load', t = 0, level = 1, jolt = 0, patience = 0;
  let park = null, scene = null, snack = null, people = [], swimmers = [], floats = [], toys = [], flat = [], snacks = [], divers = [], deep = new Map();
  let item = null, art = null, laid = null, slide = null, up = 0, vup = 0, ride = null, demo = null, rush = null, act = null, party = null, birth = null;
  let tune = 0, colors = 0, pokes = 0, recent = [], propped = 1, wish = {}, veil = 1, wantVeil = 1, speed = 0;
  const timers = new Set(), pulses = new Map(), fingers = new Map();
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); };

  const world = {
    w: 1, h: 1, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion(),
    font: getComputedStyle(document.body).fontFamily || 'sans-serif', audio, L: null,
    after(ms, fn) { const mine = visit; later(ms, () => { if (mine === visit) fn(); }); },
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    pulse(key, gap, fn) { if (world.time - (pulses.get(key) ?? -99) < gap) return; pulses.set(key, world.time); fn(); },
    raster(def, k) { return rasterize(def, Math.min(k, 1800 / Math.max(def.vb[2], def.vb[3]))); },
    finger: () => [...fingers.values()].pop() || null,
  };
  const band = world.band = createBand(), flow = audio.stream();
  const fx = world.fx = createFx(root), sparks = world.sparks = createSparks(world), water = world.water = createWater(world);
  let pictures = createPictures(world);
  band.warm(['xylo', 'kick', 'snare', 'hat', 'clap', 'shaker', 'tom', 'crash', 'tuba', 'guitar', 'piano', 'trumpet', 'accordion']);

  function enter(next) { state = next; t = 0; patience = 0; root.dataset.state = next; }

  /* ---- sounds ---- */

  const word = (it = item) => audio.playVoice(`word:${it.voice}`, { channel: 'word', volume: 1.15 });
  const call = (who, volume = 0.8) => { if (who.sound) audio.playVoice(who.voiceKey, { channel: 'animal', volume }); else audio.squeak(); };
  // The next note of "Row, Row, Row Your Boat".
  function sing(vol = 1) { band.play('xylo', 72 + ROW[tune++ % ROW.length], { vol }); }

  /* ---- everybody in the pool ---- */

  function guest(s) {
    const taken = [...swimmers, ...(rush ? rush.runners.map(q => q.r) : []), ...flat.map(f => f.r), ...(ride ? [ride.r] : [])].map(r => r.who.id);
    const free = people.filter(p => !taken.includes(p.who.id)), fresh = free.filter(p => !recent.includes(p.who.id)), p = pick(fresh.length ? fresh : free.length ? free : people), r = createRider(p.who, p.pic, RINGS[colors++ % RINGS.length], s);
    recent = [...recent, p.who.id].slice(-4);
    r.x = rand(0.1, 0.9) * world.w; r.y = world.h + s;
    return r;
  }
  const small = () => world.L.rider * 0.68;
  // Off the slide in the direction it was going, up, over and into the water; or
  // straight against the glass.
  function shoot(r, a, glass = false) {
    const { w, L: { u } } = world;
    audio.whoosh(); r.want = small();
    if (glass) { flat.push({ r, t: 0, x0: r.x, y0: r.y, s0: r.s, x: (flat.length ? (flat[0].x > w / 2 ? 0.27 : 0.73) : rand(0.3, 0.7)) * w, y: rand(0.28, 0.5) * world.h, hit: false }); return; }
    if (Math.random() < 0.5) call(r.who, 0.6);
    toss(world, r, clamp(r.x + Math.cos(a) * rand(80, 240) * u, w * 0.1, w * 0.9), Math.max(380, 560 - Math.sin(a) * 260) * rand(0.9, 1.2));
    swimmers.push(r);
    while (swimmers.length > 7) { const old = swimmers.find(q => !q.air && !q.gone); if (!old) break; old.gone = 1; if (swimmers.filter(q => !q.gone).length <= 7) break; }
  }
  function splat(f, dt) {
    const { r } = f, { L, h, small: least } = world, s = Math.min(L.giant * 0.72, least * 0.7);
    f.t += dt;
    if (f.t < 0.42) { const k = f.t / 0.42, e = k * k; r.x = mix(f.x0, f.x, e); r.y = mix(f.y0, f.y, e) - Math.sin(k * 3.14) * h * 0.12; r.s = mix(f.s0, s, e); r.rot += dt * 11; return; }
    if (!f.hit) { f.hit = true; r.rot = rand(-0.4, 0.4); r.sq = 0.3; audio.splat(); audio.thud(); world.shake(13); water.wet(f.x, f.y, s * 0.3); for (let i = 0; i < 4; i++) water.wet(f.x + rand(-0.6, 0.6) * s, f.y + rand(-0.6, 0.5) * s, s * rand(0.08, 0.16)); call(r.who, 0.9); }
    const k = f.t - 0.42;
    r.sq = 0.26 * Math.max(0, 1 - k * 0.6) + Math.sin(k * 40) * 0.05 * Math.exp(-5 * k);
    if (k > 0.45) { f.y += dt * h * 0.2 * (k - 0.2); world.pulse('slip', 0.3, () => audio.squeak()); }
    r.x = f.x; r.y = f.y;
    if (k > 1.25 || f.y > h * 0.86) { f.done = true; r.sq = 0; toss(world, r, rand(0.2, 0.8) * world.w, 420); swimmers.push(r); audio.unstick(); }
  }
  function leap(o, k = 1) {
    if (o.air) { o.spin += Math.sign(o.spin || 1) * 5; return; }
    water.splash(o.x, 0.5 * k, false);
    toss(world, o, clamp(o.x + rand(-90, 90) * world.L.u, world.w * 0.12, world.w * 0.88), 640 * k * (0.9 + Math.random() * 0.25));
  }
  function cheer(k = 1) { swimmers.forEach((r, i) => world.after(i * 70, () => { if (Math.random() < 0.35 + k * 0.5) leap(r, 0.6 + k * 0.25); })); }

  /* ---- getting ready ---- */

  function size() {
    world.w = stage.clientWidth; world.h = stage.clientHeight; world.small = Math.min(world.w, world.h);
    canvas.width = Math.floor(world.w * world.dpr); canvas.height = Math.floor(world.h * world.dpr);
    const pad = getComputedStyle(root), px = side => parseFloat(pad[`padding${side}`]) || 0;
    world.L = measure(world.w, world.h, { top: px('Top'), bottom: px('Bottom'), left: px('Left'), right: px('Right') });
  }
  const drop = a => { if (a && a.canvas && a.canvas.close) { a.canvas.close(); if (a.little.close) a.little.close(); } };
  const outgrown = () => stage.clientWidth && (stage.clientWidth !== world.w || stage.clientHeight !== world.h);

  async function begin(next = null) {
    const mine = ++visit;
    enter('load'); wantVeil = 1; stopAct();
    rush = party = ride = demo = birth = slide = null; toys = []; band.halt(); band.silence();
    park = next || (park ? nextPark() : pick(PARKS));
    root.dataset.park = park.id;
    const who = company(PEOPLE);
    const [back, bit, pics] = await Promise.all([
      world.raster(parkArt(park, world.L), world.dpr).then(still), world.raster(SNACKS[park.snack], world.L.u * world.dpr * 1.6).then(still),
      Promise.all(who.map(p => { if (p.sound) audio.load(p.voiceKey, p.sound); return pictures.get(p); })),
    ]);
    if (!alive || mine !== visit) { drop(back); drop(bit); return; }
    drop(scene); drop(snack); scene = back; snack = bit; people = who.map((p, i) => ({ who: p, pic: pics[i] })).filter(p => p.pic);
    water.set(park, world.L.pool); swimmers = []; floats = []; flat = []; divers = [];
    for (let i = 0; i < 2; i++) { const r = guest(small()); r.x = world.w * (0.24 + i * 0.5); r.y = world.L.pool; swimmers.push(r); }
    wantVeil = 0;
    nextItem();
    for (const p of DIVERS) { const pic = await pictures.get(p, true); if (!alive || mine !== visit) return; if (pic) deep.set(p.id, pic); if (p.sound) audio.load(p.voiceKey, p.sound); }
  }

  /* ---- one slide ---- */

  async function nextItem() {
    const mine = visit;
    level = clamp(wish.level || difficulty(), 1, 3); item = (wish.item && book.items.find(i => i.id === wish.item)) || book.item(); wish.item = null;
    enter('load');
    audio.load(`word:${item.voice}`, item.voice);
    if (item.sound) audio.load(`animal:${item.id}`, item.sound);
    const next = item.art ? await pictures.get({ id: `item:${item.id}`, art: item.art }) : null;
    if (!alive || mine !== visit) return;
    art = next; laid = layPath(item, world.L.box); slide = createSlide(world, laid, { shown: LEVELS[level].tube, art });
    Object.assign(root.dataset, { item: item.id, set: book.id, level, round: Number(root.dataset.round || 0) + 1 });
    snacks = [];
    const gap = LEVELS[level].snacks;
    laid.strokes.forEach((s, i) => { const n = Math.max(1, Math.floor((s.total - 34) / gap)); for (let k = 0; k < n; k++) snacks.push({ i, len: 40 + (s.total - 52) * (n > 1 ? k / (n - 1) : 0.5), got: false, hop: 0 }); });
    up = 0; vup = 0; pokes = 0;
    enter('trace'); audio.whoosh(); water.hit(world.w / 2, -700 * world.L.u, world.w * 0.3);
    startStroke(0);
  }
  // Somebody jumps out of the pool onto the start of a stroke.
  function startStroke(i) {
    const r = guest(world.L.rider), from = swimmers.find(q => !q.air && !q.gone);
    if (from && i) { r.x = from.x; r.y = from.y; }
    ride = { i, pos: 0, len: 0, travel: 0, finger: null, r, come: 0, x0: r.x, y0: r.y, train: [], last: null, call: 0 };
    demo = null; speed = 0;
    root.dataset.stroke = i; root.dataset.travelled = 0;
    audio.spring(i);
    if (i < LEVELS[level].shows) world.after(i ? 380 : 620, () => { if (ride && !ride.finger && !ride.pos) show(); });
  }
  // A glowing drop shows the way. It never counts as progress.
  function show() { if (state === 'trace' && ride) { demo = { len: ride.len, t: 0 }; audio.sparkle(); } }

  const reach = () => TOLERANCE * width * LEVELS[level].reach;
  const grabs = f => { const p = laid.strokes[ride.i].pts[ride.pos], q = laid.local(f.x, f.y); return Math.hypot(p.x - q.x, p.y - q.y) < Math.max(START * width * LEVELS[level].reach, 60 * world.L.u / laid.S); };
  function grab(f) {
    ride.finger = f; ride.last = laid.local(f.x, f.y); demo = null; patience = 0; pokes = 0;
    ride.r.vsq = 3; audio.pop();
    if (!ride.greeted) { ride.greeted = true; call(ride.r.who, 0.7); }
  }
  function pull(f) {
    const mine = ride, to = laid.local(f.x, f.y), from = ride.last, dx = to.x - from.x, dy = to.y - from.y, far = Math.hypot(dx, dy);
    if (far < 0.5) return;
    const steps = Math.max(1, Math.ceil(far / 6));
    for (let k = 1; k <= steps && ride === mine; k++) advance({ x: from.x + dx * k / steps, y: from.y + dy * k / steps }, far / steps);
    if (ride === mine) ride.last = to;
  }
  function advance(at, travel) {
    const s = slide.strokes[ride.i], end = s.pts.length - 1;
    ride.travel += travel;
    const best = ride.pos >= end ? end : nextPathPoint(s, ride.pos, at, travel, reach());
    if (best > ride.pos) {
      speed = Math.min(1, speed + (s.pts[best].len - ride.len) * 0.03);
      ride.pos = best; ride.len = s.pts[best].len; patience = 0;
      root.dataset.travelled = Math.round(ride.len / s.total * 100);
      for (const o of snacks) if (!o.got && o.i === ride.i && o.len <= ride.len + 8) collect(o);
    }
    if (ride.pos >= end && ride.travel >= s.total * TRAVEL) finish();
  }
  function collect(o) {
    o.got = true; ride.train.push(o); o.pop = 1; sing();
    const p = along(slide.strokes[o.i], o.len); water.spray(p.x, p.y, 0, -300 * world.L.u, 5, 1.2, 4); fx.stars(p.x, p.y - 14 * world.L.u, 3, 20 * world.L.u);
  }
  // The end of a stroke: rider and train fly off and splash down.
  function finish() {
    const s = slide.strokes[ride.i], p = along(s, s.total), { r, train, i } = ride, { u } = world.L;
    s.wet = s.total; ride = null; demo = null;
    r.x = p.x; r.y = p.y; shoot(r, p.a); audio.spring(5); world.shake(5); slide.kick(0.7);
    water.spray(p.x, p.y, Math.cos(p.a) * 520 * u, Math.sin(p.a) * 520 * u - 260 * u, 18, 0.5, 5);
    train.forEach((o, k) => world.after(60 + k * 45, () => {
      const f = { x: p.x, y: p.y, s: 40 * u, sink: 0, air: true, rot: 0, sq: 0, vsq: 0, weight: 0.4, phase: rand(0, 6), spin: 0 };
      toss(world, f, clamp(p.x + Math.cos(p.a) * rand(20, 260) * u + rand(-60, 60) * u, 20, world.w - 20), rand(300, 640)); floats.push(f);
      if (floats.length > 16) floats.shift();
    }));
    if (i < slide.strokes.length - 1) startStroke(i + 1); else world.after(320, whole);
  }

  function whole() {
    if (state !== 'trace') return;
    enter('whole'); book.done();
    slide.glow = 1; slide.kick(1.1); word();
    root.dataset.done = Number(root.dataset.done || 0) + 1;
    recordOutcome(true, `${book.id}:${item.id}`);
    const [x0, y0, x1, y1] = laid.span, x = (x0 + x1) / 2, y = (y0 + y1) / 2;
    celebrate.small(x, y, { count: 30 }); fx.stars(x, y, 14, world.small * 0.35); world.shake(6);
    if (item.sound) world.after(750, () => audio.playVoice(`animal:${item.id}`, { channel: 'animal' }));
  }
  const api = {
    guest, shoot, cheer, call, word, sing, leap, celebrate, speech, toss,
    get slide() { return slide; }, get laid() { return laid; }, get item() { return item; }, get art() { return art; }, get swimmers() { return swimmers; }, get toys() { return toys; }, get floats() { return floats; }, get snack() { return snack; }, get people() { return people; },
    float(x, y, to, high = 520) { const f = { x, y, s: 40 * world.L.u, sink: 0, air: true, rot: 0, sq: 0, vsq: 0, weight: 0.4, phase: rand(0, 6), spin: 0 }; toss(world, f, to, high); floats.push(f); if (floats.length > 18) floats.shift(); },
    picture: who => pictures.get(who), dive, deep,
    drawSnack,
  };
  function startRush() { enter('rush'); rush = createRush(world, api); }

  const acts = new Map();
  async function startAct() {
    rush = null;
    // A long name would take all evening.
    if (!wish.act && book.id === 'name' && item.nameIndex % 2 === 1 && item.nameIndex < item.name.length - 1) { startToy(); return; }
    const kinds = ACTS.filter(k => item.kind !== 'animal' || k !== 'snake'), key = kinds.length;
    if (!acts.has(key)) acts.set(key, cycler(kinds));
    const kind = wish.act || acts.get(key)(), mine = visit;
    wish.act = null;
    enter('hold');
    const next = await createAct(kind, world, api);
    if (!alive || mine !== visit) return;
    act = next; root.dataset.act = kind; enter('act');
  }
  function stopAct() { if (act && act.stop) act.stop(); act = null; }

  // What is left of the slide: a toy for the pool.
  function startToy() {
    const [x0, y0, x1, y1] = laid.span, from = (act && act.exit) || { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: y1 - y0 };
    stopAct();
    const most = book.id === 'name' ? item.name.length : TOYS, o = createToy(world, item, slide, laid, art, Math.min(world.small * 0.27, world.w * 0.8 / most));
    toys.push(o); birth = { o, from, t: 0, to: world.w * (toys.length - 0.5) / most };
    slide = null; o.x = from.x; o.y = from.y;
    enter('toy'); audio.unstick(); word();
  }
  function toyArrives(dt) {
    const { o, from, to } = birth, was = birth.t, d = 0.85;
    birth.t += dt;
    const k = clamp((birth.t - 0.3) / d, 0, 1);
    birth.s = mix(from.s, o.s, k ** 0.7) * (1 + Math.sin(birth.t * 22) * 0.07 * Math.exp(-4 * birth.t));
    o.x = mix(from.x, to, k); o.y = mix(from.y, water.level + o.sink, k * k) - Math.sin(k * 3.14) * world.h * 0.14; o.rot = Math.sin(k * 9) * 0.35;
    if (was < 0.3 && birth.t >= 0.3) audio.plummet(0.7);
    if (k < 1) return;
    birth = null; o.rot = 0; o.vsq = 5; o.vy = 300 * world.L.u;
    water.splash(o.x, 2.4); world.shake(9); cheer(1);
    // A parent's own "Great job!", if there is one.
    speech.praise({ quick: book.id === 'name' });
    world.after(1000, () => {
      const over = book.id === 'name' ? item.nameIndex === item.name.length - 1 : toys.length >= TOYS;
      if (over) startParty(); else nextItem();
    });
  }
  function startParty() {
    slide = null; ride = null; enter('party'); root.dataset.parties = Number(root.dataset.parties || 0) + 1;
    party = createParty(world, { ...api, park, name: book.id === 'name' ? book.name : null });
  }

  /* ---- fingers ---- */

  const spot = ev => { const b = canvas.getBoundingClientRect(); return [(ev.clientX - b.left) * world.w / b.width, (ev.clientY - b.top) * world.h / b.height]; };
  const near = (o, x, y) => Math.hypot(o.x - x, o.y - o.s * (o.toy ? 0 : 0.3) - y) < Math.max(o.s * 0.56, 36 * world.L.u);
  // Whatever is touched does something. The slide itself wobbles and spouts.
  function poke(x, y) {
    const { u } = world.L, toy = toys.find(o => near(o, x, y)), r = swimmers.find(o => !o.gone && near(o, x, y)), f = floats.find(o => near(o, x, y));
    if (toy) { leap(toy, 0.9); toy.cheer = 1.2; word(toy.item); audio.boing(); return; }
    if (r) { leap(r, 1.1); call(r.who); audio.spring(3); return; }
    if (f) { leap(f, 1); audio.quack(); return; }
    if (y > water.at(x) - 8 * u) { dive(x); return; }
    if (slide && state === 'trace') {
      let best = 1e9, len = 0, i = 0; slide.strokes.forEach((s, k) => { const [l, d] = nearest(s, x, y); if (d < best) { best = d; len = l; i = k; } });
      if (best < slide.wide) { const p = slide.at(i, len); slide.kick(0.8); audio.squeak(); audio.hose(); water.spray(p.x, p.y, 0, -760 * u, 14, 0.25, 5); nudge(); return; }
    }
    balloon(x, y);
    nudge();
  }
  // A balloon full of water.
  function balloon(x, y) {
    const { u } = world.L;
    audio.pop(); audio.splash(); fx.burst(x, y, park.drop[0], 34 * u, 9);
    water.spray(x, y, 0, -240 * u, 16, 3.1, 6); water.hit(x, 260 * u); if (Math.random() < 0.3) water.wet(x, y, 26 * u);
  }
  // Somebody who lives down there jumps out, over the finger and back in.
  function dive(x) {
    const { u } = world.L, who = nextDiver(), pic = deep.get(who.id), side = x > world.w / 2 ? -1 : 1;
    water.splash(x, 1); audio.glug();
    if (!pic || divers.length > 5) return;
    divers.push({ pic, x, y: water.at(x), s: world.L.rider * 0.95, vx: side * rand(90, 170) * u, vy: -rand(760, 900) * u, flip: side > 0, spin: rand(-0.4, 0.4) });
    if (who.sound) call(who, 0.6); else audio.whoosh();
  }
  // "Over here!"
  function nudge() { if (!ride) return; ride.call = 1; ride.r.vsq = -3.4; if (++pokes % 3 === 0) { call(ride.r.who); if (!demo) show(); } }

  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    const f = { x, y, x0: x, y0: y, far: 0, t: 0 };
    fingers.set(ev.pointerId, f); patience = 0;
    if (state === 'load') return;
    if (state === 'party' && party) { f.owner = party; party.down(f); return; }
    if (state === 'act' && act) { f.owner = act; if (act.down(f) === false) balloon(x, y); return; }
    if (state === 'rush' && rush) { f.owner = rush; if (rush.down(f)) return; f.owner = null; }
    if (state === 'trace' && ride && ride.come > 0.5 && grabs(f)) { grab(f); return; }
    poke(x, y);
  }
  function moved(f, x, y) {
    f.dx = x - f.x; f.dy = y - f.y; f.far += Math.hypot(f.dx, f.dy); f.x = x; f.y = y;
    if (f.owner) { if (f.owner === act || f.owner === rush || f.owner === party) f.owner.move(f); return; }
    if (state === 'trace' && ride) {
      if (ride.finger === f) { pull(f); return; }
      // Gliding over whoever waits is as good as taking hold of them.
      if (!ride.finger && ride.come > 0.5 && grabs(f)) { grab(f); return; }
    }
    if (f.far < 26 * world.L.u) return;
    f.far = 0;
    const { u } = world.L;
    if (y > water.at(x) - 10 * u) { water.hit(x, clamp(f.dy * 12, -300, 300) * u + 90 * u); water.spray(x, water.at(x), f.dx * 9, -260 * u, 3, 0.4, 4); world.pulse('dabble', 0.16, () => audio.trickle()); } else if (state !== 'load') { water.spray(x, y, f.dx * 5, f.dy * 5, 3, 0.6, 4); world.pulse('trail', 0.2, () => audio.hose()); }
  }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    const list = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
    for (const e of list.length ? list : [ev]) { const [x, y] = spot(e); moved(f, x, y); }
  }
  function lift(ev) {
    const f = fingers.get(ev.pointerId);
    fingers.delete(ev.pointerId);
    if (!f) return;
    if (f.owner) { if (f.owner === act || f.owner === rush || f.owner === party) f.owner.up(f); return; }
    if (ride && ride.finger === f) { ride.finger = null; ride.last = null; }
  }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  for (const e of ['pointerup', 'pointercancel']) canvas.addEventListener(e, lift);

  function help() {
    if (state === 'trace' && ride && !ride.finger) { show(); ride.call = 1; call(ride.r.who, 0.6); } else if (state === 'rush' && rush) rush.help(); else if (state === 'act' && act) act.help(); else if (state === 'party' && party) party.help();
  }

  /* ---- every frame ---- */

  function moveRide(dt) {
    const s = slide.strokes[ride.i], { r } = ride, { u } = world.L;
    ride.call = Math.max(0, ride.call - dt * 1.4);
    if (ride.come < 1) {
      ride.come = Math.min(1, ride.come + dt / 0.55);
      const p = slide.at(ride.i, 0), k = ride.come; r.x = mix(ride.x0, p.x, k); r.y = mix(ride.y0, p.y, k) - Math.sin(k * 3.14) * 150 * u; r.rot = (1 - k) * 6.283 * (r.flip ? 1 : -1);
      if (ride.come === 1) { r.rot = 0; r.vsq = 5; audio.boing(); slide.kick(0.3); water.spray(p.x, p.y, 0, -260 * u, 6, 1, 4); }
      return;
    }
    // The water keeps up with the finger, and the rider with the water.
    s.wet += (ride.len - s.wet) * (1 - Math.exp(-22 * dt)); if (ride.len - s.wet < 0.5) s.wet = ride.len;
    speed *= Math.exp(-5 * dt);
    const p = slide.at(ride.i, s.wet), a = Math.atan2(Math.sin(p.a), Math.cos(p.a)), k = 1 - Math.exp(-16 * dt), moving = speed > 0.04;
    r.x += (p.x - r.x) * k; r.y += (p.y - slide.wide * 0.1 - Math.abs(Math.sin(world.time * 5)) * (ride.finger ? 0 : 5 + ride.call * 16) * u - r.y) * k;
    const lean = moving || ride.finger ? (Math.cos(a) < 0 ? -1 : 1) * Math.sin(a) * 0.5 : 0; r.rot += (lean + Math.sin(world.time * 26) * speed * 0.14 - r.rot) * (1 - Math.exp(-10 * dt));
    if (moving) r.flip = Math.cos(a) > 0.02;
    if (moving) { flow.flow(0.35 + speed * 0.65); world.pulse('wake', 0.045, () => water.spray(p.x, p.y, -Math.cos(p.a) * 330 * u * (0.5 + speed), -Math.sin(p.a) * 330 * u - 170 * u, 2, 0.7, 4.4)); }
    r.vsq += (-170 * r.sq - 12 * r.vsq) * dt; r.sq = clamp(r.sq + r.vsq * dt, -0.3, 0.3);
  }
  function update(dt) {
    world.time += dt; t += dt; patience += dt;
    band.tick();
    veil += clamp(wantVeil - veil, -dt * 2.4, dt * 2.4);
    if (!park || !scene) return;
    propped = clamp(propped + (act && act.bare ? -dt * 3 : dt * 3), 0, 1);
    if (slide) { vup += (150 * (1 - up) - 15 * vup) * dt; up += vup * dt; slide.update(dt); }
    if (ride && slide) moveRide(dt);
    for (const o of snacks) if (o.pop) o.pop = Math.max(0, o.pop - dt * 3);
    if (demo) { const s = slide && ride ? slide.strokes[ride.i] : null; if (!s) demo = null; else { demo.t += dt; demo.len += dt * clamp(s.total / 1.5, 110, 330); if (demo.len > s.total + 60) demo = null; } }
    if (state === 'trace' && patience > (level === 3 ? 4 : 5) && !(ride && ride.finger && speed > 0.02)) { patience = 0; help(); }
    if (state === 'whole' && t > 1.25) startRush();
    if (state === 'rush') { rush.update(dt); if (rush.done) startAct(); }
    if (state === 'act') { act.update(dt); root.dataset.step = act.look().state; if (patience > 5) { patience = 0; act.help(); } if (act.done) startToy(); }
    if (state === 'party') { party.update(dt); if (patience > 6) { patience = 0; party.help(); } if (party.done) begin(); }
    if (birth) toyArrives(dt);
    for (const o of [...swimmers, ...floats, ...toys]) {
      if ((birth && birth.o === o) || (party && party.star() && party.star().o === o)) continue;
      if (o.want) { o.s += (o.want - o.s) * (1 - Math.exp(-3 * dt)); if (!o.toy) o.sink = o.s * 0.02; }
      if (o.cheer) o.cheer = Math.max(0, o.cheer - dt);
      if (o.gone) { o.gone += dt; o.sink += dt * 260 * world.L.u; }
      if (swim(world, o, dt)) { const heavy = o.toy ? 1.6 : o.s > 60 * world.L.u ? 0.9 : 0.35; water.splash(o.x, heavy * (state === 'party' ? 0.7 : 1), false); world.pulse('plop', 0.08, () => { if (heavy < 0.5) audio.pop(); else if (park.plop === 'splat') audio.splat(); else audio.splash(); }); }
    }
    spread([...swimmers.filter(o => !o.gone), ...toys.filter(o => !birth || birth.o !== o)], dt);
    swimmers = swimmers.filter(o => !(o.gone > 1.4));
    for (const f of flat) splat(f, dt);
    for (const o of divers) { o.vy += G * world.L.u * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.vy > 0 && o.y > water.at(o.x)) { o.done = true; water.splash(o.x, 0.8, false); audio.splash(); } }
    divers = divers.filter(o => !o.done);
    flat = flat.filter(f => !f.done);
    water.update(dt); sparks.update(dt);
    jolt *= Math.exp(-7 * dt);
  }

  function drawSnack(x, y, s, rot = 0, flip = false) {
    const z = s / 40, pic = snack; if (!pic) return;
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(flip ? -z : z, z); g.drawImage(s * world.dpr > 34 ? pic.canvas : pic.little, -25, -25, 50, 50); g.restore();
  }
  function drawSnacks() {
    const { u } = world.L;
    for (const o of snacks) { if (o.got) continue; const p = slide.at(o.i, o.len); drawSnack(p.x, p.y - (3 + Math.abs(Math.sin(world.time * 3.4 + o.len * 0.05)) * 5) * u, 31 * u, Math.sin(world.time * 2 + o.len) * 0.1); }
    if (!ride) return;
    ride.train.forEach((o, k) => { const len = slide.strokes[ride.i].wet - 27 - k * 14; if (len < 2) return; const p = slide.at(ride.i, len), a = Math.atan2(Math.sin(p.a), Math.cos(p.a)); drawSnack(p.x, p.y - 7 * u - Math.abs(Math.sin(world.time * 9 - k)) * 4 * u, 31 * u * (1 + o.pop * 0.7), 0, Math.cos(a) < -0.02); });
  }
  function drawDemo() {
    const s = slide.strokes[ride.i], head = Math.min(demo.len, s.total), tail = Math.max(ride.len, head - 90), { u } = world.L, fade = clamp((s.total + 60 - demo.len) / 40, 0, 1) * Math.min(1, demo.t * 6);
    g.save(); g.lineCap = g.lineJoin = 'round'; g.globalAlpha = 0.55 * fade; g.strokeStyle = '#fff3a0'; g.lineWidth = slide.wide * 0.5;
    if (head - tail > 3) g.stroke(slide.line(ride.i, tail, head));
    const p = slide.at(ride.i, head), r = (17 + Math.sin(world.time * 14) * 2) * u; g.globalAlpha = fade;
    g.fillStyle = 'rgba(255, 243, 150, .45)'; g.beginPath(); g.arc(p.x, p.y, r * 1.9, 0, 6.3); g.fill();
    g.fillStyle = '#ffd93a'; g.strokeStyle = INK; g.lineWidth = 3.4 * u; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(p.x - r * 0.3, p.y - r * 0.34, r * 0.3, 0, 6.3); g.fill(); g.restore();
  }
  // Which letter of the name comes now.
  function drawName() {
    const { L: { u, pad, tall }, w, font } = world, letters = [...item.name], gap = Math.min(38 * u, (w - 270 * u) / letters.length);
    if (!tall || gap < 13 * u) return;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    letters.forEach((c, i) => {
      const now = i === item.nameIndex && state !== 'party', x = w / 2 - 26 * u + (i - (letters.length - 1) / 2) * gap, y = pad.top + 38 * u - (now ? Math.abs(Math.sin(world.time * 3)) * 5 * u : 0);
      g.font = `900 ${(now ? 40 : 28) * Math.min(1, gap / (30 * u)) * u}px ${font}`; g.lineWidth = 7 * u; g.strokeStyle = INK; g.strokeText(c, x, y); g.fillStyle = i < item.nameIndex || now && !ride ? '#7ee06a' : now ? '#ffd93a' : '#ffffff'; g.fillText(c, x, y);
    });
    g.restore();
  }
  const drawFloaters = air => {
    const { u } = world.L;
    for (const o of floats) if (o.air === air) drawSnack(o.x, o.y - (o.air ? 0 : 6 * u), o.s, o.rot, o.phase > 3);
    const star = party && party.star();
    for (const o of toys) if ((o.air || (birth && birth.o === o)) === air && !(star && star.o === o)) o.draw(g, birth && birth.o === o ? { s: birth.s } : {});
    for (const o of swimmers) if (o.air === air) drawRider(g, o, u);
  };
  function draw() {
    const { w, h, L, dpr } = world, { u } = L;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!scene) { g.fillStyle = '#38a8ee'; g.fillRect(0, 0, w, h); return; }
    g.save();
    if (jolt > 0.4) g.translate(Math.sin(world.time * 71) * jolt * 0.5, Math.cos(world.time * 57) * jolt * 0.5);
    g.drawImage(scene.canvas, 0, 0, w, h);
    water.drawBack(g);
    if (act && act.behind) act.behind(g);
    if (slide) { g.save(); g.translate(0, (1 - up) * h * 0.9); slide.drawPosts(g, propped); g.restore(); }
    drawFloaters(false);
    if (slide) {
      g.save();
      if (up < 0.999 || up > 1.001) g.translate(0, (1 - up) * h * 0.9);
      const pose = act && act.pose;
      if (pose) { const x = (laid.span[0] + laid.span[2]) / 2, y = (laid.span[1] + laid.span[3]) / 2; g.translate(x, y - pose.y); g.rotate(pose.rot); g.translate(-x, -y); }
      const alive = state === 'whole' ? Math.abs(Math.sin(t * 5)) : 0;
      if (!(act && act.own)) { slide.drawPicture(g, alive); slide.draw(g, ride && ride.come === 1 && !(ride.finger && speed > 0.05) ? ride.i : -1); if (state === 'trace') { drawSnacks(); if (demo && ride) drawDemo(); } }
      if (rush) rush.draw(g);
      if (act) act.draw(g);
      if (ride) drawRider(g, ride.r, u);
      g.restore();
    }
    if (party && party.behind) party.behind(g);
    water.drawCrowns(g); water.drawFront(g);
    if (party) party.deep(g);
    if (act && act.over) act.over(g);
    drawFloaters(true);
    for (const o of divers) put(g, o.pic.little, o.pic.box, o.x, o.y, o.s, { flip: o.flip, rot: Math.atan2(o.vy, Math.abs(o.vx) * 5) * (o.flip ? 1 : -1) * 0.8 });
    water.drawDrops(g); sparks.drawSmoke(g); sparks.drawSparks(g); water.drawGlass(g);
    for (const f of flat) drawRider(g, f.r, u, { bare: f.hit });
    if (party) party.over(g);
    if (book.id === 'name' && item && state !== 'party') drawName();
    g.restore();
    if (veil > 0.01) { const y = h * (1 - veil * 1.25); g.fillStyle = park.mid; g.beginPath(); g.moveTo(-10, h + 10); for (let i = 0; i <= 24; i++) g.lineTo(i / 24 * w, y + Math.sin(i * 0.9 + world.time * 7) * 16 * u); g.lineTo(w + 10, h + 10); g.fill(); g.strokeStyle = park.foam; g.lineWidth = 9 * u; g.stroke(); }
  }
  let last = performance.now(), frame = 0;
  function tick(now) {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (world.L) { update(dt); draw(); }
  }

  // Turned to the other side: the same park and the same letter in a new shape.
  let resizing = 0;
  function resized() {
    clearTimeout(resizing);
    resizing = setTimeout(() => { if (!alive || !outgrown()) return; size(); fx.resize(); pictures = createPictures(world); deep.clear(); book.restart(); begin(park); }, 180);
  }
  // A bar of the browser that slides away is no reason to start again.
  const watch = new ResizeObserver(() => { if (stage.clientWidth === world.w && Math.abs(stage.clientHeight - world.h) < world.h * 0.16 && state !== 'load') { later(4000, () => { if (outgrown()) resized(); }); return; } if (outgrown()) resized(); });

  size();
  watch.observe(stage);
  begin();
  frame = requestAnimationFrame(tick);
  setReprompt(() => { if (patience > 3) help(); });

  // For the browser tests: what is on the screen, and a way to choose it.
  root.look = () => ({
    state, level, park: park && park.id, set: book.id, item: item && item.id, toys: toys.length, swimmers: swimmers.length, floats: floats.length, water: water.level,
    ride: ride ? { stroke: ride.i, strokes: slide.strokes.length, len: ride.len, total: slide.strokes[ride.i].total, ready: ride.come === 1, held: !!ride.finger, x: ride.r.x, y: ride.r.y, train: ride.train.length } : null,
    path: ride ? slide.strokes[ride.i].pts.filter((p, i, a) => i % 4 === 0 || i === a.length - 1).map(p => [p.X, p.Y]) : [],
    demo: !!demo, rush: rush ? rush.look() : null, act: act ? { kind: root.dataset.act, ...act.look() } : null, party: party ? party.look() : null, pools: swimmers.filter(o => !o.air && !o.gone).map(o => [o.x, o.y - o.s * 0.3]),
  });
  root.play = ({ park: id, item: which, act: kind, level: hard } = {}) => { wish = { item: which, act: kind, level: hard }; begin(PARKS.find(p => p.id === id) || park); };
  // Straight to the race, an act or the party.
  root.skip = kind => {
    if (kind === 'party') { visit++; stopAct(); rush = ride = demo = birth = null; startParty(); return; }
    ride = demo = null; slide.strokes.forEach(s => { s.wet = s.total; }); snacks.forEach(o => { o.got = true; }); up = 1;
    if (kind === 'rush') startRush(); else if (kind === 'toy') startToy(); else { wish.act = kind; startAct(); }
  };
  // Fills the pool with other things that were traced.
  root.toys = async ids => {
    for (const id of ids) { const it = book.items.find(i => i.id === id), box = layPath(it, world.L.box), pic = it.art ? await pictures.get({ id: `item:${id}`, art: it.art }) : null, s = createSlide(world, box, { art: pic }); audio.load(`word:${it.voice}`, it.voice); const o = createToy(world, it, s, box, pic, Math.min(world.small * 0.27, world.w * 0.8 / ids.length)); o.x = world.w * (toys.length + 0.5) / ids.length; o.y = world.L.pool; toys.push(o); }
  };

  return () => {
    alive = false; visit++;
    stopAct(); flow.stop(); band.stop(); if (party && party.stop) party.stop();
    cancelAnimationFrame(frame); clearTimeout(resizing); watch.disconnect();
    timers.forEach(clearTimeout); timers.clear();
    drop(scene); drop(snack); fx.stop(); pictures.clear(); root.remove();
  };
}
