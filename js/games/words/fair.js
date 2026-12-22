// The word fair. Words hang from balloons over the fairground, the dragon says
// one of them, and the one that was meant comes to life as big as the screen
// (acts.js) before it jumps into a car on the dragon's back. When every car is
// taken the dragon turns out to be a roller coaster (ride.js).
//
//   load -> arrive -> ask -> act -> board -> ask ... -> ride -> flood -> arrive
//
// Growing: level 1 starts each ride with a single word, then two at a time,
// and three words make a ride; level 2 shows three and four words ride along;
// level 3 has harder words, up to four at once, and some that look alike.

import { childKey } from '../../engine/children.js';
import { quietMotion } from '../../engine/calm.js';
import { createFx } from '../../engine/fx.js';
import { details as practiceDetails } from '../../engine/progress.js';
import { cloud } from '../../engine/scenery.js';
import { createSparks } from '../../engine/sparks.js';
import { rasterize } from '../../engine/storybook.js';
import { cycler, pick, randFloat as rand, shuffle } from '../../engine/rand.js';
import { createAct } from './acts.js';
import { BALLOONS, balloonArt, cabinArt, fairArt, wheelArt } from './art.js';
import { FRIENDS, PLACES, PLAN, alike, wordsFor } from './cast.js';
import { DECK_KEY } from './cards.js';
import { createDragon, paintDragon } from './dragon.js';
import { CAR, measure, spots } from './layout.js';
import { createPictures, put } from '../../engine/cutouts.js';
import { createRide, paintRide, rideScale } from './ride.js';
import { createWaiting } from './waiting.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const nextPlace = cycler(PLACES);
const lastActs = new Map();           // so that nobody does the same thing twice in a row
let lately = [];                      // the words of the ride before

export function openFair(ctx) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'wf';
  const canvas = document.createElement('canvas');
  canvas.className = 'wf-play';
  root.append(canvas);
  stage.append(root);
  const g = canvas.getContext('2d');

  let alive = true, visitNo = 0;
  const timers = new Set();
  const later = (ms, fn) => {
    const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
    timers.add(id);
  };

  let state = 'load', t = 0, level = 1, scene = null, turn = 0, plan = [], waiting = null, act = null, flying = null, ride = null, flood = null, floats = [];
  let slipped = false, asked = false, patience = 0, jolt = 0, lastComfort = -99, slideIn = 0, crowd = [];

  const world = {
    w: stage.clientWidth, h: stage.clientHeight, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion(),
    font: getComputedStyle(document.body).fontFamily || 'sans-serif', audio, L: null,
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    after: later, say, voiceOf,
  };
  const fx = world.fx = createFx(root);
  const sparks = world.sparks = createSparks(world);
  const pictures = createPictures(world);
  let kit = null;                     // balloons, cabins and clouds, painted once per size

  function enter(next) { state = next; t = 0; root.dataset.state = next; }

  // The recorded word, and nothing but the word.
  function say(card) {
    const rate = speech.getUserRate();
    audio.load(card.voiceKey, card.voice).then(ok => {
      if (!alive || !ok) return;
      audio.play(card.voiceKey, { rate });
      if (scene && !ride) scene.dragon.speak(audio.duration(card.voiceKey) / rate);
    });
  }
  function voiceOf(card) { return !!card.sound && audio.playVoice(`word-sound:${card.id}`, { channel: 'animal', volume: 0.8 }); }

  /* ---- a new fair ---- */

  function size() {
    world.w = stage.clientWidth; world.h = stage.clientHeight;
    world.small = Math.min(world.w, world.h);
    canvas.width = Math.floor(world.w * world.dpr);
    canvas.height = Math.floor(world.h * world.dpr);
  }
  const outgrown = () => stage.clientWidth && (stage.clientWidth !== world.w || stage.clientHeight !== world.h);

  function savedDeck() {
    try { return localStorage.getItem(childKey(DECK_KEY)); } catch (e) { return null; }
  }
  // Which words, and who hangs next to them. Missed words come back sooner.
  function choose() {
    level = difficulty();
    const { choices, alike: tricky } = PLAN[level], deck = wordsFor(level, savedDeck()), stats = practiceDetails('animals');
    const fresh = deck.filter(o => !lately.includes(o.id)), pool = (fresh.length >= choices.length ? fresh : deck).slice(), out = [];
    const weight = o => { const d = stats[o.name]; return 1 + (d ? clamp(d.misses - d.wins, 0, 3) : 0); };
    for (const count of choices) {
      let roll = Math.random() * pool.reduce((sum, o) => sum + weight(o), 0), i = 0;
      while (i < pool.length - 1 && (roll -= weight(pool[i])) > 0) i++;
      const [card] = pool.splice(i, 1);
      const rest = deck.filter(o => o !== card), twins = rest.filter(o => alike(o, card)), others = [];
      if (tricky && twins.length) others.push(pick(twins));
      for (const o of shuffle(rest)) if (others.length < count - 1 && !others.includes(o) && [card, ...others].every(q => !alike(q, o))) others.push(o);
      for (const o of shuffle(rest)) if (others.length < count - 1 && !others.includes(o)) others.push(o);
      out.push({ card, cards: shuffle([card, ...others]) });
    }
    lately = out.map(o => o.card.id);
    return out;
  }

  const loadCards = cards => {
    for (const c of cards) { audio.load(c.voiceKey, c.voice); if (c.sound) audio.load(`word-sound:${c.id}`, c.sound); }
    return Promise.all(cards.map(c => pictures.get(c)));
  };

  // Resolves once the fair is painted. Each one gets its own visit number: what
  // is still being painted for an earlier one is dropped.
  async function prepare(words) {
    const mine = ++visitNo;
    if (outgrown()) { size(); fx.resize(); pictures.clear(); kit = null; }
    const pad = getComputedStyle(root), px = side => parseFloat(pad[`padding${side}`]) || 0;
    const questions = words || choose(), place = nextPlace();
    const L = measure(world.w, world.h, { top: px('Top'), bottom: px('Bottom'), left: px('Left'), right: px('Right') }, questions.length);
    world.L = L;
    pictures.keep([...FRIENDS, ...questions.flatMap(q => q.cards)]);
    if (!kit) kit = Promise.all([
      Promise.all(BALLOONS.map(c => rasterize(balloonArt(c), world.small / 390 * world.dpr * 1.5))),
      Promise.all(['#ff6b6b', '#ffd45e', '#5ecb6b', '#45a9f5'].map(c => rasterize(cabinArt(c), L.wheel.r / 96 * world.dpr))),
      Promise.all(FRIENDS.map(c => pictures.get(c, true))),
      paintDragon(Math.max(rideScale(world), L.train.k) * world.dpr),
    ]);
    const [picture, wheel, clouds, rideArt, [balloons, cabins, friends, dragonParts]] = await Promise.all([
      rasterize(fairArt(place, L), world.dpr), rasterize(wheelArt(place.dark), Math.min(3.6, L.wheel.r / 96 * world.dpr)),
      Promise.all([rasterize(cloud(...place.light), world.dpr * L.u * 0.8), rasterize(cloud(...place.light), world.dpr * L.u * 0.6)]),
      paintRide(world, place), kit, loadCards(questions[0].cards),
    ]);
    if (!alive || mine !== visitNo) return null;
    crowd = friends.filter(Boolean);
    return { L, place, picture, wheel, clouds, rideArt, balloons, cabins, questions, spin: 0, spinning: 0.12, dragon: createDragon(world, dragonParts, questions.length) };
  }

  function open(next) {
    scene = next; plan = next.questions; turn = 0;
    world.L = scene.L;
    waiting = act = flying = ride = null; floats = [];
    root.dataset.level = level;
    root.dataset.round = Number(root.dataset.round || 0) + 1;
    root.dataset.found = 0;
    slideIn = 1;
  }

  // In comes the dragon, and up go the first balloons.
  function arrive() {
    enter('arrive');
    const mine = visitNo;
    audio.whoosh(); audio.clack(0);
    later(620, () => { if (mine === visitNo) { scene.dragon.roar(); scene.dragon.puff(); } });
    later(900, () => { if (mine === visitNo) ask(); });
  }

  async function ask() {
    const mine = visitNo, q = plan[turn], pics = (await loadCards(q.cards)).filter(Boolean);
    if (!alive || mine !== visitNo) return;
    if (!pics.some(p => p.card === q.card)) { next(); return; }        // a picture that cannot be shown
    waiting = createWaiting(world, scene.balloons, pics, spots(scene.L, pics.length));
    slipped = asked = false; patience = 0;
    root.dataset.word = q.card.name;
    enter('ask');
    audio.sprout();
    later(560, () => { if (mine === visitNo && state === 'ask') prompt(); });
    // The next question is painted while this one is played.
    if (plan[turn + 1]) loadCards(plan[turn + 1].cards);
  }
  function prompt(help = false) {
    if (state !== 'ask') return;
    asked = true;
    say(plan[turn].card);
    if (help) { const o = waiting.list.find(q => q.card === plan[turn].card); if (o) waiting.wiggle(o); }
  }

  function right(o) {
    const { card } = o, alone = plan[turn].cards.length === 1, mine = visitNo;
    if (!alone) recordOutcome(true, card.name);
    const kinds = card.acts.length > 1 ? card.acts.filter(a => a !== lastActs.get(card.id)) : card.acts, name = pick(kinds);
    lastActs.set(card.id, name);
    waiting.pop(o); waiting.scatter(o);
    enter('act');
    root.dataset.act = name;
    act = createAct(world, name, o.pic, { x: o.x, y: o.y, s: o.s }, crowd);
    audio.chime(); say(card);
    world.shake(8);
    fx.stars(o.x, o.y, 14, o.s * 0.6);
    scene.dragon.feel('happy', 1.6); scene.dragon.jump(0.8);
    later(120, () => { if (mine === visitNo) audio.whoosh(); });
  }
  function wrong(o) {
    if (asked && !slipped) { slipped = true; recordOutcome(false, plan[turn].card.name); }
    waiting.silly(o);
    say(o.card);
    scene.dragon.jump(0.5);
    const mine = visitNo, q = turn;
    if (world.time - lastComfort > 9) { lastComfort = world.time; later(750, () => speech.encourage()); }
    later(1500, () => { if (mine === visitNo && q === turn) prompt(level === 1); });
  }

  // From the middle of the show into its car.
  function board() {
    const p = act.pose, i = turn;
    enter('board');
    flying = { pic: waiting.list.find(o => o.card === plan[i].card).pic, from: p, i, t: 0 };
    act = null;
    audio.spring(i + 2);
  }
  function seated() {
    const { pic, i } = flying, c = scene.dragon.cars[i], mine = visitNo;
    flying = null;
    scene.dragon.seat(i, pic);
    audio.thud(); audio.bell(i * 2 + 3); say(pic.card);
    fx.stars(c.x, c.y, 14, 50); fx.hearts(c.x, c.y - 30, 5);
    root.dataset.found = i + 1;
    later(i + 1 < plan.length ? 780 : 1050, () => { if (mine === visitNo) next(); });
  }
  function next() {
    turn++;
    if (turn < plan.length) { ask(); return; }
    go();
  }

  function go() {
    const { L, dragon } = scene;
    waiting = null;
    if (dragon.cars.every(c => !c.rider)) { again(); return; }
    enter('ride');
    dragon.roar(); audio.toot();
    ride = createRide(world, {
      place: scene.place, art: scene.rideArt, balloons: scene.balloons, clouds: scene.clouds, dragon,
      start: { x: L.train.head, y: L.train.y, k: L.train.k },
      done(what) { if (what === 'landed') celebrate.big(); else again(); },
    });
  }

  // Balloons rise until nothing else is to be seen; behind them the next fair
  // is put up.
  function again() {
    const mine = visitNo;
    upcoming = prepare().then(ready => ready);
    enter('flood');
    audio.whoosh(); audio.sprout();
    const wide = world.small * 0.44, across = Math.ceil(world.w / (wide * 0.62)) + 1, high = Math.ceil(world.h / (wide * 0.62)) + 2;
    flood = { t: 0, wait: 0, swapped: false, mine, tall: world.h * 1.35 + wide, list: Array.from({ length: across * high }, (_, i) => ({ x: ((i % across) + (Math.floor(i / across) % 2 ? 0.5 : 0)) * wide * 0.62 + rand(-9, 9), y: Math.floor(i / across) * wide * 0.62 + rand(-14, 14), s: wide * rand(0.95, 1.3), c: Math.floor(rand(0, BALLOONS.length)), r: rand(-0.2, 0.2) })) };
  }
  let upcoming = null;
  function moveFlood(dt) {
    const f = flood, cover = f.t > 0.95 && !f.swapped;
    if (!cover) f.t += dt;
    else if (!f.asking) {
      f.asking = true;
      upcoming.then(ready => { if (!alive || flood !== f || !ready) return; f.swapped = true; open(ready); arrive(); });
    }
    if (f.t > 2.1) flood = null;
  }
  // How far up the balloons are: they stop where they hide everything.
  const floodAt = f => f.t < 0.95 ? mix(world.h * 1.1, -world.h * 0.06, 1 - (1 - f.t / 0.95) ** 2) : mix(-world.h * 0.06, -f.tall - world.h * 0.2, ((f.t - 0.95) / 1.15) ** 2);

  /* ---- fingers ---- */

  const fingers = new Map();
  const spot = ev => { const b = canvas.getBoundingClientRect(); return [(ev.clientX - b.left) * world.w / b.width, (ev.clientY - b.top) * world.h / b.height]; };

  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    fingers.set(ev.pointerId, { x, y });
    if (flood) {
      const top = floodAt(flood), hit = flood.list.filter(b => !b.gone && Math.hypot(b.x - x, b.y + top - y) < b.s * 0.5).pop();
      if (hit && flood.swapped) hit.gone = true;
      audio.pop(); fx.burst(x, y, hit ? BALLOONS[hit.c] : '#ffd45e', world.small * 0.09, 10);
      return;
    }
    if (!scene) { audio.pop(); fx.stars(x, y, 4, 24); return; }
    if (ride) { ride.tap(x, y); return; }
    if (act) { act.tap(x, y); return; }
    if (state === 'ask' && waiting) {
      const o = waiting.at(x, y);
      if (o) { if (o.card === plan[turn].card) right(o); else wrong(o); return; }
    }
    around(x, y);
  }
  // Everything else at the fair answers too.
  function around(x, y) {
    const { L, dragon } = scene, { wheel } = L;
    const f = floats.find(o => Math.hypot(o.x - x, o.y - y) < o.s * 0.7);
    if (f) { f.gone = true; audio.pop(); fx.burst(f.x, f.y, BALLOONS[f.c], f.s * 0.5, 9); return; }
    if (y > L.rail - 190 * L.train.k) {
      // The dragon says it again. The passengers like to be tickled.
      const c = dragon.cars.find(o => o.rider && Math.hypot(o.x - x, o.y - y) < 62 * L.train.k);
      if (c) { c.vup += 420; c.vrot += rand(-8, 8); voiceOf(c.rider.card) || audio.giggle(); fx.stars(x, y, 6, 30); return; }
      dragon.jump(1); dragon.puff();
      if (state === 'ask') prompt(); else dragon.roar();
      return;
    }
    if (Math.hypot(x - wheel.x, y - wheel.y) < wheel.r * 1.05) { scene.spinning = Math.min(5, scene.spinning + 1.6); audio.shimmer(520); audio.whoosh(); fx.stars(x, y, 8, 50); return; }
    if (floats.length < 24) floats.push({ x, y, s: world.small * rand(0.13, 0.19), c: Math.floor(rand(0, BALLOONS.length)), t: 0, v: rand(0.9, 1.4) });
    audio.squeak(); fx.stars(x, y, 4, 26);
  }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    [f.x, f.y] = spot(ev);
    if (act) act.move(f.x, f.y);
  }
  const up = ev => fingers.delete(ev.pointerId);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  /* ---- the clock ---- */

  function update(dt) {
    world.time += dt; t += dt;
    jolt *= Math.exp(-6 * dt);
    if (scene) {
      const { dragon } = scene;
      scene.spin += scene.spinning * dt; scene.spinning = mix(scene.spinning, 0.12, dt * 0.5);
      if (slideIn > 0) slideIn = Math.max(0, slideIn - dt / 0.8);
      if (ride) ride.update(dt);
      else {
        const f = [...fingers.values()].pop();
        dragon.update(dt, { target: f ? [f.x, f.y] : act ? [act.pose.x, act.pose.y] : null });
      }
      if (waiting) waiting.update(dt);
      if (act) { act.update(dt); if (act.over) board(); }
      if (flying) { flying.t += dt / 0.72; if (flying.t >= 1) seated(); }
      for (const o of floats) { o.t += dt; o.y -= o.v * world.h * 0.16 * dt; o.x += Math.sin(o.t * 2.4) * 0.6; if (o.y < -o.s) o.gone = true; }
      floats = floats.filter(o => !o.gone);
      if (state === 'ask' && level === 1 && asked) { patience += dt; if (patience > 5.5) { patience = -2; prompt(true); } }
    }
    if (flood) moveFlood(dt);
    sparks.update(dt);
  }

  const paint = (sprite, x, y, k = 1, rot = 0) => { if (!sprite) return; g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(k, k); g.drawImage(sprite.canvas, ...sprite.vb); g.restore(); };

  function drawFair() {
    const { w, h } = world, { L, place, dragon } = scene, sky = g.createLinearGradient(0, 0, 0, L.ground);
    place.sky.forEach((c, i) => sky.addColorStop(i / 2, c));
    g.fillStyle = sky; g.fillRect(-30, -30, w + 60, h + 60);
    if (place.dark) { g.fillStyle = '#fff6c8'; for (let i = 0; i < 44; i++) { g.globalAlpha = 0.5 + 0.5 * Math.sin(world.time * 2 + i * 1.7); g.beginPath(); g.arc((i * 97.3 % 100) / 100 * w, (i * 61.7 % 100) / 100 * L.ground * 0.8, 1 + i % 3 * 0.7, 0, 7); g.fill(); } g.globalAlpha = 1; }
    scene.clouds.forEach((c, i) => { const span = w + 300 * L.u; paint(c, ((world.time * (7 + i * 4) * L.u + i * span * 0.55) % span) - 150 * L.u, L.pad.top + (0.1 + i * 0.13) * h, L.u * (0.8 - i * 0.2)); });
    // The big wheel, on its legs.
    const { x, y, r } = L.wheel, k = r / 96;
    g.strokeStyle = place.dark ? '#7878c4' : '#ffffff'; g.lineWidth = 6 * k; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - r * 0.55, L.ground); g.lineTo(x, y); g.lineTo(x + r * 0.55, L.ground); g.stroke();
    paint(scene.wheel, x, y, k, scene.spin);
    for (let i = 0; i < 8; i++) {
      const a = scene.spin + i / 8 * Math.PI * 2, cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r, f = crowd[i % crowd.length];
      if (f) put(g, f.little, f.box, cx, cy + 14 * k, 25 * k);
      paint(scene.cabins[i % 4], cx, cy, k * 0.9);
    }
    // A little too big on purpose, so that a shaken screen shows no edge.
    if (scene.picture) { const { canvas: c, vb: [, top] } = scene.picture, k = (h + 14) / h; g.drawImage(c, -14, top * k, w + 28, (h - top) * k); }
    for (const o of floats) { const c = scene.balloons[o.c], q = o.s * Math.min(1, o.t * 5 + 0.2) / 84; g.strokeStyle = 'rgba(80, 60, 90, 0.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(o.x, o.y + o.s * 0.5); g.quadraticCurveTo(o.x + Math.sin(o.t * 4) * 9, o.y + o.s * 0.8, o.x, o.y + o.s * 1.2); g.stroke(); paint(c, o.x, o.y, q); }
    drawDragon();
  }
  function drawDragon() {
    const { L, dragon } = scene, off = slideIn > 0 ? -ease(slideIn) * (world.w + 200) : 0;
    dragon.draw(g, L.train.k, d => ({ x: L.train.head + off - d * L.train.k, y: L.train.y, rot: 0 }));
  }

  function draw() {
    const { w, h, dpr } = world;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!scene) { g.fillStyle = '#5cc0f5'; g.fillRect(0, 0, w, h); return; }
    // Behind a full curtain of balloons nothing needs to be drawn.
    const hidden = flood && !flood.swapped && flood.t > 0.95;
    if (jolt > 0.4) g.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
    if (hidden) { g.fillStyle = BALLOONS[0]; g.fillRect(-30, -30, w + 60, h + 60); } else if (ride) ride.draw(g);
    else {
      drawFair();
      sparks.drawSmoke(g);
      if (waiting) waiting.draw(g);
      if (act) act.draw(g);
      if (flying) {
        const { L } = scene, c = scene.dragon.cars[flying.i], { from, pic } = flying, q = ease(Math.min(1, flying.t));
        const goalX = L.train.head - (CAR * flying.i + CAR + 10) * L.train.k, size = mix(from.s, 108 * L.train.k, q);
        put(g, pic.big, pic.box, mix(from.x, goalX, q), mix(from.y, L.train.y - 80 * L.train.k, q) - Math.sin(q * Math.PI) * h * 0.16, size, { rot: q * Math.PI * 2, flip: c && q > 0.5 ? pic.card.id !== 'sparrow' : from.flip });
      }
    }
    sparks.drawSparks(g);
    if (flood) {
      const top = floodAt(flood);
      for (const b of flood.list) { const y = b.y + top; if (b.gone || y < -b.s || y > h + b.s) continue; paint(scene.balloons[b.c], b.x, y, b.s / 84, b.r + Math.sin(world.time * 3 + b.x) * 0.06); }
    }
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

  // Turned: the same words start over at the new size. A Safari toolbar only
  // changes the height a little; that waits for the next fair.
  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !outgrown()) return;
      if (stage.clientWidth === world.w && Math.abs(stage.clientHeight / world.h - 1) < 0.16) return;
      const same = scene && !ride && !flood ? plan : undefined;
      timers.forEach(clearTimeout);
      timers.clear();
      sparks.clear();
      flood = upcoming = null;
      begin(same);
    }, 150);
  }
  window.addEventListener('resize', onResize);

  async function begin(words) {
    enter('load');
    waiting = act = flying = ride = null;
    const ready = await prepare(words);
    if (!ready) return;
    open(ready);
    arrive();
  }

  setReprompt(() => { if (state === 'ask') prompt(true); });

  size();
  begin();
  frame = requestAnimationFrame(tick);
  // For the browser tests: what is where.
  root.look = () => ({
    state, level, turn, place: scene && scene.place.id, word: plan[turn] && plan[turn].card.name, words: plan.map(q => q.card.name), asked, slipped,
    waiting: waiting && state === 'ask' ? waiting.list.filter(o => o.state === 'up').map(o => ({ name: o.card.name, right: o.card === plan[turn].card, x: o.x, y: o.y, s: o.s })) : [],
    act: act && act.name, seated: scene ? scene.dragon.cars.filter(c => c.rider).map(c => ({ id: c.rider.card.id, x: c.x, y: c.y })) : [],
    dragon: scene && scene.dragon.middle, ride: ride && ride.look(), flood: !!flood,
  });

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
