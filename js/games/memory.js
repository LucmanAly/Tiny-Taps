// Matching: a picnic where everybody hides and waits for their other half.
//
// Tap a lid and it flies off: somebody shoots out on a spring. Find the same
// one again and the two leap into each other's arms, as big as the screen.
// Two that do not match get a cream pie, a dizzy spin or a sneeze that lifts
// everybody's lid. When all have found each other the blanket turns out to be
// a trampoline and throws them higher and higher, to the moon and back into
// the cake, and somebody licks the screen clean for the next picnic.
//
//   load -> drop -> find -> jump -> cream -> drop ...
//
// Growing: level 1 has two or three pairs and helps a child who waits, level 2
// has up to five, some of them a big one and a little one, level 3 has up to
// six, and sometimes one of a pair is only a shadow.

import { rasterize } from '../engine/storybook.js';
import { createFx } from '../engine/fx.js';
import { createSparks } from '../engine/sparks.js';
import { quietMotion } from '../engine/calm.js';
import { cycler, pick, randFloat as rand, shuffle } from '../engine/rand.js';
import { CAST, KINDS, PLACES, PLAN, alike } from './memory/cast.js';
import { FOOD_COLORS, blanketArt, cakeArt, foodArt, pieArt, placeArt } from './memory/art.js';
import { createBoxes, cutout } from './memory/boxes.js';
import { createCloth } from './memory/cloth.js';
import { createCream } from './memory/cream.js';
import { createFlight } from './memory/flight.js';
import { createHug } from './memory/hug.js';
import { createSky } from './memory/sky.js';
import { measure } from './memory/layout.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <clipPath id="mmCard"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath>
  <g clip-path="url(#mmCard)">
    <rect x="8" y="8" width="84" height="84" fill="#a6dcf8"/><path d="M8 58Q50 48 92 58V92H8Z" fill="#8fce74"/>
    <path d="M14 66H86L94 94H6Z" fill="#fff6ea"/><path d="M26 66h12l-3 28H20zM50 66h12l5 28H51zM74 66h12l8 28H82zM12 75h76l3 9H9z" fill="#ef5a55" opacity=".6"/>
    <image href="assets/animal-art/pig.webp" x="8" y="18" width="42" height="42"/>
    <image href="assets/animal-art/pig.webp" transform="translate(100 0) scale(-1 1)" x="8" y="18" width="42" height="42"/>
    <g stroke="#6b4a3a" stroke-width="2.6" stroke-linejoin="round"><path d="M13 58Q30 66 47 58L43 80Q30 84 17 80Z" fill="#dcab76"/><path d="M53 58Q70 66 87 58L83 80Q70 84 57 80Z" fill="#dcab76"/></g>
    <path d="M50 30C41 22 42 13 50 19C58 13 59 22 50 30Z" fill="#ff5f7e" stroke="#fff" stroke-width="2"/>
  </g>
</svg>`;

const nextPlace = cycler(PLACES), nextKind = cycler(KINDS), nextAnimal = cycler(CAST), nextGag = cycler(['sneeze', 'pie', 'dizzy']);

function start(ctx) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'mm';
  const canvas = document.createElement('canvas');
  canvas.className = 'mm-play';
  root.append(canvas);
  stage.append(root);
  const g = canvas.getContext('2d');

  let alive = true, visitNo = 0, turn = 0, planned = 0;
  const timers = new Set();
  const later = (ms, fn) => {
    const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
    timers.add(id);
  };

  let state = 'load', t = 0, level = 1, scene = null, hugs = [], flight = null, foods = [], pies = [];
  let first = null, odd = null, waited = 0, slips = 0, found = 0, jolt = 0, lastComfort = -99, looks = 'twins', bells = 0;

  const world = {
    w: stage.clientWidth, h: stage.clientHeight, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion(),
    font: getComputedStyle(document.body).fontFamily || 'sans-serif', audio, L: null, cloth: null,
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    after: later, feast,
  };
  const fx = world.fx = createFx(root);
  const sparks = world.sparks = createSparks(world);
  const cream = createCream(world);
  let dishes = null;                  // food, pie and cake, painted once

  function enter(next) { state = next; t = 0; root.dataset.state = next; }

  // An animal's own voice; the quiet ones make another sound.
  function say(who, small = false) {
    if (who.sound && audio.playVoice(`animal:${who.id}`, { channel: 'animal', volume: 0.85, rate: small ? 1.35 : 1 })) return;
    if (who.id === 'shark' || who.id === 'turtle') audio.glug();
    else if (who.id === 'butterfly') audio.chirp();
    else if (who.id === 'dinosaur') audio.burp();
    else audio.greet();
  }

  /* ---- a new picnic ---- */

  function size() {
    world.w = stage.clientWidth; world.h = stage.clientHeight;
    world.small = Math.min(world.w, world.h);
    canvas.width = Math.floor(world.w * world.dpr);
    canvas.height = Math.floor(world.h * world.dpr);
  }
  const outgrown = () => stage.clientWidth && (stage.clientWidth !== world.w || stage.clientHeight !== world.h);

  function guests() {
    level = difficulty();
    if (level !== planned) { planned = level; turn = 0; }
    const plan = PLAN[level], count = plan.pairs[Math.min(turn, plan.pairs.length - 1)];
    looks = plan.looks[turn % plan.looks.length];
    turn++;
    const pairs = [];
    for (let tries = 0; pairs.length < count && tries < 60; tries++) {
      const one = nextAnimal();
      if (!pairs.includes(one) && (level > 2 || pairs.every(o => !alike(o, one)))) pairs.push(one);
    }
    return shuffle(pairs.flatMap(who => [
      { who, scale: looks === 'sizes' ? 1.1 : 1 },
      { who, scale: looks === 'sizes' ? 0.64 : 1, shadow: looks === 'shadow' },
    ]));
  }

  // Resolves once the picnic is painted. Each one gets its own visit number:
  // what is still being painted for an earlier one is dropped.
  async function prepare(who = guests()) {
    const mine = ++visitNo;
    if (outgrown()) { size(); fx.resize(); }
    const pad = getComputedStyle(root), px = side => parseFloat(pad[`padding${side}`]) || 0;
    const L = measure(world.w, world.h, { top: px('Top'), bottom: px('Bottom'), left: px('Left'), right: px('Right') }, who.length);
    const place = nextPlace(), kind = nextKind(), k = Math.min(0.92 * L.wide(L.bottom) / 200, L.h * 0.62 / 222);
    for (const { who: a } of who) if (a.sound) audio.load(`animal:${a.id}`, a.sound);
    if (!dishes) dishes = Promise.all([Promise.all(foodArt().map(d => rasterize(d, L.u * world.dpr * 1.3))), rasterize(pieArt(), L.u * world.dpr * 1.2), rasterize(cakeArt(), k * world.dpr)]);
    world.L = L;
    const [picture, blanket, boxes, sky, [food, pie, cake]] = await Promise.all([
      rasterize(placeArt(place, L), world.dpr), rasterize(blanketArt(place, L), world.dpr),
      createBoxes(world, L, { who, kind }), createSky(world, place, L), dishes,
    ]);
    if (!alive || mine !== visitNo) return null;
    return { who, L, place, kind, picture, blanket, boxes, sky, food, pie, cake, k, pairs: who.length / 2, cloth: createCloth(world) };
  }

  function open(next) {
    scene = next;
    world.L = scene.L; world.cloth = scene.cloth;
    hugs = []; flight = null; foods = []; pies = [];
    first = odd = null;
    slips = found = waited = 0;
    Object.assign(root.dataset, { level, look: looks, pairs: scene.pairs, found, misses: 0 });
    root.dataset.round = Number(root.dataset.round || 0) + 1;
  }

  // Everybody falls out of the sky onto the blanket, waves, and hides.
  function drop() {
    enter('drop');
    const { list } = scene.boxes, mine = visitNo, gap = 130;
    const ok = fn => () => { if (mine === visitNo && scene && scene.boxes.list === list) fn(); };
    list.forEach((b, i) => later(120 + i * gap, ok(() => { scene.boxes.drop(b); audio.bell(i % 12); })));
    const all = 120 + list.length * gap + 620;
    later(all, ok(() => { say(pick(list).who); list.forEach((b, i) => { b.vlean += i % 2 ? 4 : -4; b.kick = { wait: i * 0.05, v: world.h * 0.3 }; }); }));
    const hide = all + PLAN[level].show * 1000;
    list.forEach((b, i) => later(hide + i * 90, ok(() => scene.boxes.shut(b))));
    later(hide + list.length * 90 + 330, ok(() => { if (state === 'drop') enter('find'); }));
  }

  /* ---- food, always food ---- */

  function feast(x, y, count, cam = 0, only = null) {
    const n = world.quiet ? Math.ceil(count / 3) : count, { h, small } = world;
    for (let i = 0; i < n && foods.length < 46; i++) {
      foods.push({ i: only ?? Math.floor(rand(0, 8)), x: x + rand(-20, 20), y: y - cam, vx: rand(-0.75, 0.75) * small, vy: -rand(0.55, 1.35) * h, rot: rand(0, 6), vr: rand(-9, 9), s: small * rand(0.09, 0.14), age: 0, hops: 0, floor: rand(scene.L.top + (scene.L.bottom - scene.L.top) * 0.12, scene.L.bottom - 6) });
    }
  }
  function moveFood(dt) {
    const { h, w } = world, G = h * 2.7;
    for (const f of foods) {
      f.age += dt;
      f.vy += G * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      if (f.x < 12 || f.x > w - 12) { f.vx *= -0.7; f.x = clamp(f.x, 12, w - 12); }
      if (f.vy > 0 && f.y > f.floor - f.s * 0.4 && f.hops < 3 && !flight) {
        f.y = f.floor - f.s * 0.4; f.vy *= -(f.hops ? 0.42 : 0.58); f.vx *= 0.6; f.vr *= 0.5; f.hops++;
        if (f.hops === 1) scene.cloth.poke(f.x, 5, 0.05);
        if (f.hops === 3) { f.vx = f.vy = f.vr = 0; f.still = true; }
      }
      if (f.still) { f.vy = 0; f.y = f.floor - f.s * 0.4 + scene.cloth.at(f.x) * 0.9; }
    }
    foods = foods.filter(f => f.age < (f.still || f.hops ? 3.4 : 6) && (f.y < h + 60));
  }
  function eatAt(x, y) {
    const i = foods.findIndex(f => Math.hypot(f.x - x, f.y + (flight ? flight.cam : 0) - y) < f.s * 0.6 + 12);
    if (i < 0) return false;
    const [f] = foods.splice(i, 1);
    audio.chomp();
    fx.crumbs(x, y, FOOD_COLORS[f.i], 12);
    return true;
  }

  /* ---- looking for each other ---- */

  // The whole blanket jumps when something lands on it.
  function ripple(x, y, power, except = null) {
    scene.cloth.poke(x, power * 20 * scene.L.u, 0.09);
    for (const b of scene.boxes.list) {
      const d = Math.hypot(b.x - x, b.y - y) / world.small;
      if (b !== except && d < 1.1) b.kick = { wait: d * 0.22, v: world.h * 0.42 * power * Math.exp(-d * 2.1) };
    }
  }

  function tapBox(b) {
    const m = scene.boxes.middle(b);
    if (b.state === 'found') {
      b.vhop = -world.h * 1.05;
      say(b.who, b.small); audio.boing();
      fx.hearts(m.x, m.y, 5);
      ripple(b.x, b.y, 0.7, b);
      return;
    }
    if (b.state === 'out' || b.state === 'in') {
      b.vout += 6; b.vlean += rand(-5, 5);
      say(b.who, b.small); audio.squeak();
      fx.stars(m.x, m.y, 5, b.s * 0.3);
      return;
    }
    if (odd) settle();
    const twin = scene.boxes.list.find(o => o !== b && o.who === b.who);
    scene.boxes.open(b);
    audio.spring(bells++ % 5);
    later(130, () => say(b.who, b.small));
    ripple(b.x, b.y, 0.8, b);
    fx.crumbs(b.x, b.y - b.rim, b.color, 14);
    fx.stars(b.x, b.y - b.rim - b.s * 0.4, 8, b.s * 0.5);
    feast(b.x, b.y - b.rim, 2);
    waited = 0;
    if (!first) { first = b; b.seen = true; return; }
    const one = first;
    first = null;
    if (twin === one) { b.seen = true; later(430, () => meet(one, b)); return; }
    // It only counts as a slip if the other half had shown itself before.
    const known = scene.boxes.list.find(o => o !== one && o.who === one.who).seen || b.seen;
    b.seen = true;
    odd = { a: one, b, t: 0, gag: level === 1 && !odd && slips === 0 && !known ? 'sneeze' : nextGag(), step: 0 };
    root.dataset.misses = Number(root.dataset.misses) + 1;
    if (known && ++slips > scene.pairs) recordOutcome(false, one.who.name);
  }

  function meet(a, b) {
    if (!scene || a.state === 'found' || b.state === 'found') return;
    const step = found++;
    root.dataset.found = found;
    say(a.who);
    audio.whoosh();
    const hug = createHug(world, scene.boxes, a, b, {
      step,
      back() {
        a.away = b.away = false;
        a.vhop = b.vhop = -world.h * 0.2;
        audio.thud(); audio.chomp();
        ripple((a.x + b.x) / 2, (a.y + b.y) / 2, 0.8);
        if (found === scene.pairs && !hugs.some(o => o !== hug && !o.over)) everybody();
      },
    });
    a.away = b.away = true;
    const food = Math.floor(rand(0, 8));
    // A shadow has found out who it is.
    for (const o of [a, b]) if (o.shadow) cutout(o.who, o.size, world.dpr).then(art => { if (art) o.art = art; });
    for (const o of [a, b]) { fx.burst(o.x, o.y - o.s * 0.3, o.color, o.s * 0.5, 12); scene.boxes.clear(o, food); }
    hugs.push(hug);
  }

  // Not the same: something silly happens, and down they go again.
  function gag(dt) {
    const o = odd, { boxes } = scene;
    o.t += dt;
    if (o.step === 0 && o.t > 0.62) {
      o.step = 1;
      if (world.time - lastComfort > 9) { lastComfort = world.time; speech.encourage(); }
      if (o.gag === 'pie') {
        for (const b of [o.a, o.b]) pies.push({ b, x: b.x < world.w / 2 ? -50 : world.w + 50, y: world.h * 0.4, x0: b.x < world.w / 2 ? -50 : world.w + 50, y0: world.h * rand(0.2, 0.6), t: 0 });
        audio.whoosh();
      } else if (o.gag === 'dizzy') {
        o.a.spin = o.b.spin = 1;
        audio.boing(); audio.shimmer(520); audio.giggle();
        for (const b of [o.a, o.b]) { const m = boxes.middle(b); fx.stars(m.x, m.y - b.size * 0.4, 8, b.s * 0.4); }
      } else o.b.puffed = 0.01;
    }
    if (o.gag === 'sneeze' && o.step === 1) {
      o.b.puffed = Math.min(1, o.b.puffed + dt * 2.4);
      if (o.t > 1.1) {
        // Ah... choo! Everybody's lid flies up, and there they all are.
        o.step = 2;
        o.b.puffed = 0; o.b.vout = 6; o.b.vlean = 9;
        const m = boxes.face(o.b);
        audio.raspberry(0.45, 0.2); audio.splat();
        fx.splash(m.x, m.y, 16, 1.1);
        world.shake(10);
        for (const b of boxes.list) if (b.state === 'shut') { later(60 + Math.hypot(b.x - m.x, b.y - m.y) * 0.25, () => { if (b.state === 'shut') { boxes.peek(b); audio.squeak(); } }); }
      }
    }
    if (o.t > (o.gag === 'sneeze' ? 2.1 : 1.95)) settle();
  }
  function settle() {
    if (!odd) return;
    const { a, b } = odd;
    odd = null;
    scene.boxes.shut(a); scene.boxes.shut(b);
  }
  function movePies(dt) {
    for (const p of pies) {
      p.t += dt / 0.34;
      const f = scene.boxes.face(p.b), k = Math.min(1, p.t);
      p.x = p.x0 + (f.x - p.x0) * k; p.y = p.y0 + (f.y - p.y0) * k - Math.sin(k * Math.PI) * world.h * 0.14;
      if (p.t >= 1) {
        if (p.b.state === 'out') { p.b.cream = 1; p.b.vlean = (p.x0 < 0 ? 1 : -1) * 8; p.b.vout -= 3; }
        audio.splat(); audio.giggle();
        world.shake(8);
        fx.crumbs(f.x, f.y, '#fffaf2', 20);
      }
    }
    pies = pies.filter(p => p.t < 1);
  }
  // Whoever is out gets help from the other half: it shivers and giggles.
  function call(peek) {
    if (state !== 'find' || odd) return;
    const shut = scene.boxes.list.filter(b => b.state === 'shut'), b = first ? shut.find(o => o.who === first.who) : pick(shut);
    if (!b) return;
    b.shiver = 1.1;
    audio.giggle();
    if (first) first.vlean += 4;
    if (peek) scene.boxes.peek(b);
  }

  /* ---- all together now ---- */

  function everybody() {
    if (state === 'jump') return;
    enter('jump');
    const names = [...new Set(scene.who.map(o => o.who.name))];
    recordOutcome(true, names);
    settle();
    hugs = [];
    later(260, () => {
      const last = scene.boxes.list[0].who;
      cream.prepare();
      flight = createFlight(world, scene.boxes, scene.sky, {
        splat() {
          audio.splat(); audio.boom(); world.shake(24);
          cream.pour(pick(scene.who).who || last, () => next());
          enter('cream');
          later(330, () => { flight = null; foods = []; celebrate.big(); });
          // The next picnic is laid while nobody can see it.
          later(420, () => { upcoming = prepare().then(ready => { if (ready && state === 'cream') open(ready); return ready; }); });
        },
      });
    });
  }
  let upcoming = null;
  // The cream is off: the next picnic has been lying under it for a while.
  async function next() {
    const ready = await (upcoming || prepare());
    upcoming = null;
    if (!alive || !ready) return;
    if (scene !== ready) open(ready);
    drop();
  }

  /* ---- fingers ---- */

  const fingers = new Map();
  const spot = ev => { const b = canvas.getBoundingClientRect(); return [(ev.clientX - b.left) * world.w / b.width, (ev.clientY - b.top) * world.h / b.height]; };

  // The box or animal nearest to the finger, of all it could mean.
  function boxAt(x, y) {
    let best = null, least = 1;
    for (const b of scene.boxes.list) {
      if (b.state === 'empty' || b.away) continue;
      const m = scene.boxes.middle(b), foot = scene.boxes.foot(b);
      const d = Math.min(Math.max(Math.abs(x - b.x) / (b.s * 0.56), Math.abs(y - (foot - b.s * 0.42)) / (b.s * 0.62)),
        b.out > 0.5 || b.state === 'found' ? Math.hypot(x - m.x, y - m.y) / (b.size * 0.42) : 9);
      if (d < least) { least = d; best = b; }
    }
    return best;
  }

  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    fingers.set(ev.pointerId, { x, y });
    if (!scene) { audio.pop(); fx.stars(x, y, 4, 24); return; }
    if (cream.on) {
      if (cream.covered) cream.wipe(x, y, x, y, world.small * 0.13);
      audio.squeak(); fx.crumbs(x, y, '#fff9f0', 7);
      return;
    }
    if (flight) { if (!eatAt(x, y)) flight.tap(x, y); return; }
    const hug = hugs.find(o => !o.over && o.touched(x, y));
    if (hug) { hug.tickle(x, y); return; }
    const b = boxAt(x, y);
    if (b && (state === 'find' || b.state !== 'shut')) { tapBox(b); return; }
    if (eatAt(x, y)) return;
    const { sun, clouds } = scene.sky;
    if (!scene.place.dark && Math.hypot(x - sun.x, y - sun.y) < sun.r + 16) { sun.hop = 1; sun.mood = 'laugh'; audio.giggle(); fx.stars(x, y, 8, 50); return; }
    if (y < scene.L.top) {
      const c = clouds.slice(0, 2).find(o => Math.abs(o.x * world.w - x) < 70 * scene.L.u && Math.abs(scene.sky.at(o.up, 0) - y) < 45 * scene.L.u);
      if (c) c.hit = 0.8;
      fx.bubbles(x, y, 4, 15); audio.pop();
      return;
    }
    // Anywhere on the blanket: it is a trampoline, after all.
    ripple(x, y, 1);
    audio.boing();
    feast(x, y, 3);
  }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    const [x, y] = spot(ev);
    if (cream.on && cream.covered) {
      if (Math.hypot(x - f.x, y - f.y) > 4) { cream.wipe(f.x, f.y, x, y); f.run = (f.run || 0) + Math.hypot(x - f.x, y - f.y); if (f.run > world.small * 0.32) { f.run = 0; audio.squeak(); fx.crumbs(x, y, '#fff9f0', 4); } } else return;
    }
    f.x = x; f.y = y;
  }
  const up = ev => fingers.delete(ev.pointerId);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  /* ---- the clock ---- */

  function update(dt) {
    world.time += dt;
    t += dt;
    jolt *= Math.exp(-6 * dt);
    if (scene) {
      scene.sky.update(dt);
      scene.cloth.update(dt);
      scene.boxes.update(dt);
      moveFood(dt);
      if (pies.length) movePies(dt);
      if (odd) gag(dt);
      for (const h of hugs) h.update(dt);
      hugs = hugs.filter(h => !h.over);
      if (flight) flight.update(dt);
      if (state === 'find' && first && !odd) {
        // Little ones are helped before they lose heart.
        waited += dt;
        if (waited > [2.4, 6, 11][level - 1]) { waited = -1.5; call(level === 1); }
      }
    }
    cream.update(dt);
    sparks.update(dt);
  }

  function draw() {
    const { w, h, dpr } = world;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!scene) { g.fillStyle = '#a6dcf8'; g.fillRect(0, 0, w, h); return; }
    if (jolt > 0.4) g.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
    const cam = flight ? flight.cam : 0, { boxes, L } = scene, f = [...fingers.values()].pop();
    scene.sky.draw(g, cam, f ? [clamp((f.x - scene.sky.sun.x) / 140, -1, 1), clamp((f.y - scene.sky.sun.y) / 140, -1, 1)] : [0, 0.5]);
    if (cam < h * 1.2) {
      g.save();
      g.translate(0, cam);
      const put = art => art && g.drawImage(art.canvas, ...art.vb);
      if (scene.picture) { const [vx, vy, vw, vh] = scene.picture.vb; g.drawImage(scene.picture.canvas, vx - 14, vy, vw + 28, vh + 14); }
      if (scene.blanket) scene.cloth.draw(g, scene.blanket); else put(scene.blanket);
      if (flight ? flight.cake : state === 'cream' && !upcoming) drawCake(L);
      if (!flight && state !== 'cream') {
        for (const b of boxes.list) boxes.draw(g, b, scene.food);
        for (const b of boxes.list) boxes.drawLid(g, b);
      }
      g.restore();
    }
    for (const o of foods) {
      const art = scene.food[o.i], k = o.s * Math.min(1, ((o.still || o.hops ? 3.4 : 6) - o.age) * 4);
      if (!art) continue;
      g.save(); g.translate(o.x, o.y + cam); g.rotate(o.rot); g.drawImage(art.canvas, -k / 2, -k / 2, k, k); g.restore();
    }
    if (scene.pie) for (const p of pies) { const s = 74 * L.u; g.save(); g.translate(p.x, p.y); g.rotate(p.t * 9); g.drawImage(scene.pie.canvas, -s / 2, -s / 2, s, s); g.restore(); }
    for (const o of hugs) o.draw(g);
    if (flight) flight.draw(g);
    sparks.drawSparks(g);
    cream.draw(g);
  }
  function drawCake(L) {
    if (!scene.cake) return;
    const [vx, vy, vw, vh] = scene.cake.vb, k = scene.k;
    g.drawImage(scene.cake.canvas, L.mid + vx * k, L.top + (L.bottom - L.top) * 0.93 + vy * k, vw * k, vh * k);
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

  // Turned: the same guests start over at the new size. A Safari toolbar only
  // changes the height a little; that waits for the next picnic.
  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !outgrown()) return;
      if (stage.clientWidth === world.w && Math.abs(stage.clientHeight / world.h - 1) < 0.16) return;
      const same = scene && ['drop', 'find'].includes(state) ? scene.who : undefined;
      timers.forEach(clearTimeout);
      timers.clear();
      cream.stop();
      sparks.clear();
      upcoming = null;
      dishes = null;
      begin(same);
    }, 150);
  }
  window.addEventListener('resize', onResize);

  async function begin(who) {
    enter('load');
    const ready = await prepare(who);
    if (!ready) return;
    open(ready);
    drop();
  }

  setReprompt(() => call(level < 3));

  size();
  begin();
  frame = requestAnimationFrame(tick);
  // For the browser tests: what is where.
  root.look = () => ({
    state, level, look: looks, pairs: scene && scene.pairs, found, slips, place: scene && scene.place.id, kind: scene && scene.kind,
    waiting: first && first.i, odd: odd && odd.gag, hugging: hugs.length, cream: cream.on ? cream.clean : null, licking: cream.licking, flight: flight && flight.look(),
    boxes: scene ? scene.boxes.list.map(b => ({ i: b.i, id: b.who.id, x: b.x, y: b.y - b.s * 0.4, s: b.s, state: b.state, small: b.small })) : [],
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

export default { id: 'memory', title: 'Matching', icon: ICON, start };
