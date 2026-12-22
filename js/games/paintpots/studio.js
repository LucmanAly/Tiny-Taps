// The studio. Everything in it is white. The child lets two paints jump into
// the big pot and stirs until it explodes in a new color; with that color a
// huge plaster animal is painted, comes alive and makes the biggest mess it
// can. After three of them there is a paint battle, a bomb full of rainbow, and
// a screen to wipe clean with a finger.
//
//   load -> mix -> (sneeze -> mix) -> paint -> alive -> hang -> mix ...
//        -> battle -> wipe -> bow -> mix

import { quietMotion } from '../../engine/calm.js';
import { tapPlaceEnabled } from '../../engine/drag.js';
import { createFx } from '../../engine/fx.js';
import { cycler, pick, randFloat as rand, shuffle } from '../../engine/rand.js';
import { createSparks } from '../../engine/sparks.js';
import { rasterize } from '../../engine/storybook.js';
import { createAct, nextAct } from './alive.js';
import { backLipArt, drawFrame, lipArt, potArt, roomArt, standArt, thingArt, tinArt } from './art.js';
import { createBattle, planksArt } from './battle.js';
import { COLORS, LEVELS, MODELS, ROOMS, partsOf } from './cast.js';
import { createCover } from './cover.js';
import { createCreature } from './creature.js';
import { createFlood } from './flood.js';
import { measure, mixing, painting } from './layout.js';
import { createModel, mould } from './model.js';
import { createPaint } from './paint.js';
import { createPot } from './pot.js';
import { createTools, TOOLS } from './tools.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const nextRoom = cycler(ROOMS), nextModel = cycler(MODELS), nextTool = cycler(TOOLS);
const asks = new Map();
const nextAsk = level => { if (!asks.has(level)) asks.set(level, cycler(LEVELS[level].asks)); return asks.get(level)(); };

export function openStudio(ctx) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'pp';
  const canvas = document.createElement('canvas');
  canvas.className = 'pp-play';
  root.append(canvas);
  stage.append(root);
  const g = canvas.getContext('2d');

  let alive = true, visit = 0, state = 'load', t = 0, level = 1, jolt = 0, hint = null, patience = 0, lastComfort = -99;
  let round = null, art = null, plan = null, model = null, creatures = [], act = null, battle = null, cover = null, hanging = null, ask = null, asked = 0, slips = 0, last = 'red', eighth = 0, wish = {}, fade = 1;
  const timers = new Set(), pulses = new Map(), fingers = new Map();
  const later = (ms, fn) => {
    const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
    timers.add(id);
  };

  const world = {
    w: stage.clientWidth, h: stage.clientHeight, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion(),
    font: getComputedStyle(document.body).fontFamily || 'sans-serif', audio, L: null, after: later,
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    // Does something at most once every `gap` seconds.
    pulse(key, gap, fn) { if (world.time - (pulses.get(key) ?? -99) < gap) return; pulses.set(key, world.time); fn(); },
    paint(q, sprite, x, y, k = 1) { if (!sprite) return; const [vx, vy, vw, vh] = sprite.vb; q.drawImage(sprite.canvas, x + vx * k, y + vy * k, vw * k, vh * k); },
    raster(def, k) { return rasterize(def, Math.min(k, 1500 / Math.max(def.vb[2], def.vb[3]))); },
    finger: () => [...fingers.values()].pop() || null,
    toward: (from, f) => { const d = Math.hypot(f.x - from.x, f.y - from.y) || 1, k = Math.min(1, d / 60); return [(f.x - from.x) / d * k, (f.y - from.y) / d * k]; },
  };
  const fx = world.fx = createFx(root);
  const sparks = world.sparks = createSparks(world);
  const paint = world.paints = createPaint(world);
  const flood = createFlood(world);
  let pot = null, tools = null;
  for (const word of new Set(Object.values(COLORS).map(c => c.word).filter(Boolean))) audio.load(`word:${word}`, `assets/audio/animals/${word}.mp3`);
  // One recorded word, the color and nothing else.
  const name = id => { const { word } = COLORS[id]; if (word) audio.playVoice(`word:${word}`, { channel: 'word' }); };
  const voice = card => { if (!card.sound || !audio.playVoice(card.voiceKey, { channel: 'animal', volume: 0.8 })) audio.giggle(); };

  function enter(next) { state = next; t = 0; patience = 0; hint = null; root.dataset.state = next; }

  /* ---- getting ready ---- */

  function size() {
    world.w = stage.clientWidth; world.h = stage.clientHeight;
    world.small = Math.min(world.w, world.h);
    canvas.width = Math.floor(world.w * world.dpr);
    canvas.height = Math.floor(world.h * world.dpr);
    const pad = getComputedStyle(root), px = side => parseFloat(pad[`padding${side}`]) || 0;
    world.L = measure(world.w, world.h, { top: px('Top'), bottom: px('Bottom'), left: px('Left'), right: px('Right') });
  }
  const outgrown = () => stage.clientWidth && (stage.clientWidth !== world.w || stage.clientHeight !== world.h);

  const load = card => { if (card.sound) audio.load(card.voiceKey, card.sound); return mould(card, world.small * 0.95 * world.dpr); };

  // The things that look the same in every studio.
  async function commonArt() {
    const { L, dpr } = world, rx = mixing(L, 3).pot.rx * dpr;
    const [pott, lip, back, stand, ...rest] = await Promise.all([
      world.raster(potArt(), rx), world.raster(lipArt(), rx), world.raster(backLipArt(), rx), world.raster(standArt(), world.small * 0.36 * dpr),
      ...['red', 'yellow', 'blue', 'white'].map(id => world.raster(tinArt(id), 60 * L.u * dpr)),
      ...LEVELS[3].asks.map(id => world.raster(thingArt(id), 0.9 * L.u * dpr)),
    ]);
    return { pot: pott, lip, back, stand, tins: Object.fromEntries(['red', 'yellow', 'blue', 'white'].map((id, i) => [id, rest[i]])), things: Object.fromEntries(LEVELS[3].asks.map((id, i) => [id, rest[i + 4]])) };
  }
  async function newRound(cards, there) {
    const room = ROOMS.find(r => r.id === there) || (round ? nextRoom() : ROOMS[0]), L = world.L;
    const seen = new Set((round ? round.cards : []).map(c => c.id)), chosen = cards ? cards.map(id => MODELS.find(m => m.id === id)) : [];
    for (let i = 0; chosen.length < 3 && i < 60; i++) { const c = nextModel(); if (!seen.has(c.id) && !chosen.includes(c)) chosen.push(c); }
    const [picture, planks, first] = await Promise.all([world.raster(roomArt(room, L), world.dpr), world.raster(planksArt(room, L), world.dpr), load(chosen[0])]);
    return { room, picture, planks, cards: chosen, i: 0, hung: [], casts: [first], next: null };
  }
  async function begin(cards, there, keep = null) {
    const mine = ++visit;
    enter('load');
    act = battle = cover = hanging = model = null; creatures = []; flood.stop();
    const common = await commonArt();
    if (!alive || mine !== visit) return;
    art = common;
    pot = createPot(world, art); tools = createTools(world, pot, hit);
    const r = await newRound(cards, there);
    if (!alive || mine !== visit) return;
    open(r, keep);
  }
  function open(r, keep = null) {
    round = r;
    if (keep) { round.hung = keep; round.i = keep.length; }
    paint.clean(round.picture);
    fade = 0;
    nextPicture();
  }

  /* ---- two paints, one pot ---- */

  async function nextPicture() {
    const mine = visit, i = round.i;
    root.dataset.round = Number(root.dataset.round || 0) + 1;
    level = difficulty();
    const cast = round.casts[i] || (round.next && await round.next) || await load(round.cards[i]);
    if (!alive || mine !== visit) return;
    if (!cast) { round.cards[i] = nextModel(); nextPicture(); return; }
    round.casts[i] = cast;
    // The one after this is made while the child mixes.
    if (i < 2) round.next = new Promise(done => later(900, () => done(load(round.cards[i + 1]))));
    model = createModel(world, cast);
    const { paints, asks: wanted } = LEVELS[level];
    ask = wanted ? nextAsk(level) : null;
    asked = 0; slips = 0; eighth = 0;
    root.dataset.ask = ask || ''; root.dataset.level = level;
    setMix(paints);
    model.drop = 0;
    enter('mix');
    audio.plummet(0.45);
    if (ask) later(900, () => { if (mine === visit && state === 'mix') { asked = 0.01; audio.pop(); } });
  }
  function setMix(paints) {
    plan = mixing(world.L, paints.length);
    creatures = paints.map((id, i) => { const c = createCreature(world, id, plan.homes[i], plan.r, art.tins[id]); c.welcome(0.25 + i * 0.22); return c; });
    Object.assign(pot, { ...plan.pot, sink: world.h * 0.5, shown: true });
    pot.empty();
    Object.assign(model, plan.model, { rot: 0, sway: 0, alpha: 1 });
  }

  function dive(c, quick = false) {
    if (c.state === 'leap') return;
    last = c.id;
    const high = Math.max(60, Math.min(c.y, pot.y) - world.L.top) * (quick ? 0.12 : 0.42);
    audio.spring(creatures.indexOf(c) * 3); c.giggle(1);
    c.leap(pot.x + rand(-0.2, 0.2) * pot.rx, pot.y, high, quick ? 0.24 : 0.52, () => {
      if (state === 'mix' && pot.add(c.id)) {
        audio.splash(); audio.glug(); world.shake(5);
        fx.burst(pot.x, pot.y, COLORS[c.id].color, 26, 9);
        if (pot.paints.length === 2) { later(260, () => audio.slurp(0.4)); patience = 3; }
      } else pop(c, pot.x, pot.y - pot.rx * 0.5);
      c.welcome(0.3);
    });
  }
  // Bursts on the wall with a laugh and wells up in its pot again.
  function pop(c, x, y) {
    x = clamp(x, 0, world.w); y = clamp(y, world.L.pad.top, world.h);
    paint.splat(x, y, world.small * rand(0.17, 0.23), c.id, { face: true });
    if (model && model.covers(x, y)) { model.dab(x, y, world.small * 0.12, c.id); model.poke(1.4); }
    audio.splat(); audio.giggle(); world.shake(8);
    c.welcome(0.25);
  }
  function loose(c, f) {
    const mouth = Math.abs(f.x - pot.x) < pot.rx * 1.25 && f.y > pot.y - pot.rx * 1.6 && f.y < pot.y + pot.high * 1.2;
    if (mouth && pot.paints.length < 2) { dive(c, true); return; }
    const vx = clamp(f.vx, -1700, 1700), vy = clamp(f.vy, -1900, 1500);
    c.giggle(2); audio.whoosh();
    c.throw(vx, vy - 120, o => {
      if (pot.paints.length < 2 && o.vy > -200 && Math.abs(o.x - pot.x) < pot.rx * 1.05 && Math.abs(o.y - pot.y) < pot.rx * 0.55) { dive(o, true); return; }
      const out = o.x < 0 || o.x > world.w || o.y > world.h - 10 || o.y < world.L.pad.top;
      if (out || (o.t > 0.42 && Math.hypot(vx, vy) > 500) || o.t > 1.1) pop(o, o.x, o.y);
    });
  }

  function stirred(k, way) {
    const before = Math.floor(pot.mixed * 9);
    if (!pot.stir(k, way)) return;
    patience = 0; hint = null;
    if (Math.floor(pot.mixed * 9) !== before) audio.strain(before * 2);
    world.pulse('whirl', 0.3, () => audio.whoosh());
    if (pot.mixed >= 1) boom();
  }

  // The pot cannot hold it any longer.
  function boom() {
    const made = pot.made, right = !ask || ask === made, { L } = world, mine = visit;
    if (right) recordOutcome(true, `${ask ? 'make' : 'mix'}:${made}`);
    else if (!slips++) recordOutcome(false, `make:${ask}`);
    root.dataset.made = made;
    last = made;
    enter('boom');
    audio.boom(); audio.splat(); world.shake(30);
    sparks.burst(pot.x, pot.y - L.h * 0.12, 'star', world.small * 0.45);
    for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + i / 9 * 0.86); paint.splat(pot.x + Math.cos(a) * world.small * rand(0.4, 0.8), pot.y + Math.sin(a) * world.small * rand(0.4, 0.9), world.small * rand(0.1, 0.18), made); }
    flood.start(made, pot.x, pot.y, () => {
      sparks.clear();
      if (right) startPaint(made); else startSneeze(made);
    }, right ? 'laugh' : 'smile');
    later(620, () => { if (mine === visit) name(made); });
    later(2050, () => { if (mine === visit) audio.slurp(0.7); });
  }

  // Not the color it was hoping for: it itches, and off it all goes.
  function startSneeze(made) {
    Object.assign(model, plan.model); model.drop = 1;
    model.paintAll(made);
    pot.empty(); pot.sink = 0;
    enter('sneeze');
  }
  function moveSneeze(dt) {
    const mine = visit;
    if (flood.on && flood.covered) { t = 0; return; }
    if (t > 0.8 && t < 1.55) { model.rot = 0.16 * ease((t - 0.8) / 0.75); world.pulse('itch', 0.3, () => { model.poke(0.5); audio.squeak(); }); }
    else if (t >= 1.55 && model.id) {
      const made = model.id, [x, y] = model.middle;
      model.clean(); model.rot = -0.22; model.poke(2);
      audio.raspberry(0.5); audio.boom(); world.shake(22);
      for (let i = 0; i < 13; i++) later(i * 24, () => { if (mine !== visit) return; paint.fling(rand(0.05, 0.95) * world.w, rand(0.08, 0.85) * world.h, world.small * rand(0.1, 0.2), made, i % 3 === 0); audio.splat(); });
      for (let i = 0; i < 6; i++) paint.splat(x + rand(-0.6, 0.6) * world.w, y + rand(-0.5, 0.5) * world.h, world.small * rand(0.1, 0.18), made);
      if (world.time - lastComfort > 9) { lastComfort = world.time; later(700, () => speech.encourage()); }
    } else if (t > 1.55) model.rot *= Math.exp(-6 * dt);
    if (t > 2.5) { model.rot = 0; enter('mix'); asked = 1; later(300, () => { if (mine === visit && state === 'mix') help(); }); }
  }

  /* ---- painting ---- */

  function startPaint(made) {
    const at = painting(world.L);
    plan = { ...plan, ...at };
    Object.assign(pot, at.pot, { sink: 0 }); pot.fill(made);
    Object.assign(model, at.model, { rot: 0, drop: 1 });
    model.dip(made);
    creatures = [];
    tools.use(wish.tool || nextTool(), made); wish.tool = null;
    root.dataset.tool = tools.kind;
    enter('paint');
  }
  // Paint lands somewhere: on the animal, exactly there, or on the wall.
  function hit(x, y, r, stroke, ball = false) {
    if (state !== 'paint' || !model) return;
    const on = model.covers(x, y), fresh = model.dab(x, y, r), id = model.id;
    if (on) {
      model.poke(ball ? 1.1 : 0.16, ball ? Math.sign(model.x - x) * 0.5 : 0);
      if (ball) fx.burst(x, y, COLORS[id].color, r * 0.7, 8);
      world.pulse('tickle', 1.1, () => { if (Math.random() < 0.6) audio.giggle(); });
    } else if (stroke) paint.stroke(stroke[0], stroke[1], x, y, r, id);
    else if (ball) { if (!paint.tickle(x, y)) paint.splat(x, y, r * 1.35, id, { face: Math.random() < 0.3 }); }
    else world.pulse('spray', 0.07, () => paint.splat(x, y, r * 1.25, id));
    if (ball) audio.splat(); else if (fresh) world.pulse('dab', 0.16, () => audio.splat());
    if (fresh) patience = 0;
    const step = Math.floor(model.share * 8);
    if (step > eighth) { eighth = step; audio.bell(step); }
    if (model.share > 0.93 && !model.full) model.finish();
  }
  function movePaint(dt) {
    const { L } = world;
    for (const f of fingers.values()) if (!f.old) tools.hold(f, dt);
    tools.update(dt);
    // From level 2 it is ticklish and cannot stand still.
    if (level > 1 && !flood.on) { model.sway = Math.sin(t * (level === 2 ? 1.1 : 1.7)) * L.w * (level === 2 ? 0.05 : 0.09) * Math.min(1, t * 0.4); if (level === 3 && Math.random() < dt * 0.5) model.jump(0.55); }
    if (model.full) wake();
  }
  // Not a bit of white left.
  function wake() {
    const { card } = model.cast, [x, y] = model.middle, mine = visit;
    root.dataset.painted = Number(root.dataset.painted || 0) + 1;
    act = createAct(wish.act || nextAct(), world, model, () => voice(card));
    wish.act = null;
    root.dataset.act = act.kind;
    enter('alive');
    audio.tada(); world.shake(14);
    sparks.burst(x, y, pick(['heart', 'star', 'rings']), world.small * 0.55);
    fx.stars(x, y, 22, world.small * 0.4);
    speech.praise({ quick: true });
    later(420, () => { if (mine === visit) voice(card); });
  }
  function hang() {
    const [x, foot, s] = act.at, f = plan.frames[round.i];
    hanging = { from: { x, foot, s }, to: { x: f.x, foot: f.y + f.s * 0.36, s: f.s * 0.78 } };
    enter('hang');
    audio.whoosh();
  }
  function moveHang() {
    const k = clamp(t / 0.6, 0, 1), { from, to } = hanging, e = ease(k);
    Object.assign(model, { x: mix(from.x, to.x, e), foot: mix(from.foot, to.foot, e) - Math.sin(k * Math.PI) * world.h * 0.06, s: mix(from.s, to.s, e), sway: 0, rot: (1 - Math.abs(2 * k - 1)) * 0.6 });
    if (k < 1) return;
    round.hung.push({ cast: model.cast, id: model.id, jolt: 1 });
    audio.bell(6 + round.i * 2); fx.stars(to.x, to.foot - to.s / 2, 10, 40);
    round.i++;
    model = act = hanging = null;
    if (round.i < 3) { enter('load'); nextPicture(); } else startBattle();
  }

  /* ---- the battle, the bomb and the sponge ---- */

  function startBattle() {
    enter('battle');
    creatures = []; pot.shown = false;
    battle = createBattle(world, round.hung.map(({ cast, id }) => ({ cast, id })), { planks: round.planks }, {
      call: voice,
      explode(x, y) {
        const mine = visit;
        audio.boom(); audio.splat(); audio.tada(); world.shake(34);
        cover = createCover(world, x, y);
        enter('burst');
        round.after = newRound();
        later(150, () => { if (mine === visit) celebrate.big(); });
      },
    });
    audio.whistle();
  }
  // The clean new studio is under the paint, and the three dance in it.
  async function startWipe() {
    const mine = visit, crew = round.hung, r = round.after;
    enter('wipe');
    battle = null; paint.clearGlass();
    const got = await r;
    if (!alive || mine !== visit) return;
    round = got; round.crew = crew.map((c, i) => ({ ...c, x: world.w * (world.L.tall ? [0.5, 0.27, 0.73][i] : [0.5, 0.22, 0.78][i]), up: 0, v: 0, off: 0 }));
    paint.clean(round.picture);
  }
  function moveCrew(dt) {
    const { u } = world.L;
    for (const [i, c] of (round.crew || []).entries()) {
      if (c.up > 0 || c.v > 0) { c.v -= 1700 * u * dt; c.up = Math.max(0, c.up + c.v * dt); if (!c.up) c.v = 0; }
      else if (state === 'bow' && t > 0.8 + i * 0.16) { if (!c.off) { c.off = 1; audio.spring(4 + i * 3); } }
      else if (Math.random() < dt * 3) c.v = rand(260, 480) * u;
      if (c.off) { c.off += dt; c.up = (c.off - 1) ** 2 * 3600 * u; }
    }
    if (state === 'wipe') { cover.update(dt); if (cover.done && round.crew) { cover = null; enter('bow'); audio.chime(); round.crew.forEach((c, i) => later(i * 170, () => voice(c.cast.card))); } }
    else if (t > 2) { round.crew = null; fade = 1; pot.shown = true; enter('load'); nextPicture(); }
  }

  /* ---- fingers ---- */

  const spot = ev => { const b = canvas.getBoundingClientRect(); return [(ev.clientX - b.left) * world.w / b.width, (ev.clientY - b.top) * world.h / b.height]; };
  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    const f = { x, y, x0: x, y0: y, px: x, py: y, vx: 0, vy: 0, at: performance.now(), id: ev.pointerId, state };
    fingers.set(ev.pointerId, f);
    patience = 0; hint = null;
    if (flood.on) { f.old = true; flood.tap(x, y); audio.giggle(); world.pulse('poke', 0.12, () => audio.splat()); fx.burst(x, y, '#ffffff', 26, 8); return; }
    if (state === 'mix') { tapMix(x, y, f); return; }
    if (state === 'paint') { f.old = false; tools.down(x, y, f); return; }
    if (state === 'alive' && act) { act.tap(x, y); return; }
    if (state === 'battle' && battle) { battle.down(x, y, f); return; }
    if (state === 'wipe' && cover && cover.open) { cover.wipe(x, y, x, y); return; }
    f.old = true;
    splash(x, y);
  }
  // Anywhere else: a splat, and sometimes it looks back at you.
  function splash(x, y) {
    if (paint.tickle(x, y)) { audio.giggle(); fx.stars(x, y, 6, 30); return; }
    paint.splat(x, y, world.small * rand(0.09, 0.14), last, { face: Math.random() < 0.35 });
    audio.splat(); audio.puff(Math.floor(rand(0, 12)));
  }
  function tapMix(x, y, f) {
    const c = creatures.slice().reverse().find(o => o.state === 'home' && o.covers(x, y));
    if (c) { f.creature = c; c.squish(1); c.giggle(); c.grab(); f.grabbed = true; audio.pop(); return; }
    if (pot.covers(x, y)) {
      pot.squish(0.7);
      if (pot.paints.length === 2) { f.stir = Math.atan2(y - pot.y, x - pot.x); stirred(0.45, 1); pot.splash(pot.paints[Math.random() < 0.5 ? 0 : 1], 5, 0.8); audio.glug(); }
      else { pot.feel('laugh'); audio.giggle(); if (pot.paints.length) { pot.splash(pot.paints[0], 8); audio.glug(); } creatures.forEach(o => { if (o.state === 'home') { o.ask = 1; o.bounce(1); } }); }
      return;
    }
    const b = plan.bubble;
    if (ask && asked > 0 && Math.hypot(x - b.x, y - b.y) < b.r * 1.2) { asked = 0.35; name(ask); help(true); return; }
    const i = plan.frames.findIndex(o => Math.abs(o.x - x) < o.s * 0.6 && Math.abs(o.y - y) < o.s * 0.6);
    if (i >= 0 && round.hung[i]) { round.hung[i].jolt = 1; voice(round.hung[i].cast.card); fx.stars(x, y, 8, 30); return; }
    if (model && model.covers(x, y)) { model.dab(x, y, world.small * 0.11, last); model.poke(1.2, Math.sign(model.x - x)); fx.burst(x, y, COLORS[last].color, 30, 8); audio.splat(); audio.giggle(); return; }
    splash(x, y);
  }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    const now = performance.now(), dt = Math.max(0.004, (now - f.at) / 1000);
    f.px = f.x; f.py = f.y;
    [f.x, f.y] = spot(ev);
    const k = Math.min(1, dt * 16);
    f.vx += ((f.x - f.px) / dt - f.vx) * k; f.vy += ((f.y - f.py) / dt - f.vy) * k; f.at = now;
    if (f.old) return;
    if (state === 'mix' && f.stir != null && pot.paints.length === 2) {
      // Round and round, or just to and fro: both stir.
      const a = Math.atan2((f.y - pot.y) * 1.6, f.x - pot.x), way = Math.hypot(f.x - f.px, f.y - f.py);
      let d = a - f.stir;
      if (d > Math.PI) d -= 6.283; else if (d < -Math.PI) d += 6.283;
      f.stir = a;
      stirred(Math.min(0.22, Math.max(Math.abs(d) / 6.283, way / (pot.rx * 7))), Math.sign(d) || 1);
    } else if (state === 'wipe' && cover && cover.open) cover.wipe(f.px, f.py, f.x, f.y);
  }
  function up(ev) {
    const f = fingers.get(ev.pointerId);
    fingers.delete(ev.pointerId);
    if (!f || !f.creature) return;
    const c = f.creature;
    if (c.state !== 'held') return;
    if (state !== 'mix' || ev.type === 'pointercancel') { c.welcome(0.9); return; }
    if (performance.now() - f.at > 90) f.vx = f.vy = 0;
    if (Math.hypot(f.x - f.x0, f.y - f.y0) < 16) {
      if (pot.paints.length < 2 && tapPlaceEnabled()) dive(c);
      else { c.state = 'home'; c.bounce(1.3); c.giggle(1.2); last = c.id; audio.spring(5); if (pot.paints.length === 2) help(); }
      return;
    }
    last = c.id;
    loose(c, f);
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  // Shows where a finger could go next.
  function help(gentle = false) {
    if (flood.on) return;
    if (state === 'mix') {
      if (pot.paints.length === 2) { hint = { stir: true, x: pot.x, y: pot.y, r: pot.rx * 0.6, t: 0 }; if (!gentle) audio.shimmer(620); return; }
      // Who is still needed? After a wrong color the others sleep.
      const need = ask ? partsOf(ask).filter(id => !pot.paints.includes(id)) : creatures.map(c => c.id), wrong = ask && pot.paints.some(id => !partsOf(ask).includes(id));
      creatures.forEach(c => { const wanted = wrong || need.includes(c.id); if (c.state === 'home' && (wanted || !ask)) { c.ask = 2; c.bounce(1.2); } if (slips && ask) c.asleep = !wanted; });
      if (ask) asked = Math.max(asked, 0.3);
      if (!gentle) audio.shimmer(520);
      const c = creatures.find(o => need.includes(o.id) && o.state === 'home');
      if (c && (!ask || slips || level < 3)) hint = { x: c.x, y: c.y, r: c.r * 1.1, t: 0 };
    } else if (state === 'paint') { const b = model.bare(); if (b) hint = { x: b[0], y: b[1], r: world.small * 0.13, t: 0 }; audio.shimmer(620); model.poke(0.8); }
    else if (state === 'wipe' && cover) { const b = cover.bare(); if (b) hint = { sponge: true, x: b[0], y: b[1], r: world.small * 0.16, t: 0 }; audio.shimmer(620); }
    else if (state === 'battle' && battle && battle.bomb) { const b = battle.bomb; hint = { x: b.x, y: b.y, r: b.r * 1.2, t: 0 }; }
  }

  /* ---- the clock ---- */

  function update(dt) {
    world.time += dt; t += dt;
    jolt *= Math.exp(-7 * dt);
    fade = Math.min(1, fade + dt * 2.6);
    if (hint && (hint.t += dt) > 2.6) hint = null;
    if (!round) return;
    flood.update(dt); paint.update(dt); sparks.update(dt);
    for (const h of round.hung) h.jolt *= Math.exp(-4 * dt);
    pot.update(dt); pot.sink *= Math.exp(-7 * dt); if (pot.sink < 0.5) pot.sink = 0;
    if (model) {
      model.update(dt);
      if (model.drop < 1) { model.drop = Math.min(1, model.drop + dt / 0.5); if (model.drop === 1) { model.poke(2); world.shake(12); audio.thud(); fx.stars(model.x, model.foot, 8, world.small * 0.3); } }
    }
    for (const c of creatures) {
      if (c.state === 'held') { const f = [...fingers.values()].find(o => o.creature === c); if (f) { const k = Math.min(1, dt * 26); c.x += (f.x - c.x) * k; c.y += (f.y - c.y) * k; c.rot = clamp(f.vx * 0.0006, -0.6, 0.6); if (Math.hypot(f.x - f.x0, f.y - f.y0) > 30) world.pulse('drip', 0.13, () => paint.splat(c.x + rand(-8, 8), c.y + c.r, world.small * rand(0.02, 0.04), c.id)); } else c.welcome(0.9); }
      c.update(dt);
    }
    if (asked > 0) asked = Math.min(1, asked + dt * 2.6);
    if (state === 'sneeze') moveSneeze(dt);
    else if (state === 'paint') movePaint(dt);
    else if (state === 'alive') { act.update(dt); if (act.done) hang(); }
    else if (state === 'hang') moveHang();
    else if (state === 'battle') { for (const f of fingers.values()) if (!f.old) battle.hold(f, dt); battle.update(dt); }
    else if (state === 'burst') { cover.update(dt); battle.update(0); if (cover.open) startWipe(); }
    else if (state === 'wipe' || state === 'bow') moveCrew(dt);
    if (!fingers.size && !flood.on) { patience += dt; if (patience > (level === 1 ? 5.5 : 7)) { patience = 0; help(); } }
  }

  /* ---- drawing ---- */

  function drawFrames() {
    if (!plan || state === 'battle' || state === 'burst' || state === 'wipe' || state === 'bow') return;
    plan.frames.forEach((f, i) => {
      const h = round.hung[i], k = h ? 1 + Math.sin(world.time * 30) * h.jolt * 0.08 : i === round.i ? 1 + Math.sin(world.time * 3) * 0.03 : 1;
      drawFrame(g, f.x, f.y, f.s * k, round.room, h && `${COLORS[h.id].color}66`);
      if (h) { const { box } = h.cast, s = f.s * 0.78 * k; g.drawImage(h.cast.little(h.id), f.x - (box.l + box.r) / 2 * s, f.y + f.s * 0.36 - box.b * s, s, s); }
    });
  }
  // The dots lie behind whoever is thinking, the cloud in front.
  function drawBubble(dots) {
    if (!ask || asked <= 0 || !(state === 'mix' || state === 'sneeze')) return;
    const b = plan.bubble, { L } = world, { u } = L, k = asked < 1 ? asked * (1.8 - 0.8 * asked) : 1 + Math.sin(world.time * 3) * 0.02, r = b.r * k, [hx, hy] = [model.x - model.s * 0.3, model.foot - model.high * 0.86];
    g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(107, 74, 58, 0.7)'; g.lineWidth = 3 * u;
    const far = Math.hypot(hx - b.x, hy - b.y) || 1, ux = (hx - b.x) / far, uy = (hy - b.y) / far;
    if (dots) for (const [d, s] of [[1.2, 10], [1.48, 6]]) { g.beginPath(); g.arc(b.x + ux * r * d, b.y + uy * r * d, s * u * Math.min(1, k), 0, 7); g.fill(); g.stroke(); }
    if (dots) return;
    // A little cloud.
    g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.2, x = b.x + Math.cos(a) * r * 0.74, y = b.y + Math.sin(a) * r * 0.74; g.moveTo(x + r * 0.33, y); g.arc(x, y, r * 0.33, 0, 7); }
    g.stroke(); g.fill(); g.beginPath(); g.arc(b.x, b.y, r * 0.84, 0, 7); g.fill();
    if (LEVELS[level].things) { const s = r * 1.42; g.drawImage(art.things[ask].canvas, b.x - s / 2, b.y - s / 2, s, s); } else paint.stampOn(g, ask, 2, b.x, b.y, r * 0.86, Math.sin(world.time * 1.4) * 0.2);
    // After a slip: the two that make it.
    if (slips) partsOf(ask).forEach((id, i) => { const x = b.x + (i ? 1 : -1) * r * 0.42, y = b.y + r * 1.02; g.fillStyle = COLORS[id].color; g.strokeStyle = COLORS[id].dark; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y, r * 0.27, 0, 7); g.fill(); g.stroke(); });
  }
  function drawStand(k = 1) {
    const { L } = world, s = Math.min(model.s * 0.42, L.w * 0.42) * k;
    world.paint(g, art.stand, model.x, plan.model.foot - 4 * L.u, s);
  }
  function drawHint() {
    if (!hint) return;
    const { u } = world.L;
    if (hint.stir) {
      // A finger going round and round on the paint.
      const a = hint.t * 5, x = hint.x + Math.cos(a) * hint.r, y = hint.y + Math.sin(a) * hint.r * 0.34;
      g.strokeStyle = '#ffffff'; g.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const q = a - i * 0.13; g.globalAlpha = (1 - i / 12) * 0.85; g.lineWidth = (15 - i) * u; g.beginPath(); g.arc(hint.x + Math.cos(q) * hint.r, hint.y + Math.sin(q) * hint.r * 0.34, 0.5, 0, 7); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = '#ffe3cf'; g.strokeStyle = '#6b4a3a'; g.lineWidth = 2.6 * u;
      g.save(); g.translate(x, y); g.scale(u * 1.35, u * 1.35);
      g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(-7, -8, 0, -8); g.quadraticCurveTo(7, -8, 7, 0); g.lineTo(8, 18); g.quadraticCurveTo(24, 20, 22, 36); g.lineTo(18, 52); g.lineTo(-10, 52); g.quadraticCurveTo(-24, 34, -17, 27); g.quadraticCurveTo(-12, 25, -7, 32); g.closePath(); g.fill(); g.stroke();
      g.restore();
      return;
    }
    if (hint.sponge && cover) cover.sponge(g, hint.x + Math.sin(hint.t * 7) * hint.r * 1.2, hint.y, 0.85);
    for (let i = 0; i < 2; i++) { const k = (hint.t * 0.9 + i * 0.5) % 1; g.globalAlpha = (1 - k) * 0.95; g.lineWidth = 8 * u * (1 - k * 0.6); g.strokeStyle = i ? '#ffffff' : '#ffd93c'; g.beginPath(); g.arc(hint.x, hint.y, hint.r * (0.45 + k * 0.8), 0, 7); g.stroke(); }
    g.globalAlpha = 1;
  }
  function draw() {
    const { w, h, dpr, L } = world;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!round) { g.fillStyle = '#e3e7f8'; g.fillRect(0, 0, w, h); return; }
    if (jolt > 0.4) { const dx = (Math.random() - 0.5) * jolt, dy = (Math.random() - 0.5) * jolt; g.translate(w / 2 + dx, h / 2 + dy); g.scale(1 + jolt / w, 1 + jolt / w); g.translate(-w / 2, -h / 2); }
    if (!flood.covered) {
      paint.drawWall(g);
      drawFrames();
      const free = state === 'alive' || state === 'hang';
      drawBubble(true);
      if (model && !free) {
        drawStand();
        const k = model.drop;
        model.draw(g, { foot: model.foot - model.hop - (k < 1 ? (1 - k * k) * h * 1.1 : 0) });
      }
      drawBubble(false);
      for (const c of creatures) { c.drawTin(g); if (c.state === 'home') c.draw(g); }
      if (pot.shown && state !== 'battle') pot.draw(g);
      for (const c of creatures) if (c.state !== 'home') c.draw(g);
      if (state === 'paint') tools.draw(g, [...fingers.values()].filter(f => !f.old));
      if (state === 'alive') act.draw(g); else if (state === 'hang') model.draw(g);
      if (battle) battle.draw(g);
      if (round.crew) for (const [i, c] of round.crew.entries()) { const { box } = c.cast, s = world.small * (i ? 0.52 : 0.72) * (L.tall ? 1 : 0.9), foot = h - L.pad.bottom - (i ? 26 : 60) * L.u - c.up; g.drawImage(c.cast.little(c.id), c.x - (box.l + box.r) / 2 * s, foot - box.b * s, s, s); }
      sparks.drawSparks(g);
    }
    flood.draw(g);
    paint.drawGlass(g);
    if (cover) cover.draw(g, state === 'wipe' ? fingers.values() : []);
    drawHint();
    if (fade < 1) { g.globalAlpha = 1 - fade; g.fillStyle = '#ffffff'; g.fillRect(-20, -20, w + 40, h + 40); g.globalAlpha = 1; }
  }

  let before = performance.now(), frame = 0;
  function tick(now) {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - before) / 1000));
    before = now;
    update(dt);
    draw();
  }

  // Turned: the same animal waits again at the new size. A Safari toolbar only
  // changes the height a little; that waits.
  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !outgrown()) return;
      if (stage.clientWidth === world.w && Math.abs(stage.clientHeight / world.h - 1) < 0.16) return;
      timers.forEach(clearTimeout);
      timers.clear(); sparks.clear(); fingers.clear();
      const on = round && round.i < 3 && !round.crew ? round : null;
      size(); fx.resize();
      begin(on ? on.cards.map(c => c.id) : undefined, on ? on.room.id : undefined, on ? on.hung : null);
    }, 150);
  }
  window.addEventListener('resize', onResize);

  setReprompt(() => help());

  size();
  begin();
  frame = requestAnimationFrame(tick);
  // For the browser tests: what is where.
  root.look = () => ({
    state, level, ask, slips, covered: flood.on, room: round && round.room.id, round: round && round.i, card: model && model.cast.card.id,
    paints: creatures.map(c => ({ id: c.id, x: c.x, y: c.home.y - c.r * 0.2, r: c.r, home: c.state === 'home', asleep: c.asleep })),
    pot: pot && { x: pot.x, y: pot.y, rx: pot.rx, inside: pot.paints.slice(), mixed: pot.mixed }, model: model && { x: model.x, y: model.middle[1], share: model.share, id: model.id }, bubble: plan && plan.bubble,
    tool: tools && tools.kind, act: act && act.kind, bare: state === 'paint' && model ? model.bare() : state === 'wipe' && cover ? cover.bare() : null, wiped: cover ? cover.share : 0, hung: round ? round.hung.map(h => h.id) : [],
    targets: battle ? battle.targets() : [], bomb: battle && battle.bomb, hits: battle ? battle.hits : 0,
  });
  root.play = ({ cards, room, tool, act: trick } = {}) => { timers.forEach(clearTimeout); timers.clear(); wish = { tool, act: trick }; begin(cards, room); };

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    clearTimeout(resizeTimer);
    timers.forEach(clearTimeout);
    window.removeEventListener('resize', onResize);
    audio.stopPlayback();
    fx.stop();
    root.remove();
  };
}
