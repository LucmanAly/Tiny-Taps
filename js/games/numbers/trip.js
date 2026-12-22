// One trip per number. The rocket for 4 has four windows: four animals leap
// in and are counted, a big red button counts down, and BOOM. The flight
// steers with a finger, a planet shows the number again, and everybody
// tumbles out for a party. Then the next number's rocket is waiting.
//
//   board -> ready -> lift -> fly -> choose (dart, back) -> land -> party
//
// Growing: level 1 goes to 5, counts down from 3 and has one planet. Level 2
// goes to 10, counts down from 5 and has two planets with numbers to choose
// from. Level 3 goes to 20 with three planets whose numbers look alike.

import { drawing, rasterize } from '../../engine/storybook.js';
import { createFx } from '../../engine/fx.js';
import { createSparks } from '../../engine/sparks.js';
import { quietMotion } from '../../engine/calm.js';
import { childKey } from '../../engine/children.js';
import { cycler, pick, pickN, randFloat as rand, shuffle } from '../../engine/rand.js';
import { numberVoicePath } from '../../data/numbers.js';
import { MOODS, SKY, buttonArt, meadow } from './art.js';
import { CREW, paintOf } from './cast.js';
import { measure, plan, spots } from './layout.js';
import { createParty } from './party.js';
import { createPictures } from './pictures.js';
import { createRocket } from './rocket.js';
import { createSpace } from './space.js';

export const LAST = 20;
const TOP = { 1: 5, 2: 10, 3: LAST };
const PAGE_KEY = 'tinytaps-numbers-at';
const COUNT_GAP = 0.34;        // seconds between two counted animals
const FLIGHT = 10;
const FAR = 3;                 // screens up until there are only stars

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = k => k * k * (3 - 2 * k);
const near = (from, to, rate, dt) => lerp(from, to, 1 - Math.exp(-rate * dt));

export function createTrip(ctx) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'nm';
  const heaven = document.createElement('div');
  heaven.className = 'nm-sky';
  const canvas = document.createElement('canvas');
  canvas.className = 'nm-play';
  root.append(heaven);
  stage.appendChild(root);
  const g = canvas.getContext('2d');

  let alive = true;
  const timers = new Set();
  const later = (ms, fn) => {
    const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
    timers.add(id);
  };

  let n = clamp(Number(localStorage.getItem(childKey(PAGE_KEY))) || 1, 1, LAST);
  let level = 1, state = 'load', t = 0, trips = 0, misses = 0;
  let scene = null, shots = [], jolt = 0, flash = 0, cam = 0, camSpeed = 0;
  let who = null, crowd = [], queue = [], counted = 0, lastCount = -9, party = null, wipe = null;
  let left = 0, from = 0, lastPress = -999, pressed = 0, rise = 0, buttons = [];
  let aim = null, parking = null, path = null, sides = [], visitNo = 0;

  /* ---- what the other modules share ---- */

  const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const { picture, portrait, astronaut, write } = createPictures(audio, font);
  const world = {
    w: stage.clientWidth, h: stage.clientHeight, small: 1, time: 0, boost: 0, L: null, rocket: null,
    dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion(), audio, alive: () => alive,
    font,
    say(value) { audio.playVoice(`number:${value}`, { channel: 'word', rate: speech.getUserRate() }); },
    cry(someone) {
      if (someone.sound && audio.hasBuffer(`animal:${someone.id}`)) audio.playVoice(`animal:${someone.id}`, { channel: 'animal', volume: 0.75 });
      else pick([audio.giggle, audio.squeak, audio.greet])();
    },
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    // A number that leaps out at the child and floats away.
    shout(value, x, y, size, color = '#ffd93c') { shots.push({ value, x, y, size, color, age: 0 }); },
    write, portrait, astronaut,
  };
  const fx = world.fx = createFx(root);
  root.insertBefore(canvas, root.querySelector('.fx-layer'));
  const sparks = world.sparks = createSparks(world);
  const space = createSpace(world);
  const nextCrew = cycler(CREW);
  let moodAt = Math.floor(Math.random() * MOODS.length);
  for (let i = 1; i <= LAST; i++) audio.load(`number:${i}`, numberVoicePath(i));
  Promise.all([rasterize(buttonArt(false), 2), rasterize(buttonArt(true), 2)]).then(list => { buttons = list; });

  /* ---- a new number ---- */

  function enter(next) { state = next; t = 0; root.dataset.state = next; }

  function size() {
    world.w = stage.clientWidth; world.h = stage.clientHeight;
    world.small = Math.min(world.w, world.h);
    canvas.width = Math.floor(world.w * world.dpr);
    canvas.height = Math.floor(world.h * world.dpr);
  }
  function light() {
    const bands = SKY[MOODS[moodAt]];
    heaven.style.background = `linear-gradient(to top, ${bands[0]} 10%, ${bands[1]} 22%, ${bands[2]} 42%, ${bands[3]} 58%, ${bands[4]} 74%, ${bands[5]} 90%)`;
    root.dataset.mood = MOODS[moodAt];
  }

  // Every number gets its own visit number: what was still being painted for
  // an earlier one is dropped when the child has moved on or turned the phone.
  async function setup(value) {
    const mine = ++visitNo;
    enter('load');
    n = value;
    level = difficulty();
    try { localStorage.setItem(childKey(PAGE_KEY), String(n)); } catch (e) { /* optional */ }
    fit();
    const p = plan(n), L = world.L = measure(world.w, world.h, p);
    sparks.clear();
    space.clear();
    light();
    party = null; aim = null; path = null; shots = []; queue = [];
    cam = camSpeed = counted = misses = rise = world.boost = 0;
    who = nextCrew();
    picture(who);
    const def = meadow(L, MOODS[moodAt]);
    if (!scene) { scene = drawing(def, world.w, 'nm-scene'); heaven.after(scene); }
    const beside = [n - 1, n + 1].map((v, i) => (v < 1 || v > LAST ? null : { v, ...L.side[i], p: plan(v) }));
    const [rocket, ...small] = await Promise.all([
      createRocket(world, p, paintOf(n), L.scale),
      ...beside.map(b => b && createRocket(world, b.p, paintOf(b.v), L.sideH / b.p.H)),
      scene.repaint(world.w, def),
      picture(who).decode().catch(() => {}),
    ]);
    if (!alive || mine !== visitNo) return;
    rocket.x = L.pad.x; rocket.y = L.pad.y;
    world.rocket = rocket;
    sides = beside.map((b, i) => { if (b) { small[i].x = b.x; small[i].y = b.y; } return b && { ...b, rocket: small[i] }; }).filter(Boolean);
    const ground = spots(n, L.crowd, world.small * (n === 1 ? 0.5 : 0.36));
    crowd = ground.spots.map((s, i) => ({ x: s.x, y: s.y, home: s, size: ground.size * 1.12, state: 'wait', hop: 0, phase: rand(0, 6), come: 0.1 + i * Math.min(0.09, 0.7 / n), i }));
    root.dataset.n = n;
    root.dataset.level = level;
    root.dataset.count = 0;
    enter('board');
    later(650, () => { if (state === 'board' && !counted) world.cry(who); });
  }

  // Clouds roll over the screen, the world changes behind them, they part.
  function cover(change) {
    if (wipe) return;
    audio.whoosh();
    wipe = { k: 0, open: false, puffs: Array.from({ length: 15 }, (_, i) => ({ x: (i % 3 + rand(0.1, 0.9)) / 3, y: (Math.floor(i / 3) + rand(0.1, 0.9)) / 5, late: rand(0, 0.3) })), change };
  }
  const goTo = value => { moodAt = (moodAt + 1) % MOODS.length; cover(() => setup(value)); };
  const nextNumber = () => (n === TOP[level] || n >= LAST ? 1 : n + 1);

  /* ---- everybody aboard ---- */

  function board(a) {
    if (!a || a.state !== 'wait') return false;
    a.state = 'next';
    a.hop = 1;
    audio.pop();
    queue.push(a);
    return true;
  }
  const waiting = () => crowd.filter(a => a.state === 'wait');
  const started = () => counted > 0 || queue.length > 0;

  function count(a) {
    counted++;
    lastCount = world.time;
    Object.assign(a, { state: 'jump', t: 0, x0: a.x, y0: a.y, seat: counted - 1, spin: pick([-1, 1]) });
    world.say(counted);
    audio.bell(counted - 1);
    audio.boing();
    const big = world.small * (counted > 9 ? 0.3 : 0.36), room = big * (counted > 9 ? 0.72 : 0.45);
    world.shout(counted, clamp(a.x, room, world.w - room), a.y - a.size * 0.9, big, paintOf(counted).body);
    root.dataset.count = counted;
  }

  function climbIn(a) {
    const { rocket } = world, s = rocket.seat(a.seat);
    a.state = 'in';
    rocket.aboard[a.seat] = { who, pop: 1 };
    rocket.squash = 1;
    rocket.mood = 'laugh';
    later(420, () => { if (state === 'board') rocket.mood = 'smile'; });
    audio.chomp();
    fx.stars(s.x, s.y, 6, 50 * rocket.s);
    if (crowd.every(o => o.state === 'in')) later(650, ready);
  }

  /* ---- 3, 2, 1 ---- */

  function ready() {
    if (state !== 'board' || counted < n) return;
    from = left = level === 1 ? 3 : level === 3 && n % 10 === 0 ? 10 : 5;
    rise = 0;
    world.rocket.mood = 'oh';
    audio.sprout();
    audio.thud();
    root.dataset.left = left;
    enter('ready');
  }

  function press(x, y) {
    // Real time: the game's own clock runs slow on a slow device, and would
    // swallow presses there.
    const now = performance.now();
    if (!left || now - lastPress < 300) { audio.click(); fx.stars(x, y, 2, 20); return; }
    const { rocket, L, h } = world, step = from - left;
    lastPress = now;
    pressed = 0.16;
    world.say(left);
    audio.ignite(step / from);
    world.shout(left, world.w / 2, h * 0.3, Math.min(h * 0.42, world.w * 0.7), '#ff5c4d');
    world.shake(4 + 9 * step / from);
    sparks.smoke(L.pad.x, L.pad.y, 7 + step * 2, { size: world.small * 0.065, spread: 1.8 });
    rocket.squash = 0.7;
    rocket.power = (step + 1) / from;
    left--;
    root.dataset.left = left;
    if (!left) later(620, liftOff);
  }

  function liftOff() {
    const { rocket, L } = world;
    enter('lift');
    audio.blast();
    world.shake(20);
    rocket.mood = 'laugh';
    rocket.power = 1;
    flash = world.quiet ? 0 : 1;
    sparks.smoke(L.pad.x, L.pad.y, 22, { size: world.small * 0.11, spread: 2.6, up: 0.1, ttl: 2.4 });
    sparks.smoke(L.pad.x, L.pad.y + world.small * 0.05, 16, { size: world.small * 0.09, spread: 1.2, up: 0.3, ttl: 2 });
    fx.burst(L.pad.x, L.pad.y, '#ffd36a', world.small * 0.3, 16);
    for (const s of sides) { s.rocket.squash = 1.5; s.rocket.mood = 'laugh'; }
    later(700, () => world.cry(who));
    space.clear(who);
    aim = null;
  }

  /* ---- through space ---- */

  function fly() { enter('fly'); parking = null; }

  function choose() {
    const mine = visitNo;
    const others = level === 1 ? []
      : level === 2 ? pickN(Array.from({ length: 10 }, (_, i) => i + 1).filter(v => Math.abs(v - n) > 1), 1)
        : pickN([n - 1, n + 1, n - 2, n + 2, n + 10, n - 10].filter(v => v > 0 && v <= LAST), 2);
    space.arrive(shuffle([n, ...others]), n).then(() => {
      if (!alive || mine !== visitNo) return;
      enter('choose');
      later(700, ask);
    });
    enter('arrive');
    const { w, h, L } = world;
    parking = L.tall ? { x: w * 0.5, y: h * 0.95 } : { x: w * 0.13, y: h * 0.86 };
  }
  const target = () => space.planets.find(p => p.right);
  function ask() {
    if (state !== 'choose') return;
    world.say(n);
    if (world.L.tall) world.shout(n, world.w / 2, world.h * 0.63, world.small * 0.32);
    else world.shout(n, world.w * 0.13, world.h * 0.29, world.small * (n > 9 ? 0.24 : 0.3));
    space.planets.forEach((p, i) => later(i * 160, () => { p.jump = 1; }));
    if (space.planets.length === 1 || misses) target().glow = 3;
  }

  function visit(p) {
    const { rocket } = world;
    enter('dart');
    path = { p, x: rocket.x, y: rocket.y };
    rocket.mood = 'oh';
    audio.whoosh();
  }

  function arriveAt(p) {
    const { rocket } = world;
    if (p.right) { landOn(p); return; }
    // Not this one: it sneezes the rocket away, laughs and says who it is.
    misses++;
    p.laugh = 1.4; p.jump = 1;
    audio.raspberry(0.5, 0.18);
    world.say(p.n);
    world.shake(7);
    sparks.smoke(p.x, p.y + p.r * 0.5, 10, { size: world.small * 0.05, tint: 'white', ttl: 0.8 });
    rocket.mood = 'dizzy';
    enter('back');
    path = { x: rocket.x, y: rocket.y, spin: pick([-1, 1]) };
    root.dataset.misses = misses;
  }

  function landOn(p) {
    const { rocket, w, h, L } = world;
    enter('land');
    trips++;
    root.dataset.trips = trips;
    recordOutcome(misses === 0, `count:${n}`);
    for (const o of space.planets) if (o !== p) o.gone = true;
    p.held = true;
    p.plain = p.glow = p.jump = 0;
    path = {
      p, x: rocket.x, y: rocket.y, s: rocket.s, r: p.r, px: p.x, py: p.y, R: L.globe,
      to: { x: w * (L.tall ? 0.5 : 0.2), y: L.surface + h * (L.tall ? 0.03 : 0.1), s: Math.min(L.scale, h * (L.tall ? 0.33 : 0.56) / rocket.p.H, w * 0.46 / rocket.p.wide) },
    };
    audio.shimmer(880);
    audio.whoosh();
    const mine = visitNo;
    createParty(world, rocket, who, p.look, () => later(250, () => goTo(nextNumber()))).then(made => { if (mine === visitNo) party = made; });
  }

  function touchDown() {
    const { rocket, L } = world;
    enter('party');
    space.planets = [];
    Object.assign(rocket, { x: path.to.x, y: path.to.y, s: path.to.s, rot: 0, squash: 1.4, power: 0, mood: 'laugh' });
    rocket.eye = null;
    audio.thud();
    world.shake(12);
    sparks.smoke(rocket.x, rocket.y, 18, { size: world.small * 0.08, tint: 'dust', ttl: 1 });
    celebrate.big();
  }

  /* ---- fingers ---- */

  const fingers = new Map();
  const spot = ev => { const box = canvas.getBoundingClientRect(); return [(ev.clientX - box.left) * world.w / box.width, (ev.clientY - box.top) * world.h / box.height]; };
  const animalAt = (x, y, room = 0.1) => {
    let best = null, least = Infinity;
    for (const a of crowd) {
      if (a.state !== 'wait') continue;
      const d = Math.hypot(a.x - x, a.y - a.size * 0.46 - y);
      if (d < a.size * (0.5 + room) && d < least) { least = d; best = a; }
    }
    return best;
  };

  function touch(x, y, f) {
    const { rocket, L } = world;
    if (rocket) rocket.eye = { x, y };
    if (wipe || !rocket) { audio.puff(Math.floor(rand(0, 8))); fx.stars(x, y, 3, 24); return; }
    if (state === 'board') {
      const a = animalAt(x, y);
      if (a) { board(a); f.on = true; return; }
      const side = sides.find(s => Math.hypot(s.x - x, s.y - L.sideH * 0.5 - y) < Math.max(34, L.sideH * 0.6));
      const part = rocket.hit(x, y);
      if (side && part === null) {
        // Another number. Once somebody is aboard it takes two quick taps, so
        // that a stray one does not empty the rocket: the first says hello.
        const sure = !started() || world.time - (side.asked || -9) < 0.9;
        side.asked = world.time;
        side.rocket.squash = 1;
        side.rocket.mood = 'laugh';
        if (sure) { goTo(side.v); return; }
        world.say(side.v);
        audio.honk();
        fx.stars(side.x, side.y - L.sideH, 5, 24);
        return;
      }
      if (part === 'nose') { rocket.squash = 1; rocket.mood = 'laugh'; audio.honk(); fx.hearts(x, y, 3); later(600, () => { if (state === 'board') rocket.mood = 'smile'; }); return; }
      if (typeof part === 'number' && rocket.aboard[part]) { rocket.aboard[part].pop = 1; world.cry(who); world.shout(part + 1, x, y - 30, world.small * 0.24, paintOf(part + 1).body); return; }
      if (part !== null) { rocket.squash = 0.8; if (!board(waiting()[0])) audio.honk(); return; }
      if (y > L.pad.y) { fx.flower(x, y); audio.bell(Math.floor(rand(0, 8))); } else { fx.stars(x, y, 6, 30); audio.bell(Math.floor(rand(0, 8))); }
      for (const o of waiting()) if (Math.random() < 0.6) o.hop = 1;
      return;
    }
    if (state === 'ready') { press(x, y); return; }
    if (state === 'lift' || state === 'arrive') { audio.puff(6); fx.stars(x, y, 4, 24); world.boost = Math.max(world.boost, 0.5); return; }
    if (state === 'fly') {
      const o = space.itemAt(x, y, 14);
      if (o) space.take(o);
      steer(x, y);
      if (world.boost < 0.5) audio.turbo();
      world.boost = 1;
      world.shake(3);
      return;
    }
    if (state === 'choose') {
      const p = space.planetAt(x, y) || (space.planets.length === 1 ? space.planets[0] : null);
      if (p) visit(p);
      else { audio.puff(3); fx.stars(x, y, 4, 24); space.planets.forEach(o => { o.jump = 1; }); }
      return;
    }
    if (state === 'party' && party) { party.touch(x, y); return; }
    audio.pop();
    fx.stars(x, y, 4, 24);
  }
  function steer(x, y) {
    const { rocket, w, h } = world, half = rocket.width * 0.4;
    aim = { x: clamp(x, half, w - half), y: clamp(y + rocket.height * 0.42, Math.min(rocket.height, h * 0.55), h * 0.97) };
  }

  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev), f = { x0: x, y0: y, on: false };
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    fingers.set(ev.pointerId, f);
    touch(x, y, f);
  }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    const [x, y] = spot(ev);
    if (world.rocket) world.rocket.eye = { x, y };
    if (state === 'fly') { steer(x, y); const o = space.itemAt(x, y, 4); if (o) space.take(o); }
    // A finger drawn across the crowd counts everybody it touches.
    else if (state === 'board' && !wipe && Math.hypot(x - f.x0, y - f.y0) > 16 && board(animalAt(x, y, -0.04))) f.on = true;
  }
  function up(ev) {
    const f = fingers.get(ev.pointerId);
    fingers.delete(ev.pointerId);
    if (!f || f.on || started() || state !== 'board' || wipe || ev.type === 'pointercancel') return;
    const [x, y] = spot(ev), dx = x - f.x0;
    if (Math.abs(dx) < world.w * 0.16 || Math.abs(dx) < Math.abs(y - f.y0) * 1.4) return;
    const value = n + (dx < 0 ? 1 : -1);
    if (value >= 1 && value <= LAST) goTo(value); else audio.boing();
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  /* ---- the clock ---- */

  const speed = () => world.h * (0.5 + world.boost * 1.3);
  const engine = () => { const r = world.rocket, at = r.at(0, -6); sparks.flame(at.x, at.y, r.p.W * r.s * 0.52, r.power * (0.7 + world.boost * 0.6), r.rot); };

  const STEP = {
    board(dt) {
      const { rocket, h } = world;
      if (queue.length && world.time - lastCount > COUNT_GAP) count(queue.shift());
      for (const a of crowd) {
        a.come -= dt;
        a.hop = Math.max(0, a.hop - dt * 2.4);
        if (a.state !== 'jump') {
          if (a.state === 'wait' && !a.hop && Math.random() < dt * 0.22) a.hop = 0.8;
          const k = clamp(1 + a.come / 0.45, 0, 1);      // still on the way in
          a.x = a.home.x;
          a.y = a.home.y + (a.come > 0 ? h : k * k * h * 0.5) - Math.abs(Math.sin(a.hop * Math.PI * (a.state === 'next' ? 2 : 1))) * a.size * 0.3;
          continue;
        }
        a.t += dt / 0.52;
        const k = Math.min(1, a.t), s = rocket.seat(a.seat);
        a.x = lerp(a.x0, s.x, k);
        a.y = lerp(a.y0, s.y, k) - Math.sin(k * Math.PI) * h * 0.13;
        if (k === 1) climbIn(a);
      }
    },
    ready(dt) {
      const { rocket } = world;
      rise = Math.min(1, rise + dt * 2.6);
      rocket.shiver = world.quiet ? 0 : rocket.power * 5;
      rocket.stretch = near(rocket.stretch, -0.05 * rocket.power, 8, dt);
      if (rocket.power && Math.random() < dt * 14 * rocket.power) sparks.smoke(world.L.pad.x, world.L.pad.y, 2, { size: world.small * 0.05, spread: 1.4 });
    },
    lift(dt) {
      const { rocket, L, h, w } = world, k = Math.max(0, t - 0.5);
      const alt = h * (0.13 * k + 0.26 * k ** 3), room = clamp(L.pad.y - L.scale * rocket.p.H - h * 0.02, h * 0.03, h * 0.24);
      const ahead = Math.min(alt, room * Math.sin(Math.min(1, k / 2.4) * Math.PI));
      camSpeed = (alt - ahead - cam) / Math.max(dt, 0.001);
      cam = alt - ahead;
      rise = Math.max(0, rise - dt * 4);
      rocket.power = 1;
      rocket.shiver = world.quiet ? 0 : 6 * Math.max(0, 1 - k / 2);
      rocket.stretch = near(rocket.stretch, k ? 0.07 : -0.05, 7, dt);
      const far = ease(clamp(cam / (h * 1.6), 0, 1));
      rocket.s = lerp(L.scale, L.flying, far);
      rocket.x = lerp(L.pad.x, w / 2, far) + Math.sin(k * 5) * w * 0.012 * Math.min(1, k);
      rocket.y = L.pad.y - ahead + (h * 0.8 - L.pad.y) * far;
      if (k) engine();
      if (cam < h * 0.4 && Math.random() < dt * 26) sparks.smoke(L.pad.x, L.pad.y + cam, 1, { size: world.small * 0.09, spread: 2.2, up: 0.08, ttl: 1.8 });
      if (k > 0 && k < 1.6) world.shake(9 * (1 - k / 1.6));
      if (cam >= h * (FAR + 0.05)) fly();
    },
    fly(dt) {
      const { rocket, w, h } = world, to = aim || { x: w * (0.5 + 0.24 * Math.sin(t * 1.5)), y: h * 0.82 };
      rocket.stretch = near(rocket.stretch, 0.02 + world.boost * 0.09, 9, dt);
      glide(to, 7, dt);
      if (fingers.size) world.boost = Math.max(world.boost, 0.45);
      rocket.power = 0.75 + world.boost * 0.5;
      engine();
      space.follow(rocket, dt, speed());
      if (t < FLIGHT - 1.4) space.rain(dt);
      for (let i = 0; i < 6; i++) {
        const y = rocket.y - rocket.height * (i + 0.5) / 6, o = space.itemAt(rocket.x, y, rocket.width * 0.3);
        if (o) { space.take(o); rocket.squash = Math.max(rocket.squash, 0.5); }
      }
      if (t > FLIGHT) choose();
    },
    arrive(dt) { STEP.choose(dt); },
    choose(dt) {
      const { rocket, h, L } = world;
      rocket.s = near(rocket.s, Math.min(L.flying, h * (L.tall ? 0.28 : 0.45) / rocket.p.H), 3, dt);
      rocket.stretch = near(rocket.stretch, 0, 6, dt);
      if (state === 'choose') rocket.mood = 'smile';
      glide({ x: parking.x, y: parking.y + Math.sin(t * 2) * h * 0.008 }, 3.4, dt);
      rocket.power = 0.35;
      engine();
      // One planet and nobody touching it: the rocket finds its own way.
      if (state === 'choose' && space.planets.length === 1 && t > 7) visit(space.planets[0]);
    },
    dart(dt) {
      const { rocket } = world, k = Math.min(1, t / 0.5), e = k * k, p = path.p;
      const tx = p.x, ty = p.y + (p.right ? 0 : p.r * 0.95) + rocket.height * 0.45;
      rocket.x = lerp(path.x, tx, e); rocket.y = lerp(path.y, ty, e);
      rocket.rot = near(rocket.rot, Math.atan2(p.x - path.x, path.y - rocket.height * 0.45 - p.y) * (1 - k), 14, dt);
      rocket.power = 1.1;
      engine();
      if (k === 1) arriveAt(p);
    },
    back(dt) {
      const { rocket, h } = world, k = Math.min(1, t / 0.95), e = 1 - (1 - k) ** 2;
      rocket.x = lerp(path.x, parking.x, e);
      rocket.y = lerp(path.y, parking.y, e) - Math.sin(k * Math.PI) * h * 0.04;
      rocket.rot = path.spin * (1 - e) * 12.566;
      if (k < 1) return;
      if (misses > 1) for (const o of space.planets) if (!o.right) o.gone = true;
      rocket.rot = 0;
      enter('choose');
      later(500, ask);
    },
    land() {
      const { rocket, w, h, L } = world, k = Math.min(1, t / 1.35), e = ease(k), p = path.p, to = path.to;
      p.r = lerp(path.r, path.R, e ** 1.6);
      p.x = lerp(path.px, w / 2, e);
      p.y = lerp(path.py, L.surface + path.R, e ** 1.6);
      p.plain = Math.min(1, k * 2.6);
      rocket.x = lerp(path.x, to.x, e);
      rocket.y = lerp(path.y, to.y, e) - Math.sin(k * Math.PI) * h * 0.12;
      rocket.s = lerp(path.s, to.s, e);
      rocket.rot = (world.quiet ? 0 : 1) * e * 6.2832;
      rocket.power = 0.6;
      if (k > 0.35) engine();
      if (k === 1 && party) touchDown();
    },
    party(dt) { if (party) party.update(dt); world.rocket.stretch = near(world.rocket.stretch, 0, 8, dt); },
    load() {},
  };
  // The rocket leans into the way it goes.
  function glide(to, rate, dt) {
    const { rocket, w } = world, x = rocket.x;
    rocket.x = near(x, to.x, rate, dt);
    rocket.y = near(rocket.y, to.y, rate * 0.7, dt);
    rocket.rot = near(rocket.rot, clamp((rocket.x - x) / Math.max(dt, 0.001) / w * 0.5, -0.5, 0.5), 9, dt);
  }

  function update(dt) {
    world.time += dt;
    t += dt;
    jolt *= Math.exp(-5 * dt);
    pressed = Math.max(0, pressed - dt);
    flash = Math.max(0, flash - dt * 4);
    world.boost *= Math.exp(-1.7 * dt);
    if (state !== 'lift') camSpeed = 0;
    // The rainbow follows the flight and flows away once it is over.
    if (space.rainbow && world.rocket && state !== 'fly') space.drift(dt, world.h * 1.1);
    const afloat = ['fly', 'arrive', 'choose', 'dart', 'back'].includes(state);
    space.update(dt, state === 'lift' ? camSpeed * 0.25 : afloat ? (state === 'fly' ? speed() : world.h * 0.12) : 0);
    STEP[state](dt);
    sparks.update(dt, state === 'lift' ? camSpeed : afloat ? speed() * 0.5 : 0);
    if (world.rocket) world.rocket.update(dt);
    for (const s of sides) s.rocket.update(dt);
    for (const s of shots) s.age += dt;
    shots = shots.filter(s => s.age < 1);
    if (wipe) {
      if (!wipe.open) {
        wipe.k = Math.min(1, wipe.k + dt / 0.42);
        if (wipe.k === 1 && !wipe.busy) { wipe.busy = true; const now = wipe; wipe.change().then(() => { now.open = true; }); }
      } else if ((wipe.k -= dt / 0.5) <= 0) wipe = null;
    }
  }

  /* ---- the picture ---- */

  function drawCrowd() {
    for (const a of [...crowd].sort((p, q) => p.home.y - q.home.y)) {
      if (a.state === 'in' || a.state === 'jump') continue;
      g.fillStyle = 'rgba(40, 56, 40, 0.2)';
      g.beginPath(); g.ellipse(a.home.x, a.home.y - a.size * 0.01, a.size * 0.32, a.size * 0.07, 0, 0, 7); g.fill();
      const img = picture(who), sway = Math.sin(world.time * 3 + a.phase) * 0.035, high = a.state === 'next' ? 1.12 : 1;
      if (!img.complete || !img.naturalWidth) continue;
      g.save();
      g.translate(a.x, a.y);
      g.rotate(sway);
      g.scale(high, high * (1 + Math.sin(world.time * 4 + a.phase) * 0.015));
      g.drawImage(img, -a.size / 2, -a.size * 0.97, a.size, a.size);
      g.restore();
    }
  }
  function drawJumpers() {
    for (const a of crowd) {
      if (a.state !== 'jump') continue;
      const k = Math.min(1, a.t), s = a.size * lerp(1.1, 0.42, k * k);
      g.save();
      g.translate(a.x, a.y - s * 0.4 * (1 - k));
      g.rotate(a.spin * ease(k) * 6.283);
      g.drawImage(picture(who), -s / 2, -s / 2, s, s);
      g.restore();
    }
  }
  function drawButton() {
    if (rise <= 0 || buttons.length < 2) return;
    const { L, h } = world, b = L.button, down = pressed > 0 || !left, art = buttons[down ? 1 : 0];
    if (!art) return;
    const up = 1 - (1 - rise) ** 3 * (1 - 1.7 * rise), k = b.r / 132 * (state === 'ready' && left && !down ? 1 + Math.sin(world.time * 6) * 0.03 : 1);
    const [x, y, w, hh] = art.vb, top = b.y + (1 - up) * h * 0.5 + cam;
    if (state === 'ready' && left && !down) {
      const q = (world.time * 1.1) % 1;
      g.strokeStyle = '#ffe27a'; g.globalAlpha = 1 - q; g.lineWidth = 7;
      g.beginPath(); g.ellipse(b.x, top + b.r * 0.1, b.r * (1 + q * 0.3), b.r * (0.5 + q * 0.3), 0, 0, 7); g.stroke();
      g.globalAlpha = 1;
    }
    g.drawImage(art.canvas, b.x + x * k, top + y * k, w * k, hh * k);
    if (left) world.write(g, left, b.x, top + (down ? 14 : -20) * k, 66 * k);
  }
  function drawWipe() {
    if (!wipe || !space.art.cloud) return;
    const { w, h } = world, [x, y, cw, ch] = space.art.cloud.vb, big = Math.max(w, h) / 330;
    for (const p of wipe.puffs) {
      const k = clamp((wipe.k - p.late) / 0.62, 0, 1), s = ease(k) * big;
      if (s) g.drawImage(space.art.cloud.canvas, p.x * w + x * s, p.y * h + y * s, cw * s, ch * s);
    }
    g.globalAlpha = clamp((wipe.k - 0.72) / 0.28, 0, 1);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
  }

  function draw() {
    const { w, h, rocket, L, dpr } = world, up = Math.min(cam, h * FAR);
    heaven.style.transform = `translate3d(0, ${up.toFixed(1)}px, 0)`;
    if (scene) {
      scene.style.transform = `translate3d(0, ${cam.toFixed(1)}px, 0)`;
      scene.style.visibility = cam > h ? 'hidden' : 'visible';
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (jolt > 0.4) g.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
    space.drawSky(g, MOODS[moodAt] === 'night' ? Math.max(0.35, clamp(cam / h, 0, 1)) * (cam < 1 ? 0 : 1) : clamp((cam / h - 1.4) / 1.2, 0, 1));
    if (cam < h * 2.5) space.drawClouds(g, cam);
    if (!rocket || !L) { drawWipe(); return; }
    if (cam < h) {
      for (const s of sides) {
        s.rocket.y = s.y + cam;
        s.rocket.draw(g);
        g.fillStyle = '#fffaf0'; g.strokeStyle = '#6b4a3a'; g.lineWidth = 2.5;
        const r = L.sideH * 0.25, y = s.y + cam - L.sideH * 1.12;
        g.beginPath(); g.arc(s.x, y, r, 0, 7); g.fill(); g.stroke();
        g.font = `900 ${Math.round(r * 1.25)}px ${world.font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = s.rocket.paint.dark; g.fillText(String(s.v), s.x, y + 1);
      }
    }
    if (party && (state === 'land' || state === 'party')) {
      space.drawPlanets(g);
      g.globalAlpha = state === 'party' ? 1 : clamp((t - 1) / 0.35, 0, 1);
      party.drawBack(g);
      g.globalAlpha = 1;
    } else space.drawPlanets(g);
    if (state !== 'party') space.drawTrail(g, rocket.p.W * rocket.s * 0.8);
    sparks.drawFire(g);
    if (state === 'fly' || state === 'arrive') space.drawItems(g);
    rocket.draw(g);
    if (state === 'board') { drawJumpers(); drawCrowd(); }
    sparks.drawSmoke(g);
    drawButton();
    if (state === 'party') party.drawFront(g);
    sparks.drawSparks(g);
    for (const s of shots) {
      const k = s.age, pop = k < 0.22 ? 1.25 * Math.sin(k / 0.22 * 1.9) : 1.18 - Math.min(0.18, (k - 0.22) * 1.2);
      g.globalAlpha = clamp((1 - k) * 3, 0, 1);
      world.write(g, s.value, s.x, s.y - k * h * 0.06, s.size * Math.max(0.05, pop), s.color);
    }
    g.globalAlpha = 1;
    if (flash) { g.globalAlpha = flash * 0.8; g.fillStyle = '#fff8d8'; g.fillRect(-20, -20, w + 40, h + 40); g.globalAlpha = 1; }
    drawWipe();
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

  // Turned: the number starts over at the new size. A Safari toolbar sliding
  // in or out only changes the height a little; that waits for the next number.
  const outgrown = () => stage.clientWidth && (stage.clientWidth !== world.w || stage.clientHeight !== world.h);
  function fit() { if (outgrown()) { size(); space.place(); fx.resize(); } }
  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !outgrown()) return;
      if (stage.clientWidth === world.w && Math.abs(stage.clientHeight / world.h - 1) < 0.16 && (state !== 'board' || counted || queue.length)) return;
      const again = state === 'land' || state === 'party' ? nextNumber() : n;
      wipe = null;
      timers.forEach(clearTimeout);
      timers.clear();
      setup(again);
    }, 150);
  }
  window.addEventListener('resize', onResize);

  // Nobody has touched anything for a while.
  setReprompt(() => {
    if (state === 'board') { waiting().forEach((a, i) => later(i * 90, () => { a.hop = 1; })); audio.squeak(); }
    else if (state === 'ready') { pressed = 0.12; audio.click(); }
    else if (state === 'choose') { const p = target(); if (p) { p.glow = 3; p.jump = 1; } world.say(n); }
  });

  size();
  space.place();
  setup(n);
  frame = requestAnimationFrame(tick);
  // For the browser tests: what is where.
  root.look = () => ({
    state, n, level, counted, left, wiping: !!wipe,
    crowd: crowd.filter(a => a.state === 'wait' && a.come < -0.45).map(a => ({ x: a.x, y: a.y - a.size * 0.46, size: a.size })),
    sides: sides.map(s => ({ v: s.v, x: s.x, y: s.y - world.L.sideH * 0.5 })),
    button: world.L && world.L.button, planets: space.planets.map(p => ({ n: p.n, right: p.right, x: p.x, y: p.y, r: p.r, gone: !!p.gone })),
    rocket: world.rocket && { x: world.rocket.x, y: world.rocket.y, height: world.rocket.height, width: world.rocket.width }, caught: space.caught,
    party: party && party.look(),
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
