// The rescue town. The telephone rings, a bubble shows what went wrong, and in
// the garage below somebody is just right for the job. Out it bursts, races
// down the street, and then it is the child's finger that works the hose, the
// bucket, the hook or the wrecking ball (jobs/*.js). After three jobs all three
// vehicles come back, piled up as high as the screen, for a parade.
//
//   load -> call -> leap -> drive -> job -> call ... -> parade -> call
//
// Between them a big roll-up door comes down over the whole screen.

import { quietMotion } from '../../engine/calm.js';
import { createPictures } from '../../engine/cutouts.js';
import { createFx } from '../../engine/fx.js';
import { cloud } from '../../engine/scenery.js';
import { createSparks } from '../../engine/sparks.js';
import { rasterize } from '../../engine/storybook.js';
import { cycler, pick, pickN, randFloat as rand, shuffle } from '../../engine/rand.js';
import { drawDoor, garageArt, skylineArt, streetArt } from './art.js';
import { ALIKE, CLEAR, HELPERS, PLACES, PLAN, SMALL } from './cast.js';
import { FLEET, createGarage, createRig } from './fleet.js';
import { garage as plan, measure } from './layout.js';
import { JOBS } from './jobs/index.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const DOORS = [['#ff7f6b', '#d95a4c'], ['#4fb7d8', '#3390b4'], ['#ffb83d', '#d99224'], ['#9a7be0', '#7657bd']];
const nextPlace = cycler(PLACES);
// The fire engine opens the game; after that every job comes once before any
// comes again.
let waitingJobs = ['fire'];
function nextJob() {
  if (!waitingJobs.length) waitingJobs = shuffle(Object.keys(JOBS));
  const id = waitingJobs.shift();
  if (!waitingJobs.length && id === 'fire') waitingJobs = shuffle(Object.keys(JOBS).filter(o => o !== 'fire'));
  return id;
}

export function openTown(ctx) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'tg';
  const canvas = document.createElement('canvas');
  canvas.className = 'tg-play';
  root.append(canvas);
  stage.append(root);
  const g = canvas.getContext('2d');

  let alive = true, visit = 0, state = 'load', t = 0, level = 1, round = null, call = null, rig = null, job = null;
  let cam = 0, jolt = 0, hint = null, lastComfort = -99, door = { shut: 1, t: 0, state: 'shut', color: 0 }, traffic = [], parade = null;
  const timers = new Set(), pulses = new Map(), fingers = new Map();
  const later = (ms, fn) => {
    const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
    timers.add(id);
  };

  const world = {
    w: stage.clientWidth, h: stage.clientHeight, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion(),
    font: getComputedStyle(document.body).fontFamily || 'sans-serif', audio, L: null, fingers, level: 1,
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    after: later, voiceOf,
    // Plays something at most once every `gap` seconds.
    pulse(key, gap, fn) { if (world.time - (pulses.get(key) || -99) < gap) return; pulses.set(key, world.time); fn(); },
    paint(q, sprite, x, y, k = 1, rot = 0, sx = 1) { if (!sprite) return; q.save(); q.translate(x, y); if (rot) q.rotate(rot); q.scale(k * sx, k); q.drawImage(sprite.canvas, ...sprite.vb); q.restore(); },
    // No picture bigger than a screen needs: huge ones make old tablets crawl.
    raster(def, k) { return rasterize(def, Math.min(k, 1500 / Math.max(def.vb[2], def.vb[3]))); },
  };
  const fx = world.fx = createFx(root);
  const sparks = world.sparks = createSparks(world);
  const pictures = createPictures(world);
  const fleet = createGarage(world);

  function enter(next) { state = next; t = 0; root.dataset.state = next; hint = null; }
  function voiceOf(card) { return !!(card && card.sound) && audio.playVoice(card.voiceKey, { channel: 'animal', volume: 0.8 }); }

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

  const load = cards => Promise.all(cards.map(c => { if (c.sound) audio.load(c.voiceKey, c.sound); return pictures.get(c, true); }));

  async function newRound(jobs, there) {
    level = world.level = difficulty();
    const place = PLACES.find(p => p.id === there) || (round && !jobs ? nextPlace() : round ? round.place : PLACES[0]), { L } = world, k = world.dpr * L.u;
    const [street, skyline, ...clouds] = await Promise.all([
      world.raster(streetArt(place, L), k), world.raster(skylineArt(place, L), k * 0.8),
      world.raster(cloud(...place.light), k * 0.9), world.raster(cloud(...place.light), k * 0.6),
    ]);
    return { place, street, skyline, clouds, jobs: jobs || [nextJob(), nextJob(), nextJob()], i: 0, done: [], seen: [] };
  }

  // One call: the trouble, who waits in the garage, and all their pictures.
  async function newCall(r) {
    const { L } = world, id = r.jobs[r.i], kind = JOBS[id], helper = HELPERS[id], doors = PLAN[level].doors[r.i];
    const others = Object.keys(FLEET).filter(v => v !== helper), twins = ALIKE[helper];
    const near = PLAN[level].alike ? [pick(twins)] : [], easy = shuffle(others.filter(v => !near.includes(v) && !(level < 3 && twins.includes(v))));
    const ids = shuffle([helper, ...near, ...easy].slice(0, doors)), extra = pickN(['car', 'bus', 'icecream', 'bike'].filter(v => !ids.includes(v)), 2);
    const cast = kind.cast ? kind.cast(level) : pickN(SMALL.filter(c => !r.seen.includes(c.id)), kind.friends(level, L));
    r.seen.push(...cast.map(c => c.id));
    const layout = plan(L, doors), defs = kind.art ? kind.art(L, r.place, level) : {};
    const [kits, extras, pics, stars, front, art] = await Promise.all([
      Promise.all(ids.map(v => fleet.get(v))), Promise.all(extra.map(v => fleet.get(v))), load(cast),
      kind.star ? Promise.all(kind.star(level).map(c => { if (c.sound) audio.load(c.voiceKey, c.sound); return pictures.get(c); })) : [],
      world.raster(garageArt(r.place, L, layout), world.dpr),
      Promise.all(Object.entries(defs).map(async ([key, [def, k]]) => [key, await world.raster(def, k * world.dpr)])).then(Object.fromEntries),
    ]);
    if (!alive) return null;
    const bays = layout.bays.map((b, i) => {
      const v = createRig(world, kits[i]);
      Object.assign(v, { x: b.x + b.w / 2, y: b.y + b.h - 5 * L.u, k: b.k });
      return { ...b, rig: v, right: ids[i] === helper, shut: 1, open: false, color: DOORS[(i + r.i) % 4], dash: null };
    });
    const made = kind.create(world, { art, pics: pics.filter(Boolean), stars: stars.filter(Boolean), level, place: r.place, L });
    return { id, helper, bays, bubble: layout.bubble, box: layout.box, front, job: made, extras: extras.map(e => createRig(world, e)), listen: PLAN[level].listen === r.i && CLEAR.includes(helper), slipped: false, asked: false, patience: 0, pop: 0 };
  }

  /* ---- the big door between two scenes ---- */

  // Comes down, waits until the next scene is painted, and goes up again.
  function curtain(ready, then) {
    const mine = visit;
    Object.assign(door, { state: 'down', t: 0, color: (door.color + 1) % 4, ready: null });
    audio.rollDoor(true);
    ready.then(got => { if (alive && mine === visit && got) door.ready = () => then(got); });
  }
  function moveDoor(dt) {
    door.t += dt;
    if (door.state === 'down') {
      door.shut = Math.min(1, (door.t / 0.42) ** 2);
      if (door.shut === 1) { door.state = 'shut'; world.shake(14); sparks.clear(); }
    } else if (door.state === 'shut' && door.ready) {
      const go = door.ready;
      door.ready = null; door.state = 'up'; door.t = 0;
      audio.rollDoor();
      go();
    } else if (door.state === 'up') {
      door.shut = 1 - ease(Math.min(1, door.t / 0.5));
      if (door.shut === 0) door.state = 'open';
    }
  }

  async function begin(jobs, place) {
    const mine = ++visit;
    enter('load');
    rig = job = call = parade = null; traffic = []; cam = 0;
    Object.assign(door, { shut: 1, state: 'shut', t: 0, ready: null });
    const r = await newRound(jobs, place);
    if (!alive || mine !== visit) return;
    const c = await newCall(r);
    if (!c || mine !== visit) return;
    door.ready = () => { round = r; ring(c); };
  }
  // The next call of this round, or the parade.
  function onward() {
    round.done.push(rig);
    round.i++;
    const r = round;
    if (r.i < r.jobs.length) curtain(newCall(r), ring);
    else curtain(Promise.resolve(true), startParade);
  }

  /* ---- the call ---- */

  function ring(c) {
    call = c; rig = job = parade = null; cam = 0; traffic = [];
    root.dataset.round = Number(root.dataset.round || 0) + 1;
    root.dataset.job = c.id; root.dataset.level = level;
    enter('call');
    const mine = visit;
    later(420, () => { if (mine === visit && call === c && state === 'call') audio.phone(); });
    c.bays.forEach((b, i) => later(900 + i * 190, () => { if (mine === visit && state === 'call') openBay(b); }));
    later(1500 + c.bays.length * 190, () => { if (mine === visit && call === c && state === 'call') prompt(level === 1); });
  }
  function openBay(b) { if (b.open) return; b.open = true; audio.rollDoor(); b.rig.squash(0.6); }
  // The sound of the vehicle that is needed, and nothing else.
  function prompt(help = false) {
    if (state !== 'call') return;
    call.asked = true; call.pop = 1;
    const b = call.bays.find(o => o.right), { sound } = FLEET[call.helper];
    if (typeof audio[sound] === 'function') audio[sound]();
    if (help && b.open) { b.rig.jump(0.42); b.rig.feel('laugh', 1); b.rig.flash = 1.2; hint = { x: b.x + b.w / 2, y: b.y + b.h / 2, r: Math.min(b.w, b.h) * 0.5, t: 0 }; }
  }
  function right(b) {
    const mine = visit;
    if (call.bays.length > 1) recordOutcome(true, FLEET[call.helper].name);
    rig = b.rig; b.gone = true;
    rig.from = { x: rig.x, y: rig.y, k: rig.k };
    rig.feel('laugh', 2);
    enter('leap');
    call.listen = false;
    rig.call(); audio.rev(2); world.shake(10);
    fx.stars(rig.x, rig.y - 60 * rig.k, 14, b.w * 0.5);
    sparks.smoke(rig.x - b.w * 0.3, rig.y, 7, { spread: 0.4, size: 30 * world.L.u, tint: 'dust' });
    later(150, () => { if (mine === visit) audio.spring(4); });
  }
  // The wrong one is so keen that it races right round the town.
  function wrong(b) {
    if (b.dash) return;
    if (call.asked && !call.slipped) { call.slipped = true; recordOutcome(false, FLEET[call.helper].name); }
    call.listen = false;
    b.dash = { t: 0, x: b.rig.x, y: b.rig.y };
    b.rig.call(); b.rig.squash(1);
    audio.whoosh();
    const mine = visit, c = call;
    if (world.time - lastComfort > 9) { lastComfort = world.time; later(900, () => speech.encourage()); }
    later(1700, () => { if (mine === visit && call === c && state === 'call') prompt(level === 1); });
  }
  function moveBay(b, dt) {
    if (b.open) b.shut = Math.max(0, b.shut - dt * 3.4);
    const v = b.rig, d = b.dash;
    v.speed = 0;
    if (d) {
      d.t += dt / 1.35;
      const out = world.w + 160 * v.k;
      v.speed = 900;
      if (d.t < 0.45) { v.x = d.x + (out - d.x) * (d.t / 0.45) ** 2; v.rot = -0.12 * Math.min(1, d.t * 8); }
      else { if (!d.back) { d.back = true; audio.jet(); } const k = (d.t - 0.45) / 0.55; v.x = mix(-200 * v.k, d.x, 1 - (1 - Math.min(1, k)) ** 2); v.rot = 0; }
      if (d.t >= 1) { v.x = d.x; b.dash = null; v.squash(1.2); audio.skid(); v.feel('dizzy', 1); fx.stars(v.x, v.y - 80 * v.k, 6, 40); }
    }
    const f = [...fingers.values()].pop();
    v.look = f ? [clamp((f.x - v.x) / 120, -1, 1), clamp((f.y - v.y) / 120, -1, 1)] : [Math.sin(world.time * 0.9 + v.x), -0.4];
    v.update(dt);
  }

  /* ---- the race through town ---- */

  const air = () => rig.v.go === 'fly' ? world.L.h * (world.L.tall ? 0.24 : 0.2) + Math.sin(world.time * 2.6) * 10 * world.L.u : 0;
  function startDrive() {
    const { L } = world;
    enter('drive');
    Object.assign(rig, { x: L.w * (L.tall ? 0.47 : 0.36), y: L.ground - air(), k: L.big, rot: 0 });
    if (rig.v.go !== 'fly') { rig.squash(1.3); audio.thud(); sparks.smoke(rig.x, L.ground, 8, { spread: 0.5, size: 34 * L.u, tint: 'dust' }); }
    rig.siren = true; world.shake(16);
    audio.rev(5);
    drive = { t: 0, turbo: 0, braked: false };
    // Two slowpokes ahead. They hop over whoever is in such a hurry.
    traffic = call.extras.map((v, i) => Object.assign(v, { x: 0, ahead: L.way * (0.42 + i * 0.27) + L.w * 0.35, y: L.ground, k: L.big * 0.62, flown: null, speed: 60 }));
  }
  let drive = null;
  function moveDrive(dt) {
    const { L } = world, T = 3.1;
    drive.turbo = Math.max(0, drive.turbo - dt);
    drive.t = Math.min(1, drive.t + dt / T * (drive.turbo > 0 ? 1.7 : 1));
    const q = drive.t, was = cam;
    cam = L.way * (q < 0.2 ? q * q * 2.9 : q > 0.8 ? 1 - (1 - q) ** 2 * 2.9 : 0.116 + (q - 0.2) / 0.6 * 0.768);
    const v = (cam - was) / Math.max(dt, 0.001), k = ease(clamp((q - 0.8) / 0.2, 0, 1)), goal = call.job.park;
    rig.speed = v / rig.k;
    rig.x = mix(L.w * (L.tall ? 0.47 : 0.36), goal.x, k); rig.k = mix(L.big, goal.k, k);
    rig.y = mix(L.ground - air(), goal.y, k);
    rig.rot = clamp(-0.05 + Math.sin(world.time * 17) * 0.012 * Math.min(1, v / 500) + (q > 0.8 ? 0.13 * Math.sin(k * Math.PI) : 0), -0.3, 0.3);
    if (rig.v.go !== 'fly') world.pulse('dust', 0.12, () => sparks.smoke(rig.x - 120 * rig.k, L.ground, 1, { spread: 0.16, size: 18 * L.u, tint: 'dust', ttl: 0.6 }));
    if (rig.v.chimney) world.pulse('steam', 0.13, () => { const [x, y] = rig.at(...rig.v.chimney); sparks.smoke(x, y, 1, { spread: 0.1, up: 0.1, size: 20 * L.u, ttl: 0.8 }); });
    world.pulse('engine', 0.62, () => { if (q < 0.75) { if (rig.id === 'firetruck') audio.siren(); else if (rig.v.go === 'fly') audio.chopChop(); else audio.puttPutt(); } });
    if (q > 0.8 && !drive.braked) { drive.braked = true; audio.skid(); rig.squash(0.8); }
    for (const c of traffic) {
      if (!c.flown) c.ahead += 60 * L.u * dt;
      c.x = c.ahead - cam + (c.flown ? 0 : L.w * 0.1);
      if (!c.flown && c.x - rig.x < 210 * rig.k && rig.v.go !== 'fly') { c.flown = { t: 0, x: c.x }; c.flipOver(-1); c.feel('oh', 1.4); audio.boing(); world.after(120, () => audio.honk()); }
      if (c.flown) { c.flown.t += dt / 1.05; c.x = mix(c.flown.x, rig.x - L.w * 0.75, Math.min(1, c.flown.t)); c.y = L.ground - Math.sin(Math.min(1, c.flown.t) * Math.PI) * Math.min(L.h * 0.42, 330 * L.big); }
      c.update(dt);
    }
    if (q >= 1) startJob();
  }
  function startJob() {
    enter('job');
    traffic = [];
    cam = world.L.way;
    job = call.job;
    rig.siren = false; rig.speed = 0; rig.rot = 0;
    Object.assign(rig, { x: job.park.x, y: job.park.y, k: job.park.k });
    world.rig = rig;
    job.live = true;
    job.start(rig);
    call.patience = 0;
  }

  /* ---- the parade ---- */

  function startParade() {
    const { L } = world, crew = round.done.slice().sort((a, b) => (a.v.go === 'fly') - (b.v.go === 'fly') || b.v.top - a.v.top);
    const k = L.tall ? Math.min(L.w * 0.8 / 262, (L.ground - L.top) * 0.86 / (crew.reduce((sum, v) => sum + v.v.top, 0) + 110)) : Math.min(L.w * 0.3 / 262, L.h * 0.5 / 170);
    call = null; job = null; rig = null; traffic = [];
    const riders = crew.flatMap(v => v.riders), giants = riders.filter(r => r.size > 1), little = riders.filter(r => !(r.size > 1));
    crew.forEach((v, i) => {
      Object.assign(v, { k, rot: 0, flip: 1, up: 0, vup: 0, folded: true, ladder: 0, lid: 0, wild: 0, hidden: false, alpha: 1, siren: true, x: L.tall ? L.w / 2 : L.w * (0.18 + i * 0.32), y: L.ground });
      v.riders = (L.tall ? (i === crew.length - 1 ? [...little.slice(0, Math.max(3, 5 - giants.length)), ...giants.slice(0, 2)] : []) : v.riders.slice(0, 5)).map(r => ({ ...r, t: 1 }));
    });
    parade = { crew, t: 0, big: false, off: false };
    enter('parade');
    audio.softFanfare();
  }
  function moveParade(dt) {
    const { L } = world, p = parade, inn = 1 - (1 - clamp(p.t / 1.1, 0, 1)) ** 3;
    p.t += dt;
    cam += 330 * L.u * dt;
    let floor = L.ground;
    p.crew.forEach((v, i) => {
      v.speed = 330 * L.u / v.k;
      const base = L.tall ? L.w / 2 + Math.sin(world.time * 2.1 + i * 0.9) * i * 9 * L.u : L.w * (0.18 + i * 0.32);
      v.x = base - (1 - inn) * (L.w + i * 260 * L.u);
      v.y = floor - (L.tall && v.v.go === 'fly' ? 6 * L.u : 0) - (!L.tall && v.v.go === 'fly' ? L.h * 0.16 + Math.sin(world.time * 2.4) * 9 : 0);
      if (!p.off) v.rot = Math.sin(world.time * 2.1 + i * 0.9 + 0.7) * (L.tall ? 0.028 * i : 0.02);
      v.look = [Math.sin(world.time * 1.4 + i), -0.3];
      v.update(dt);
      if (L.tall) floor = v.y - v.up - v.v.top * v.k;
    });
    world.pulse('beat', 0.42, () => { if (p.t > 1 && !p.off) { const v = pick(p.crew); v.squash(0.7); audio.note(pick([261.6, 329.6, 392, 523.3, 659.3])); } });
    world.pulse('sky', world.quiet ? 1.6 : 0.8, () => { if (p.t > 0.9) sparks.firework(rand(0.1, 0.9) * L.w, L.kerb, rand(0.12, 0.88) * L.w, rand(0.1, 0.36) * L.h, pick(['ball', 'rings', 'star', 'heart']), world.small * rand(0.2, 0.32)); });
    if (p.t > 1.2 && !p.big) { p.big = true; p.crew.forEach((v, i) => later(i * 260, () => v.call())); celebrate.big(); }
    if (p.t > 8.4 && !p.off) {
      p.off = true;
      p.crew.slice().reverse().forEach((v, i) => later(i * 240, () => { v.jump(3.2); v.flipOver(1); audio.trampoline(i * 3); }));
      const r = newRound(), mine = visit;
      later(1300, () => { if (mine === visit) curtain(r.then(got => newCall(got).then(c => c && { got, c })), ({ got, c }) => { round = got; ring(c); }); });
    }
  }

  /* ---- fingers ---- */

  const spot = ev => { const b = canvas.getBoundingClientRect(); return [(ev.clientX - b.left) * world.w / b.width, (ev.clientY - b.top) * world.h / b.height]; };
  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    const f = { x, y, x0: x, y0: y, px: x, py: y, id: ev.pointerId };
    fingers.set(ev.pointerId, f);
    if (call) call.patience = 0;
    hint = null;
    if (door.shut > 0.6) { audio.clack(Math.floor(rand(0, 9))); jolt = Math.max(jolt, world.quiet ? 0 : 5); fx.stars(x, y, 5, 40); return; }
    if (state === 'call') { tapCall(x, y); return; }
    if (state === 'leap' || state === 'drive') {
      if (rig.v.go === 'fly') rig.flipOver(-1); else rig.jump(1.1);
      if (drive) drive.turbo = 0.5;
      world.pulse('horn', 0.5, () => rig.call()); audio.turbo();
      fx.stars(x, y, 6, 40);
      return;
    }
    if (state === 'job' && job) { if (!job.down(x, y, f)) nothing(x, y); return; }
    if (state === 'parade') {
      const v = parade.crew.find(o => o.covers(x, y));
      if (v) { v.jump(0.75); v.call(); fx.stars(x, y, 8, 50); } else sparks.firework(x, world.L.kerb, x, y, pick(['ball', 'rings', 'star', 'heart', 'circle']), world.small * rand(0.18, 0.3));
      return;
    }
    fx.stars(x, y, 4, 26); audio.pop();
  }
  // Where nothing is to be done something small happens all the same.
  function nothing(x, y) {
    if (rig && rig.covers(x, y)) { rig.jump(0.5); world.pulse('horn', 0.4, () => rig.call()); fx.stars(x, y, 6, 36); return; }
    fx.stars(x, y, 5, 30); audio.pop();
  }
  function tapCall(x, y) {
    const { bubble, bays } = call, b = bays.find(o => x > o.x - 8 && x < o.x + o.w + 8 && y > o.y - 8 && y < o.y + o.h + 8);
    if (b) { if (!b.open) openBay(b); if (b.right) right(b); else wrong(b); return; }
    if (Math.hypot(x - bubble.x, y - bubble.y) < bubble.r * 1.12) { prompt(level < 3); fx.stars(x, y, 6, 40); return; }
    nothing(x, y);
  }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    f.px = f.x; f.py = f.y;
    [f.x, f.y] = spot(ev);
    if (state === 'job' && job && door.shut < 0.6) job.move(f.x, f.y, f);
  }
  function up(ev) {
    const f = fingers.get(ev.pointerId);
    fingers.delete(ev.pointerId);
    if (f && state === 'job' && job && job.up) job.up(f.x, f.y, f);
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  // Shows where a finger could go next.
  function help() {
    if (state === 'call') { prompt(true); return; }
    if (state !== 'job' || !job || job.ending) return;
    const [spotted] = job.targets();
    if (spotted) hint = { x: spotted.x, y: spotted.y, r: spotted.r || world.small * 0.13, t: 0 };
    rig.squash(0.8); rig.feel('oh', 0.8);
    world.pulse('nudge', 3, () => audio.shimmer(620));
  }

  /* ---- the clock ---- */

  function update(dt) {
    world.time += dt; t += dt;
    jolt *= Math.exp(-7 * dt);
    if (door.state !== 'open') moveDoor(dt);
    if (hint && (hint.t += dt) > 2.4) hint = null;
    if (!round) return;
    if (call) {
      call.pop = Math.max(0, call.pop - dt * 1.6);
      if (state === 'call') {
        call.bays.forEach(b => moveBay(b, dt)); call.job.update(dt);
        call.patience += dt;
        if (call.patience > (level === 1 ? 7 : 10) && !fingers.size) { call.patience = 0; prompt(level < 3 || call.slipped); }
      } else if (state === 'leap') {
        const { L } = world, k = Math.min(1, t / 0.72), a = rig.from, e = ease(k), fly = rig.v.go === 'fly';
        rig.x = mix(a.x, L.w * (L.tall ? 0.47 : 0.36), e); rig.k = mix(a.k, L.big, e);
        rig.y = mix(a.y, L.ground - air(), e) - (fly ? 0 : Math.sin(k * Math.PI) * L.h * 0.15);
        rig.rot = fly ? -0.2 * Math.sin(k * Math.PI) : -Math.sin(k * Math.PI) * 0.45;
        rig.speed = 700; rig.update(dt);
        call.job.update(dt);
        if (k >= 1) startDrive();
      } else if (state === 'drive') { call.job.update(dt); moveDrive(dt); if (rig) rig.update(dt); }
      else if (state === 'job') {
        job.update(dt); rig.update(dt);
        if (!fingers.size && !job.ending) { call.patience += dt; if (call.patience > 5) { call.patience = 0; help(); } }
        if (job.done && door.state === 'open') { rig.speed = 0; const over = onward; job.done = false; job.over = true; over(); }
      }
    }
    if (state === 'parade' && parade) moveParade(dt);
    sparks.update(dt);
  }

  /* ---- drawing ---- */

  function backdrop(q, at) {
    const { w, h, L } = world, { place } = round, sky = q.createLinearGradient(0, 0, 0, L.kerb);
    place.sky.forEach((c, i) => sky.addColorStop(i / 2, c));
    q.fillStyle = sky; q.fillRect(-40, -40, w + 80, h + 80);
    const mx = w * (L.tall ? 0.8 : 0.6), my = L.tall ? L.top + 46 * L.u : 44 * L.u, r = 30 * L.u;
    if (place.dark) { q.fillStyle = '#fff6c8'; for (let i = 0; i < 40; i++) { q.globalAlpha = 0.45 + 0.45 * Math.sin(world.time * 2 + i * 1.7); q.fillRect((i * 97.3 % 100) / 100 * w, (i * 61.7 % 100) / 100 * L.kerb * 0.6, 2.4, 2.4); } q.globalAlpha = 1; }
    if (!(call && call.job.noSun)) {
      q.fillStyle = place.dark ? '#fdf3c6' : '#ffdf6b'; q.beginPath();
      // At night a crescent: out along the edge, and back along a flatter bow.
      if (place.dark) { q.arc(mx, my, r, -1.9, 1.5); q.quadraticCurveTo(mx + r * 0.75, my + r * 0.25, mx + r * Math.cos(-1.9), my + r * Math.sin(-1.9)); } else q.arc(mx, my, r, 0, 7);
      q.fill();
    }
    round.clouds.forEach((c, i) => { const span = w + 320 * L.u, x = ((world.time * (8 + i * 5) * L.u - at * 0.1 + i * span * 0.5) % span + span) % span - 160 * L.u; world.paint(q, c, x, L.top + (0.05 + i * 0.12) * h, L.u * (0.72 - i * 0.2)); });
    tiled(q, round.skyline, at * 0.3, L.kerb + 2);
    q.fillStyle = place.grass; q.fillRect(-40, L.kerb - 5 * L.u, w + 80, 12 * L.u);
    tiled(q, round.street, at, L.kerb);
    road(q, at);
  }
  function tiled(q, sprite, at, foot) {
    if (!sprite) return;
    const { L, w } = world, wide = L.tile, [, vy, , vh] = sprite.vb;
    for (let x = -((at % wide + wide) % wide); x < w + 40; x += wide) if (x + wide > -40) q.drawImage(sprite.canvas, x, foot + vy * L.u, wide + 0.7, vh * L.u);
  }
  function road(q, at) {
    const { w, h, L } = world, { place } = round;
    q.fillStyle = place.path; q.fillRect(-40, L.kerb, w + 80, 15 * L.u);
    q.fillStyle = 'rgba(80, 60, 90, 0.28)'; q.fillRect(-40, L.kerb + 13 * L.u, w + 80, 4 * L.u);
    q.fillStyle = place.road; q.fillRect(-40, L.kerb + 17 * L.u, w + 80, h - L.kerb + 60);
    q.fillStyle = place.dark ? '#c9c2ec' : '#ffffff';
    const y = L.ground + (L.tall ? 15 : 8) * L.u, gap = 86 * L.u;
    for (let x = -((at % gap + gap) % gap) - gap; x < w + gap; x += gap) q.fillRect(x, y, gap * 0.52, 6 * L.u);
  }
  function drawBubble() {
    const { bubble: b, job: show } = call, u = world.L.u, inn = Math.min(1, Math.max(0, t - 0.25) * 3.2), grow = inn < 1 ? inn * (1.7 - 0.7 * inn) : 1 + Math.sin(call.pop * Math.PI * 3) * 0.05 * call.pop, r = b.r * grow;
    if (r < 12 * u) return;
    const wob = Math.sin(world.time * 2) * 3 * u;
    // Its tail points down (or across) to the garage.
    g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(107, 74, 58, 0.75)'; g.lineWidth = 3.5 * u;
    const dots = world.L.tall ? [[r * 0.5, r * 1.0, 13], [r * 0.62, r * 1.12 + 6 * u, 8]] : [[r * 0.96, r * 0.62, 12], [r * 1.13, r * 0.76, 8]];
    for (const [dx, dy, s] of dots) { g.beginPath(); g.arc(b.x + dx, b.y + wob + dy, s * u * Math.min(1, inn), 0, 7); g.fill(); g.stroke(); }
    g.beginPath(); g.arc(b.x, b.y + wob, r, 0, 7); g.fill(); g.stroke();
    g.save();
    g.beginPath(); g.arc(b.x, b.y + wob, r - 8 * u, 0, 7); g.clip();
    if (call.listen) {
      // Only listening: a loudspeaker, and waves that come out of it.
      g.fillStyle = '#7fd0f0'; g.fillRect(b.x - r, b.y - r, r * 2, r * 2.2);
      g.translate(b.x - r * 0.2, b.y + wob); g.lineCap = g.lineJoin = 'round';
      const hot = call.pop > 0 ? 1 : 0.35;
      for (let i = 0; i < 4; i++) { const k = ((world.time * 1.3 + i / 4) % 1); g.globalAlpha = (1 - k) * hot; g.strokeStyle = '#ffffff'; g.lineWidth = r * 0.09; g.beginPath(); g.arc(r * 0.08, 0, r * (0.2 + k * 0.95), -0.8, 0.8); g.stroke(); }
      g.globalAlpha = 1; const s = 1 + call.pop * 0.16 * Math.sin(world.time * 30); g.scale(s, s);
      g.fillStyle = '#ffd45e'; g.strokeStyle = '#6b4a3a'; g.lineWidth = r * 0.035;
      g.beginPath(); g.moveTo(-r * 0.42, -r * 0.16); g.lineTo(-r * 0.2, -r * 0.16); g.lineTo(r * 0.12, -r * 0.42); g.lineTo(r * 0.12, r * 0.42); g.lineTo(-r * 0.2, r * 0.16); g.lineTo(-r * 0.42, r * 0.16); g.closePath(); g.fill(); g.stroke();
    } else {
      const { focus } = show, k = r / focus.r;
      g.translate(b.x, b.y + wob); g.scale(k, k); g.translate(-focus.x, -focus.y);
      backdrop(g, world.L.way);
      show.draw(g, null);
    }
    g.restore();
  }
  function drawGarage(off) {
    const { bays, front } = call, { place } = round, { L } = world;
    if (off < -call.box.x - call.box.w - 60) return;
    g.save(); g.translate(off, 0);
    for (const b of bays) { g.fillStyle = place.dark ? '#2c2750' : '#6a5a86'; g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = 'rgba(255, 240, 200, 0.16)'; g.beginPath(); g.moveTo(b.x + b.w * 0.4, b.y); g.lineTo(b.x + b.w * 0.6, b.y); g.lineTo(b.x + b.w * 0.96, b.y + b.h); g.lineTo(b.x + b.w * 0.04, b.y + b.h); g.fill(); }
    for (const b of bays) if (!b.gone && !b.dash) { g.save(); g.beginPath(); g.rect(b.x, b.y - (b.shut > 0 ? 0 : 60 * L.u), b.w, b.h + (b.shut > 0 ? 0 : 60 * L.u)); g.clip(); b.rig.draw(g); g.restore(); }
    for (const b of bays) drawDoor(g, b.x, b.y, b.w, b.h, Math.max(b.shut, 0.05), ...b.color, 15 * L.u);
    if (front) { const [vx, vy, vw, vh] = front.vb; g.drawImage(front.canvas, vx, vy, vw, vh); }
    // The alarm on the roof goes round and round.
    const { x, y, w, roof } = call.box, cx = x + w / 2, cy = y - roof - 2 * L.u, on = state === 'call' && Math.floor(world.time * 5) % 2;
    if (on) { g.globalAlpha = 0.35; g.fillStyle = '#ff5f6d'; g.beginPath(); g.arc(cx, cy - 6 * L.u, 24 * L.u, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = on ? '#ff8f8a' : '#e9453c'; g.strokeStyle = '#6b4a3a'; g.lineWidth = 2.5 * L.u; g.beginPath(); g.arc(cx, cy, 12 * L.u, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    g.restore();
    for (const b of bays) if (b.dash) b.rig.draw(g);
  }
  function drawHint() {
    if (!hint) return;
    for (let i = 0; i < 2; i++) { const k = (hint.t * 0.9 + i * 0.5) % 1; g.globalAlpha = (1 - k) * 0.9; g.lineWidth = 7 * world.L.u * (1 - k * 0.6); g.strokeStyle = i ? '#ffffff' : '#ffd93c'; g.beginPath(); g.arc(hint.x, hint.y, hint.r * (0.45 + k * 0.8), 0, 7); g.stroke(); }
    g.globalAlpha = 1;
  }

  function draw() {
    const { w, h, dpr, L } = world;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (round && door.shut < 1) {
      if (jolt > 0.4) g.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
      backdrop(g, cam);
      if (state === 'call' || state === 'leap') { drawGarage(0); if (state === 'call') drawBubble(); else rig.draw(g); }
      else if (state === 'drive') {
        drawGarage(-cam);
        const ox = L.way - cam;
        if (ox < w + 60) { g.save(); g.translate(ox, 0); call.job.draw(g, null, ox > 1); g.restore(); }
        speedLines();
        for (const c of traffic) if (!c.flown) c.draw(g);
        sparks.drawSmoke(g);
        if (rig.v.go === 'sail') wave();
        rig.draw(g);
        for (const c of traffic) if (c.flown) c.draw(g);
        if (rig.id === 'firetruck') { g.globalAlpha = 0.1; g.fillStyle = Math.floor(world.time * 6) % 2 ? '#ff4a5a' : '#4a9aff'; g.fillRect(-20, -20, w + 40, h + 40); g.globalAlpha = 1; }
      } else if (state === 'job' && job) { job.draw(g, rig); sparks.drawSmoke(g); if (job.over2) job.over2(g); }
      else if (state === 'parade' && parade) { sparks.drawSmoke(g); parade.crew.slice().forEach(v => v.draw(g)); }
      if (state === 'call') sparks.drawSmoke(g);
      drawHint();
      sparks.drawSparks(g);
    }
    if (door.shut > 0) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (jolt > 0.4) g.translate(0, (Math.random() - 0.5) * jolt);
      drawDoor(g, -20, -20, w + 40, h + 40, door.shut, ...DOORS[door.color], 58 * (L ? L.u : 1));
    }
  }
  function speedLines() {
    if (world.quiet || !drive || drive.t > 0.85) return;
    const { w, L } = world;
    g.strokeStyle = 'rgba(255, 255, 255, 0.6)'; g.lineWidth = 4 * L.u; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const y = L.top + (i * 0.618 % 1) * (L.ground - L.top), long = (60 + i * 17) * L.u, x = w - (world.time * (1500 + i * 130) * L.u + i * 251) % (w + long * 2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + long * (drive.turbo > 0 ? 1.8 : 1), y); g.stroke(); }
  }
  // The boat brings its own wave.
  function wave() {
    const { L, w } = world, y = rig.y - 26 * rig.k;
    g.fillStyle = '#5cbcf0';
    g.beginPath(); g.moveTo(-40, L.h + 40);
    for (let x = -40; x <= w + 60; x += 20) g.lineTo(x, y + Math.sin(x * 0.03 + world.time * 9) * 7 * L.u + Math.abs(x - rig.x) * 0.1);
    g.lineTo(w + 60, L.h + 40); g.fill();
    world.pulse('spray', 0.1, () => fx.splash(rig.x + 120 * rig.k, rig.y - 20, 3, 0.7));
  }

  let last = performance.now(), frame = 0;
  function tick(now) {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt);
    draw();
  }

  // Turned: the same call comes again at the new size. A Safari toolbar only
  // changes the height a little; that waits.
  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !outgrown()) return;
      if (stage.clientWidth === world.w && Math.abs(stage.clientHeight / world.h - 1) < 0.16) return;
      timers.forEach(clearTimeout);
      timers.clear(); sparks.clear(); fingers.clear();
      const left = round && state !== 'parade' ? round.jobs.slice(round.i) : null;
      size(); fx.resize(); pictures.clear(); fleet.clear();
      begin(left && left.length ? [...left, ...Array.from({ length: 3 - left.length }, nextJob)] : undefined);
    }, 150);
  }
  window.addEventListener('resize', onResize);

  setReprompt(() => { if (door.state === 'open') help(); });

  size();
  begin();
  frame = requestAnimationFrame(tick);
  // For the browser tests: what is where.
  root.look = () => ({
    state, level, door: door.state, place: round && round.place.id, job: call && call.id, round: round && round.i, jobs: round && round.jobs, listen: !!(call && call.listen), asked: !!(call && call.asked), slipped: !!(call && call.slipped),
    bays: call && state === 'call' ? call.bays.map(b => ({ id: b.rig.id, right: b.right, open: b.open && !b.shut, busy: !!b.dash, x: b.x + b.w / 2, y: b.y + b.h / 2 })) : [],
    bubble: call && call.bubble, targets: state === 'job' && job && !job.ending ? job.targets() : [], left: job ? job.left : null, ending: !!(job && job.ending),
    rig: rig && { id: rig.id, x: rig.x, y: rig.y, up: rig.up, riders: rig.riders.length }, crew: parade ? parade.crew.map(v => ({ id: v.id, x: v.x, y: v.y - v.up - 60 * v.k })) : [],
  });
  root.play = (jobs, place) => { timers.forEach(clearTimeout); timers.clear(); begin(jobs, place); };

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
