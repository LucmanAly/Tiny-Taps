// Puzzle Fit: build a toy from shapes, then ride it.
//
// Every loose shape has a face. Dropped (or thrown) into its hole it is sucked
// in, its recorded name is said and it turns into part of the toy: a circle
// becomes a wheel. The last piece wakes the toy up and the child drives it off
// (js/games/puzzle/ride.js). The picture button swaps the shape toys for a bus
// whose windows wait for animals.
//
//   load -> build -> wake -> start, ride, party, off -> the next toy
//
// Growing: level 1 has toys of three or four big pieces, holes in the color of
// their piece, and the right hole shines while a piece is carried. Level 2 has
// more pieces and plain holes. Level 3 has the biggest toys and the pieces lie
// about tilted.

import { rasterize } from '../engine/storybook.js';
import { createFx } from '../engine/fx.js';
import { createSparks } from '../engine/sparks.js';
import { quietMotion } from '../engine/calm.js';
import { childKey } from '../engine/children.js';
import { cycler, pick, randFloat as rand } from '../engine/rand.js';
import { tapPlaceEnabled } from '../engine/drag.js';
import { BUILDS, VISITORS } from '../data/builds.js';
import { animal } from '../data/animals.js';
import { MOODS, boxArt } from './puzzle/art.js';
import { TOKENS, WORDS, busBuild } from './puzzle/cast.js';
import { measure } from './puzzle/layout.js';
import { createPieces } from './puzzle/pieces.js';
import { createRide, prepareRide } from './puzzle/ride.js';
import { createScenery, waves } from './puzzle/scenery.js';
import { createToy, loadImage } from './puzzle/toy.js';

const MODE_KEY = 'tinytaps-puzzle-mode';
const LINE = '#3a3357';
const ease = k => k * k * (3 - 2 * k);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="pzSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc6f2"/><stop offset="1" stop-color="#e6f7ff"/></linearGradient>
    <clipPath id="pzCard"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath></defs>
  <g clip-path="url(#pzCard)">
    <rect x="8" y="8" width="84" height="84" fill="url(#pzSky)"/><path d="M8 72Q50 62 92 72V92H8Z" fill="#83c56c"/><path d="M8 80H92V92H8Z" fill="#9c98ad"/>
    <g stroke="#6b4a3a" stroke-width="2.4" stroke-linejoin="round">
      <path d="M29 49A20 20 0 0 1 69 49Z" fill="#fff" fill-opacity=".85" stroke-dasharray="5 4"/>
      <rect x="15" y="49" width="68" height="23" rx="8" fill="#f04e3e"/>
      <circle cx="32" cy="74" r="10.5" fill="#4d4570"/><circle cx="66" cy="74" r="10.5" fill="#4d4570"/>
      <path transform="translate(2 -13) rotate(-14 56 32)" d="M37 42A20 20 0 0 1 77 42Z" fill="#ffcf3d"/>
    </g>
    <g fill="#fff"><circle cx="32" cy="74" r="4"/><circle cx="66" cy="74" r="4"/></g>
    <g fill="#3a3357"><circle cx="51" cy="25" r="2.6"/><circle cx="62" cy="22" r="2.6"/></g><path d="M53 30q5 3 9-2" stroke="#3a3357" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </g>
</svg>`;
const BUS = `
<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="9" width="40" height="28" rx="7" fill="#f0605a" stroke="#3a3357" stroke-width="2.6"/><rect x="9" y="14" width="13" height="13" rx="3" fill="#dff4ff"/><rect x="26" y="14" width="13" height="13" rx="3" fill="#dff4ff"/>
  <path d="M11 27v-6l1.5-4 3 2.5 3-2.5 1.5 4v6zM28 27v-5q0-4 4.5-4t4.5 4v5z" fill="#3a3357"/><g fill="#3a3357"><circle cx="14" cy="38" r="5.5"/><circle cx="34" cy="38" r="5.5"/></g></svg>`;
const SHAPES = `
<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#3a3357" stroke-width="2.6" stroke-linejoin="round"><circle cx="15" cy="16" r="9.5" fill="#ff5f5f"/><rect x="26" y="25" width="17" height="17" rx="3" fill="#4fa8f5"/><path d="M14 27l10 16H4z" fill="#5fd068"/><path d="M34 4l3 6 6.5.8-4.7 4.6 1.2 6.6-6-3.2-6 3.2 1.2-6.6-4.7-4.6L31 10z" fill="#ffd93c"/></g></svg>`;

// No toy twice in a row, whatever the level does.
const pickers = new Map();
let lastBuild = null;
function nextBuild(level) {
  if (!pickers.has(level)) pickers.set(level, cycler(BUILDS.filter(b => (level === 1 ? b.level === 1 : level === 2 ? b.level <= 2 : b.level >= 2))));
  let build = pickers.get(level)();
  if (build.id === lastBuild) build = pickers.get(level)();
  lastBuild = build.id;
  return build;
}

function start(ctx) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'pz';
  const canvas = document.createElement('canvas');
  canvas.className = 'pz-play';
  const button = document.createElement('button');
  button.className = 'pz-switch';
  button.type = 'button';
  root.append(canvas);
  stage.append(root, button);
  const g = canvas.getContext('2d');

  let alive = true, visitNo = 0, round = 0;
  const timers = new Set();
  const later = (ms, fn) => {
    const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
    timers.add(id);
  };

  let animals = localStorage.getItem(childKey(MODE_KEY)) === 'animals';
  let state = 'load', t = 0, level = 1, misses = 0, moodAt = Math.floor(Math.random() * MOODS.length);
  let build = null, L = null, toy = null, pieces = null, scenery = null, ride = null, rideArt = null, box = null;
  let paths = [], shades = [], hints = new Map(), spitting = new Map(), missed = new Set(), ghost = null, picked = null;
  let jolt = 0, flash = 0, away = 0, iris = null, stats = {}, lastSpoken = -9, lastComfort = -99;

  const world = {
    w: stage.clientWidth, h: stage.clientHeight, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion(),
    font: getComputedStyle(document.body).fontFamily || 'sans-serif', audio, L: null, cam: 0, line: 0, alt: 0,
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    enter, after: later,
    flashUp() { flash = world.quiet ? 0 : 1; },
    ownSound,
    count(name) { stats[name] = (stats[name] || 0) + 1; root.dataset[name] = stats[name]; },
  };
  const fx = world.fx = createFx(root);
  const sparks = world.sparks = createSparks(world);
  for (const word of Object.values(WORDS)) audio.load(`word:${word}`, `assets/audio/animals/${word}.mp3`);

  function enter(next) { state = next; t = 0; root.dataset.state = next; }

  // A toy's own sound: a horn, a splash, or a real animal's voice.
  function ownSound() {
    const { sound } = build.go;
    if (toy && toy.visitor) audio.playVoice(`animal:${toy.visitor.id}`, { channel: 'animal', volume: 0.8 });
    if (sound.startsWith('animal:')) audio.playVoice(sound, { channel: 'animal', volume: 0.8 }); else audio[sound]();
  }
  // One recorded word, the shape's name, or the animal's own voice.
  function name(q) {
    lastSpoken = world.time;
    if (q.p.animal) audio.playVoice(`animal:${q.p.animal.id}`, { channel: 'animal', volume: 0.8 });
    else audio.playVoice(`word:${WORDS[q.word]}`, { channel: 'word' });
  }

  /* ---- a new toy ---- */

  function size() {
    world.w = stage.clientWidth; world.h = stage.clientHeight;
    world.small = Math.min(world.w, world.h);
    canvas.width = Math.floor(world.w * world.dpr);
    canvas.height = Math.floor(world.h * world.dpr);
  }
  const outgrown = () => stage.clientWidth && (stage.clientWidth !== world.w || stage.clientHeight !== world.h);

  // Every toy gets its own visit number: what was still being painted for an
  // earlier one is dropped when the child has moved on or turned the phone.
  async function setup(same = null) {
    const mine = ++visitNo;
    enter('load');
    level = difficulty();
    if (outgrown()) { size(); fx.resize(); }
    build = same || (animals ? busBuild(level) : nextBuild(level));
    const pad = getComputedStyle(root), px = side => parseFloat(pad[`padding${side}`]) || 0;
    const safe = { top: px('Top'), bottom: px('Bottom'), left: px('Left'), right: px('Right') };
    const tray = build.parts.map((_, i) => i).filter(i => !build.parts[i].fixed).sort(() => Math.random() - 0.5);
    const plan = measure(world.w, world.h, safe, build, tray);
    const mood = MOODS[moodAt];
    ride = null; ghost = null; picked = null; toy = null; pieces = null;
    hints = new Map(); spitting = new Map(); missed = new Set(); stats = {};
    fingers.clear();
    sparks.clear();
    coming.clear();
    misses = away = 0;
    for (const key of ['friends', 'jumps', 'got', 'misses']) delete root.dataset[key];
    if (build.go.sound.startsWith('animal:')) { const a = animal(build.go.sound.slice(7)); audio.load(`animal:${a.id}`, a.sound); }
    for (const p of build.parts) if (p.animal) audio.load(`animal:${p.animal.id}`, p.animal.sound);
    const [aToy, aBox, somePieces, aScenery, art] = await Promise.all([
      createToy(world, build, plan.s),
      rasterize(boxArt(plan.box.w, plan.box.h, plan.rim), world.dpr),
      createPieces(world, build, plan, level),
      createScenery(world, build.scene, mood),
      prepareRide(world, build.scene),
      ...build.parts.filter(p => p.animal).map(p => loadImage(p.animal.art).decode().catch(() => {})),
    ]);
    if (!alive || mine !== visitNo) return;
    L = world.L = plan;
    toy = aToy; box = aBox; pieces = somePieces; scenery = aScenery; rideArt = art;
    paths = build.parts.map(p => (p.animal ? null : new Path2D(p.d)));
    shades = await Promise.all(build.parts.map(p => (p.animal ? shadow(p.animal.art, p.w * L.s) : null)));
    if (!alive || mine !== visitNo) return;
    world.cam = world.alt = 0;
    world.line = L.ground;
    toy.x = L.bx + toy.ax * L.s; toy.y = L.by + toy.ay * L.s;
    Object.assign(root.dataset, { build: build.id, level, left: tray.length });
    round++;
    root.dataset.round = round;
    enter('build');
  }
  // The dark outline of an animal, for the window it belongs in.
  async function shadow(src, wide) {
    const img = loadImage(src), c = document.createElement('canvas');
    try { await img.decode(); } catch (e) { return null; }
    c.width = c.height = Math.max(8, Math.round(wide * world.dpr));
    const p = c.getContext('2d');
    p.drawImage(img, 0, 0, c.width, c.height);
    p.globalCompositeOperation = 'source-in';
    p.fillStyle = '#4d4570';
    p.fillRect(0, 0, c.width, c.height);
    return c;
  }

  // The screen closes to one of the shapes, and that shape opens on the next.
  function next(same = null) {
    if (iris) return;
    audio.whoosh();
    moodAt = (moodAt + 1) % MOODS.length;
    const token = pick([TOKENS[0], TOKENS[3], TOKENS[4], TOKENS[5]]);
    iris = { k: 0, open: false, path: new Path2D(token.d), color: token.color, x: 0.5, y: 0.45, then: () => setup(same) };
  }

  /* ---- pieces and holes ---- */

  const open = () => build.parts.map((_, j) => j).filter(j => !toy.done.has(j) && !coming.has(j));
  const coming = new Set();       // holes a piece is already flying into
  const fits = (q, j) => build.parts[j].d === q.p.d;
  const reachOf = j => Math.max(build.parts[j].w, build.parts[j].h) * L.s * 0.55 + 34;

  // The hole at a point: the right one if it is anywhere near, else whichever
  // is closest.
  function holeAt(x, y, q = null) {
    let best = null;
    for (const j of open()) {
      const c = L.at(build.parts[j]), d = Math.hypot(x - c.x, y - c.y) / reachOf(j), right = q && fits(q, j);
      if (d > 1) continue;
      const score = d - (right ? 1 : 0);
      if (!best || score < best.score) best = { j, d, right, score };
    }
    return best;
  }
  function homeOf(q) {
    const list = open().filter(j => fits(q, j));
    return list.sort((a, b) => { const p = L.at(build.parts[a]), r = L.at(build.parts[b]); return Math.hypot(p.x - q.x, p.y - q.y) - Math.hypot(r.x - q.x, r.y - q.y); })[0];
  }

  function place(q, j, slow = false) {
    if (picked === q) unpick();
    coming.add(j);
    audio.whoosh();
    pieces.goto(q, L.at(build.parts[j]), () => slam(q, j), slow);
  }
  function slam(q, j) {
    const p = build.parts[j], at = L.at(p), first = toy.done.size;
    coming.delete(j);
    q.state = 'gone';
    pieces.list.splice(pieces.list.indexOf(q), 1);
    toy.put(j);
    hints.delete(j);
    root.dataset.left = pieces.list.length;
    audio.thud();
    audio.bell(first);
    name(q);
    world.shake(9);
    fx.burst(at.x, at.y, p.color === '#ffffff' ? '#8fd3f5' : p.color, Math.max(46, Math.max(p.w, p.h) * L.s * 0.55), 14);
    fx.stars(at.x, at.y, 9, Math.max(p.w, p.h) * L.s * 0.6);
    for (const o of pieces.list) { o.hop = Math.max(o.hop, 0.8); pieces.feel(o, 'laugh', 1); }
    if (!pieces.list.length) { enter('wake'); later(430, wake); }
  }
  // Ptoo: the wrong hole spits the piece out, and its own hole waves.
  function spit(q, j) {
    const at = L.at(build.parts[j]), home = q.home;
    misses++;
    root.dataset.misses = misses;
    if (!missed.has(q.p.d)) { missed.add(q.p.d); recordOutcome(false, q.p.animal ? `animal:${q.p.animal.name}` : `shape:${q.word}`); }
    audio.raspberry(0.35, 0.17);
    audio.boing();
    spitting.set(j, 1);
    toy.squash = 0.1;
    pieces.feel(q, 'dizzy', 1.4);
    pieces.fly(q, (home.x - at.x) * 1.5 + rand(-60, 60), -world.h * 0.85);
    fx.stars(at.x, at.y, 5, 40);
    if (world.time - lastComfort > 9) { lastComfort = world.time; speech.encourage(); }
    show(q);
  }
  // Where a piece belongs, without a word: its hole shines.
  function show(q) { const j = homeOf(q); if (j != null) hints.set(j, 2.4); q.glow = 2; }

  function pickUp(q) { unpick(); picked = q; q.picked = true; }
  function unpick() { if (picked) picked.picked = false; picked = null; }

  /* ---- alive! ---- */

  function wake() {
    if (state !== 'wake') return;
    toy.alive = true;
    toy.mood = 'laugh';
    toy.squash = 0.32;
    if (build.peek) { const id = pick(VISITORS), a = animal(id); toy.visitor = { id, img: loadImage(a.art) }; audio.load(`animal:${id}`, a.sound).then(() => { if (alive && toy && toy.visitor && toy.visitor.id === id) ownSound(); }); }
    const at = toy.at(toy.ax, toy.ay - toy.mid);
    world.flashUp();
    world.shake(16);
    audio.blast();
    audio.shimmer(880);
    ownSound();
    sparks.burst(at.x, at.y, pick(['star', 'heart', 'rings']), Math.min(world.w, world.h) * 0.46);
    celebrate.burst(at.x, at.y, { count: 40, sound: false });
    recordOutcome(true, build.animals
      ? ['build:bus', ...build.parts.filter(p => p.animal && !missed.has(p.d)).map(p => `animal:${p.animal.name}`)]
      : [`build:${build.id}`, ...new Set(build.parts.filter(p => !missed.has(p.d)).map(p => `shape:${p.shape}`))]);
    later(1050, () => {
      if (state !== 'wake') return;
      ride = createRide(world, toy, scenery, rideArt, { win: () => celebrate.big({ quick: false }), done: () => next() });
      enter('start');
    });
  }

  /* ---- fingers ---- */

  const fingers = new Map();
  const spot = ev => { const b = canvas.getBoundingClientRect(); return [(ev.clientX - b.left) * world.w / b.width, (ev.clientY - b.top) * world.h / b.height]; };

  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    const f = { x, y, x0: x, y0: y, at: performance.now(), q: null };
    fingers.set(ev.pointerId, f);
    if (iris || state === 'load' || !toy) { audio.pop(); fx.stars(x, y, 4, 24); return; }
    if (ride && state !== 'wake') { f.ride = true; ride.down(x, y); return; }
    if (state !== 'build') { audio.pop(); fx.stars(x, y, 5, 30); toy.squash = 0.14; return; }
    ghost = null;
    const q = pieces.under(x, y);
    if (q) {
      f.q = q; f.was = picked === q;
      unpick();
      pieces.lift(q, x, y);
      audio.pop();
      return;
    }
    const hole = holeAt(x, y);
    if (hole && picked) { const p = picked; unpick(); send(p, hole.j); return; }
    if (hole) {
      // An empty hole calls for its piece.
      const own = pieces.list.find(o => o.state === 'home' && fits(o, hole.j));
      hints.set(hole.j, 1.2);
      audio.bell(hole.j);
      if (own) { own.hop = 1; own.glow = 1.5; pieces.feel(own, 'laugh', 1.2); }
      return;
    }
    if (picked) unpick();
    if (toy.touched(x, y) && toy.done.size) { toy.squash = 0.2; audio.squeak(); fx.stars(x, y, 5, 30); return; }
    if (y > world.line && build.scene !== 'sea' && build.scene !== 'under') { fx.flower(x, y); audio.bell(Math.floor(rand(0, 8))); }
    else if (build.scene === 'sea' || build.scene === 'under') { fx.bubbles(x, y, 4, 12); audio.glug(); }
    else { fx.stars(x, y, 6, 30); audio.bell(Math.floor(rand(0, 8))); }
  }
  function send(q, j) {
    if (fits(q, j)) { place(q, j, true); return; }
    const at = L.at(build.parts[j]);
    audio.whoosh();
    pieces.goto(q, at, () => spit(q, j), true);
  }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    [f.x, f.y] = spot(ev);
    if (f.ride) { if (ride) ride.move(f.x, f.y); return; }
    if (f.q && f.q.state === 'held') pieces.carry(f.q, f.x, f.y);
  }
  function up(ev) {
    const f = fingers.get(ev.pointerId);
    fingers.delete(ev.pointerId);
    if (!f) return;
    if (f.ride) { if (ride) ride.up(); return; }
    const { q } = f;
    if (!q || q.state !== 'held') return;
    if (state !== 'build' || ev.type === 'pointercancel') { pieces.rest(q); return; }
    if (Math.hypot(f.x - f.x0, f.y - f.y0) < 12 && performance.now() - f.at < 500) { tapped(q, f.was); return; }
    drop(q);
  }
  // A tap says what it is. With tap-to-place on, the next tap says where to.
  function tapped(q, again) {
    pieces.rest(q);
    name(q);
    q.hop = 1;
    pieces.feel(q, 'laugh', 1.4);
    fx.stars(q.x, q.y, 4, 40);
    if (level === 1 || again) show(q);
    if (tapPlaceEnabled() && !again) pickUp(q);
  }
  function drop(q) {
    const hole = holeAt(q.x, q.y, q);
    if (hole && hole.right) { place(q, hole.j); return; }
    const go = pieces.release(q);
    if (go.v > world.h * 0.75) { audio.whoosh(); audio.giggle(); pieces.feel(q, 'laugh', 1.5); pieces.fly(q, go.vx, go.vy); return; }
    if (hole) { spit(q, hole.j); return; }
    pieces.rest(q);
    audio.pluck();
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  button.addEventListener('pointerdown', ev => {
    ev.stopPropagation();
    if (iris) return;
    animals = !animals;
    try { localStorage.setItem(childKey(MODE_KEY), animals ? 'animals' : 'shapes'); } catch (e) { /* optional */ }
    label();
    audio.chime();
    next();
  });
  function label() {
    button.innerHTML = animals ? SHAPES : BUS;
    button.setAttribute('aria-label', animals ? 'Build with shapes' : 'Animal bus');
    root.dataset.mode = animals ? 'animals' : 'shapes';
  }

  /* ---- the clock ---- */

  const LIVE = ['build', 'wake'];
  function update(dt) {
    world.time += dt;
    t += dt;
    jolt *= Math.exp(-6 * dt);
    flash = Math.max(0, flash - dt * 3.4);
    for (const [j, v] of hints) if (v - dt <= 0) hints.delete(j); else hints.set(j, v - dt);
    for (const [j, v] of spitting) if (v - dt * 3 <= 0) spitting.delete(j); else spitting.set(j, v - dt * 3);
    if (toy) {
      const held = pieces.list.find(q => q.state === 'held'), f = [...fingers.values()].pop();
      const eye = f || (held ? held : null), c = eye && toy.at(...(build.face || [toy.ax, toy.ay - toy.mid]));
      toy.look = eye ? [clamp((eye.x - c.x) / 140, -1, 1), clamp((eye.y - c.y) / 140, -1, 1)] : [ride ? 0.8 : 0, 0];
      if (ride) ride.update(dt);
      toy.update(dt);
      pieces.update(dt, f);
      if (state === 'build') {
        for (const q of pieces.list) {
          const near = q.state === 'held' || q.state === 'air' ? holeAt(q.x, q.y, q) : null;
          if (!near || !near.right) continue;
          // Close enough: the hole pulls it in.
          const pull = q.state === 'air' ? 0.62 : 0.42, moved = q.state === 'air' || (q.grow > 0.6 && Math.hypot(q.fx - q.trail[0][0], q.fy - q.trail[0][1]) + Math.abs(q.y - q.home.y) > 14);
          if (near.d < pull && moved) place(q, near.j); else if (near.d < 0.95) hints.set(near.j, Math.max(hints.get(near.j) || 0, 0.12));
        }
        if (level === 1 && held) { const j = homeOf(held); if (j != null) hints.set(j, Math.max(hints.get(j) || 0, 0.12)); }
      }
      if (!LIVE.includes(state) && state !== 'load') away = Math.min(1, away + dt * 2.2);
    }
    if (ghost) { ghost.t += dt; if (ghost.t > 1.9) ghost = null; }
    sparks.update(dt);
    if (iris) {
      if (!iris.open) {
        iris.k = Math.min(1, iris.k + dt / 0.45);
        if (iris.k === 1 && !iris.busy) { iris.busy = true; const now = iris; Promise.resolve(iris.then()).then(() => { now.open = true; }); }
      } else if ((iris.k -= dt / 0.55) <= 0) iris = null;
    }
  }

  /* ---- the picture ---- */

  function drawHole(j) {
    const p = build.parts[j], q = picked || pieces.list.find(o => o.state === 'held');
    const hint = hints.get(j), spitK = spitting.get(j) || 0, call = hint || (picked && 0.6);
    const beat = call ? Math.sin(world.time * 9) * 0.045 : 0;
    g.save();
    g.translate(p.x, p.y);
    g.scale(1 + beat + spitK * 0.18, 1 + beat - spitK * 0.12);
    if (p.animal) {
      const art = shades[j];
      if (hint) { g.fillStyle = '#fff0a0'; g.beginPath(); g.arc(0, 0, p.w * 0.47, 0, 7); g.fill(); }
      if (art) { g.globalAlpha = 0.72; g.drawImage(art, -p.w / 2, -p.h / 2, p.w, p.h); }
      g.restore();
      return;
    }
    const path = paths[j];
    g.fillStyle = '#fffaf0'; g.globalAlpha = 0.9; g.fill(path);
    if (level === 1 && p.color !== '#ffffff') { g.fillStyle = p.color; g.globalAlpha = 0.42; g.fill(path); }
    if (hint) { g.fillStyle = '#ffe36a'; g.globalAlpha = 0.55 + Math.sin(world.time * 9) * 0.25; g.fill(path); }
    g.globalAlpha = 1;
    // Sunk into the picture: a shadow under its upper edge.
    g.save(); g.clip(path); g.translate(0, 5); g.strokeStyle = 'rgba(70, 40, 60, 0.3)'; g.lineWidth = 13; g.stroke(path); g.restore();
    g.setLineDash([12, 9]); g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineDashOffset = hint || q ? -world.time * 30 : 0;
    g.strokeStyle = hint ? '#ff7a1a' : LINE; g.lineWidth = hint ? 7 : 4.5; g.stroke(path);
    g.setLineDash([]);
    g.restore();
  }

  function drawBox() {
    if (!box || away >= 1) return;
    const e = ease(away), [vx, vy, vw, vh] = box.vb;
    const x = L.box.x + (L.tall ? 0 : e * (L.w - L.box.x + 30)), y = L.box.y + (L.tall ? e * (L.h - L.box.y + 30) : 0);
    g.drawImage(box.canvas, x + vx, y + vy, vw, vh);
  }

  function drawIris() {
    if (!iris) return;
    const { w, h } = world, r = Math.hypot(w, h) * 1.15 * (1 - ease(iris.k)) ** 1.4;
    g.save();
    g.fillStyle = iris.color;
    if (r < 2) { g.fillRect(0, 0, w, h); g.restore(); return; }
    const hole = new Path2D();
    hole.addPath(iris.path, new DOMMatrix().translate(w * iris.x, h * iris.y).rotate((1 - iris.k) * 40 - 20).scale(r));
    hole.rect(-10, -10, w + 20, h + 20);
    g.fill(hole, 'evenodd');
    g.restore();
  }

  function draw() {
    const { w, h, dpr } = world;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!toy || !scenery || !L) { g.fillStyle = iris ? iris.color : '#bfe6fa'; g.fillRect(0, 0, w, h); return; }
    if (jolt > 0.4) g.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
    const unit = world.small / 390, rise = ride ? ride.rise : build.scene === 'sea' ? x => waves(x, world.time, unit) * 0.45 : () => 0;
    const line = world.line + world.alt * h * 1.25;
    scenery.back(g, world.cam, world.line, world.alt, world.time);
    scenery.ground(g, world.cam, line, rise, false);
    if (ride) ride.drawBack(g);
    sparks.drawFire(g);
    if (!ride && build.ground != null && build.scene !== 'sea') { g.fillStyle = 'rgba(50, 40, 60, 0.16)'; g.beginPath(); g.ellipse(toy.x, toy.y + 3, toy.width * toy.k * 0.44, 9 * unit, 0, 0, 7); g.fill(); }
    toy.draw(g, ride ? null : (_, j) => drawHole(j));
    toy.drawFriends(g);
    if (ride) ride.drawFront(g);
    if (build.scene === 'sea') scenery.ground(g, world.cam, line, rise, true);
    sparks.drawSmoke(g);
    if (ride) scenery.close(g, world.cam, line, world.alt);
    drawBox();
    if (ghost && state === 'build') {
      const k = ease(clamp((ghost.t - 0.15) / 1.1, 0, 1)), to = L.at(build.parts[ghost.j]);
      pieces.ghost(g, ghost.q, ghost.q.x + (to.x - ghost.q.x) * k, ghost.q.y + (to.y - ghost.q.y) * k - Math.sin(k * Math.PI) * h * 0.05, L.t + (L.s - L.t) * k, 0.62 * Math.min(1, (1.9 - ghost.t) * 3));
    }
    for (const q of pieces.list) pieces.draw(g, q);
    if (ride) ride.drawSplats(g);
    sparks.drawSparks(g);
    if (flash) { g.globalAlpha = flash * 0.5; g.fillStyle = '#fffbe0'; g.fillRect(-20, -20, w + 40, h + 40); g.globalAlpha = 1; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawIris();
  }

  let last = performance.now(), frame = 0;
  function tick(now) {
    if (!alive) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt);
    draw();
    frame = requestAnimationFrame(tick);
  }

  // Turned: the same toy starts over at the new size (a ride makes way for the
  // next toy). A Safari toolbar sliding in or out only changes the height a
  // little; that waits for the next toy.
  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !outgrown()) return;
      if (stage.clientWidth === world.w && Math.abs(stage.clientHeight / world.h - 1) < 0.16) return;
      const same = ['load', 'build'].includes(state) ? build : null;
      iris = null;
      coming.clear();
      timers.forEach(clearTimeout);
      timers.clear();
      setup(same);
    }, 150);
  }
  window.addEventListener('resize', onResize);

  // Nobody has touched anything for a while: a see-through piece shows the way.
  setReprompt(() => {
    if (state !== 'build' || iris || fingers.size) return;
    const q = picked || pick(pieces.list.filter(o => o.state === 'home')), j = q && homeOf(q);
    if (j == null) return;
    q.hop = 1;
    q.glow = 2;
    pieces.feel(q, 'laugh', 1.6);
    audio.squeak();
    hints.set(j, 2.2);
    ghost = { q, j, t: 0 };
  });

  size();
  label();
  setup();
  frame = requestAnimationFrame(tick);
  // For the browser tests: what is where.
  root.look = () => ({
    state, level, build: build && build.id, busy: !!iris, misses,
    pieces: pieces && L ? pieces.list.map(q => ({ i: q.i, shape: q.word, d: q.p.d, x: q.x, y: q.y, w: q.p.w * q.k, h: q.p.h * q.k, state: q.state })) : [],
    holes: toy && L ? build.parts.map((p, j) => ({ j, d: p.d, shape: p.shape, ...L.at(p), w: p.w * L.s, h: p.h * L.s })).filter(o => !toy.done.has(o.j)) : [],
    ride: ride && ride.look(), box: L && L.box, line: world.line,
  });

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    clearTimeout(resizeTimer);
    timers.forEach(clearTimeout);
    window.removeEventListener('resize', onResize);
    fx.stop();
    root.remove();
  };
}

export default { id: 'puzzle', title: 'Puzzle Fit', icon: ICON, start };
