// A festival of animals. Whoever is touched leaps onto the stage and plays, and
// the song grows with everyone who joins. When the band is whole the lights go
// out, four clicks, and the song breaks loose; then one instrument gets its turn
// as big as the screen (turns.js). After three songs everybody sings, and the
// child conducts (choir.js).
//
//   load -> pick -> ready -> song -> turn -> bow -> pick ... -> choir -> close

import { quietMotion } from '../../engine/calm.js';
import { createBand } from '../../engine/audio/band.js';
import { createPictures } from '../../engine/cutouts.js';
import { createFx } from '../../engine/fx.js';
import { cycler, pick, randFloat as rand } from '../../engine/rand.js';
import { createSparks } from '../../engine/sparks.js';
import { rasterize } from '../../engine/storybook.js';
import { BOX, festivalArt } from './art.js';
import { company, LEVELS, missing, SHOWS, toys, TURN } from './cast.js';
import { createChoir } from './choir.js';
import { createCrowd } from './crowd.js';
import { createDancer, drawDancer, jump, strike, updateDancer } from './dancer.js';
import { HOLD, INSTRUMENT_ART, RAINBOW } from './instruments.js';
import { joiners, measure, order, places } from './layout.js';
import { createLights } from './lights.js';
import { arrange, ladder, LEADS, nextTune, TUNE } from './songs.js';
import { createTurn } from './turns.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const nextShow = cycler(SHOWS);
const SONGS = 3, PEOPLE = 12;

// A picture drawn once and for all, in two sizes. A canvas that an SVG was
// painted on is worked out again every time it is used, which is far too slow
// for a whole band.
async function still(art) {
  if (!art) return null;
  const half = document.createElement('canvas'), { width, height } = art.canvas;
  half.width = Math.ceil(width * 0.42); half.height = Math.ceil(height * 0.42);
  const p = half.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(art.canvas, 0, 0, half.width, half.height);
  try { const [canvas, little] = await Promise.all([createImageBitmap(art.canvas), createImageBitmap(half)]); return { vb: art.vb, canvas, little }; } catch (e) { return { ...art, little: half }; }
}

export function openConcert(ctx) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'mz';
  const canvas = document.createElement('canvas');
  canvas.className = 'mz-play';
  root.append(canvas);
  stage.append(root);
  const g = canvas.getContext('2d');

  let alive = true, visit = 0, state = 'load', t = 0, level = 1, jolt = 0, patience = 0, lastComfort = -99;
  let show = null, scene = null, tools = {}, people = [], members = [], queue = [], ask = null, songs = 0, tune = null, song = null, turn = null, choir = null;
  let power = 0.3, want = 0.3, low = 1, dark = 1, wantDark = 0, hits = 0, step = 0, clicks = 0, slips = 0, used = [], wish = {}, touched = 0, aimed = 0;
  const timers = new Set(), pulses = new Map(), fingers = new Map();
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); };

  const world = {
    w: stage.clientWidth, h: stage.clientHeight, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion(),
    font: getComputedStyle(document.body).fontFamily || 'sans-serif', audio, L: null,
    after(ms, fn) { const mine = visit; later(ms, () => { if (mine === visit) fn(); }); },
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    pulse(key, gap, fn) { if (world.time - (pulses.get(key) ?? -99) < gap) return; pulses.set(key, world.time); fn(); },
    raster(def, k) { return rasterize(def, Math.min(k, 1800 / Math.max(def.vb[2], def.vb[3]))); },
    finger: () => [...fingers.values()].pop() || null,
    get beat() { return world.band.playing ? world.band.beat : world.time * 2; },
    get power() { return power; },
    get colors() { return show ? show.lamps : RAINBOW; },
  };
  const band = world.band = createBand();
  const fx = world.fx = createFx(root);
  const sparks = world.sparks = createSparks(world);
  const lights = world.lights = createLights(world);
  const crowd = world.crowd = createCrowd(world);
  let pictures = createPictures(world);
  band.warm(['kick', 'clap', 'shaker', 'xylo', 'snare', 'hat', 'tom', 'crash', 'guitar', 'tuba', 'piano', 'trumpet', 'accordion']);

  function enter(next) { state = next; t = 0; patience = 0; root.dataset.state = next; }

  /* ---- making a sound ---- */

  // One note of an instrument, from about 67 up; `slide` bends it as it sounds.
  function sound(o, midi, { when = 0, vol = 1, len = 0.3, slide = 0 } = {}) {
    const { toy, who } = o, opt = { when, vol, slide };
    if (toy === 'drums') band.play('tom', midi - 17, opt);
    else if (toy === 'maracas') band.play('shaker', null, { ...opt, vol: vol * 1.7, bend: slide ? 0.5 : 1 });
    else if (toy === 'cymbals') band.play('crash', null, { ...opt, len: Math.max(0.5, len), bend: slide ? 0.45 : 1 });
    else if (toy === 'mic') { if (!band.sing(who.voice, midi - 12 + who.voice.up, { when, vol, len: Math.max(0.3, len) })) audio.quack(); }
    else band.play(toy, midi + { guitar: -12, tuba: -26, trumpet: 0, piano: 0, xylo: 14, accordion: -2 }[toy], { ...opt, len: ['tuba', 'trumpet', 'accordion'].includes(toy) ? len : null });
  }
  const where = o => [o.x - (o.flip ? -1 : 1) * o.s * 0.1, o.y - o.hop - o.s * 0.62];
  // A flourish, faster than anybody could play it.
  function lick(o, n = 7) {
    for (let i = 0; i < n; i++) {
      const m = song ? ladder(song, band.step, o.toy === 'drums' ? 7 - i : i) : 67 + i * 2;
      sound(o, m, { when: i * 0.075, vol: 1.15, len: i === n - 1 ? 0.5 : 0.09 });
      world.after(i * 75, () => { strike(o); const [x, y] = where(o); lights.note(x, y, RAINBOW[i % 8], o.s * 0.19, { vx: rand(-1, 1) * world.small * 0.7, vy: -rand(0.2, 0.9) * world.small * 0.7 }); });
    }
  }
  // An animal calls out, in tune with the song.
  function shout(o, vol = 1) {
    const m = song ? ladder(song, band.step, Math.floor(rand(0, 4))) - 12 : 60;
    if (!o.who.voice || !band.sing(o.who.voice, m + o.who.voice.up, { vol, len: 0.35 })) audio.boing();
  }
  band.hear((name, n) => {
    if (n.s === 'kick') lights.thump(name === 'claps' ? 0.45 : 1);
    if (n.quiet) return;
    const toy = name.startsWith('tune:') ? name.slice(5) : name, o = members.find(q => q.toy === toy);
    if (toy === 'crowd') { crowd.jump(pick(crowd.row), 0.5); return; }
    if (!o || o.fly) return;
    strike(o, n.vol ?? 1);
    if (state !== 'turn' && Math.random() < (n.tune ? 0.55 : 0.14)) { const [x, y] = where(o); lights.note(x, y, pick(RAINBOW), o.s * 0.15); }
  });
  const api = { sound, lick, shout, celebrate, speech, get song() { return song; }, get tune() { return tune; }, get members() { return members; }, where };

  /* ---- getting ready ---- */

  function size() {
    world.w = stage.clientWidth; world.h = stage.clientHeight;
    world.small = Math.min(world.w, world.h);
    canvas.width = Math.floor(world.w * world.dpr); canvas.height = Math.floor(world.h * world.dpr);
    const pad = getComputedStyle(root), px = side => parseFloat(pad[`padding${side}`]) || 0;
    world.L = measure(world.w, world.h, { top: px('Top'), bottom: px('Bottom'), left: px('Left'), right: px('Right') });
    drop(Object.values(tools)); tools = {};
  }
  const drop = list => { for (const a of list) if (a && a.canvas && a.canvas.close) { a.canvas.close(); a.little.close(); } };
  const outgrown = () => stage.clientWidth && (stage.clientWidth !== world.w || stage.clientHeight !== world.h);

  async function begin(next = null, played = 0) {
    const mine = ++visit;
    enter('load'); wantDark = 1; want = 0.1;
    turn = choir = ask = null; members = []; queue = []; lights.clear(); sparks.clear(); band.silence();
    show = next || (show ? nextShow() : pick(SHOWS));
    root.dataset.show = show.id;
    const who = company(PEOPLE), k = world.L.giant / 200 * world.dpr * 1.05;
    const [back, pics, painted] = await Promise.all([
      world.raster(festivalArt(show, world.L), world.dpr).then(still),
      Promise.all(who.map(p => { if (p.sound) audio.load(p.voiceKey, p.sound); return pictures.get(p); })),
      Promise.all(tools.box ? [] : [...Object.entries(INSTRUMENT_ART), ['box', BOX]].map(async ([key, def]) => [key, await still(await world.raster(def, k))])),
    ]);
    if (!alive || mine !== visit) { drop([back, ...painted.map(q => q[1])]); return; }
    drop([scene]); scene = back; people = who.map((p, i) => ({ who: p, pic: pics[i] })).filter(p => p.pic);
    for (const [key, art] of painted) tools[key] = art;
    tools.half = world.L.giant * 0.46; world.tools = tools;
    crowd.seat(people);
    songs = played; wantDark = 0;
    nextSong();
  }

  /* ---- who joins? ---- */

  function nextSong() {
    level = difficulty();
    root.dataset.round = Number(root.dataset.round || 0) + 1; root.dataset.level = level;
    tune = wish.tune ? TUNE.get(wish.tune) : nextTune(); wish.tune = null;
    song = arrange(tune, show.style, pick([-2, 0, 2, 3]));
    root.dataset.tune = tune.id;
    members = []; queue = []; ask = null; slips = 0; hits = 0;
    band.silence(); band.rate = 1; band.vinyl = false; band.muffle(false); band.volume(0.85);
    band.begin(song); band.part('claps', 1);
    want = 0.35;
    enter('pick');
    audio.whoosh();
    crowd.cheer(0.8);
    offer();
  }
  const need = () => LEVELS[level].band;
  const busy = () => [...members, ...queue.map(q => q.o)];
  function newcomer(toy) {
    const taken = busy().map(o => o.who.id), free = people.filter(p => !taken.includes(p.who.id) && (toy !== 'mic' || p.who.voice)), p = pick(free.length ? free : people.filter(q => q.who.voice));
    return Object.assign(createDancer(p.who, toy, p.pic), { spin: 0 });
  }
  function offer() {
    const rule = LEVELS[level], spots = joiners(world.L, rule.choices);
    const sit = (toy, i, right) => { const o = newcomer(toy); Object.assign(o, { x: spots[i].x, y: spots[i].y, s: spots[i].s, flip: spots[i].x < world.w * 0.36 && toy !== 'mic' && toy !== 'trumpet', phase: i % 2 }); queue.push({ o, i, place: spots[i], right, up: 0, vup: 0, wait: i * 0.09, hint: false, out: false }); };
    if (!rule.ask) {
      for (let i = 0; i < rule.choices; i++) if (!queue.some(q => q.i === i && !q.out)) sit(toys(1, busy().map(o => o.toy))[0], i, true);
      return;
    }
    const taken = members.map(o => o.toy), toy = wish.toy && !taken.includes(wish.toy) ? wish.toy : missing(taken); wish.toy = null;
    ask = { toy, kind: rule.ask, slot: order(world.L, need())[members.length], t: 0, next: 0.25, jolt: 0, hits: 0 };
    root.dataset.want = toy;
    toys(rule.choices, taken, toy).forEach((q, i) => sit(q, i, q === toy));
  }
  // The missing instrument lets itself be heard.
  function sample() {
    if (!ask) return;
    ask.jolt = 1; ask.next = ask.kind === 'hear' ? 2.6 : 4.5;
    band.volume(0.3, 0.05); world.after(900, () => band.volume(0.85));
    const o = { toy: ask.toy, who: people.find(p => p.who.voice).who }, beat = 4 / song.speed;
    ['drums', 'maracas', 'cymbals'].includes(ask.toy) ? [0, 0.5, 1, 1.5, 1.75].forEach((b, i) => sound(o, 64 - i * 2, { when: b * beat * 0.8, vol: 1.3 })) : tune.notes.slice(0, 4).forEach(n => sound(o, 72 + song.key + n.tone, { when: n.step / song.speed * 0.8, vol: 1.3, len: 0.24 }));
  }
  const slotOf = i => places(world.L, need(), state === 'song' || state === 'turn' || state === 'bow' || state === 'ready')[i];

  function choose(q) {
    if (state !== 'pick' || q.out || q.up < 0.3 || q.o.fly || members.length >= need()) return;
    patience = 0;
    if (!q.right) { wrong(q); return; }
    const { o } = q;
    queue = queue.filter(p => p !== q);
    o.slot = order(world.L, need())[members.length];
    members.push(o);
    recordOutcome(true, `band:${o.toy}`);
    slips = 0;
    fly(o, 'arrive', 1.15);
    audio.whoosh(); lights.ring(o.x, o.y - o.s * 0.5, '#ffffff', o.s * 0.8);
    if (LEVELS[level].ask) { if (ask) ask.found = true; queue.forEach(p => { p.out = true; p.hint = false; }); }
  }
  // Up, as big as the screen, and down onto the stage.
  function fly(o, kind, dur) {
    const { w, h, L } = world, s = L.giant;
    o.fly = { kind, t: 0, dur, x: o.x, y: o.y, s: o.s, top: { x: w / 2, y: Math.min(h * 0.5 + s * 0.52, h - 12), s }, played: false };
    o.spin = kind === 'arrive' ? 0.5 : 0; o.flip = false; o.hop = o.vhop = 0;
  }
  function moveFlight(o, dt) {
    const f = o.fly, k = (f.t += dt) / f.dur, spot = f.home || slotOf(o.slot ?? 0);
    if (f.kind === 'oops') { oops(o, f, k); return; }
    if (k < 0.32) { const e = 1 - (1 - k / 0.32) ** 3; o.x = mix(f.x, f.top.x, e); o.y = mix(f.y, f.top.y, e); o.s = mix(f.s, f.top.s, e); }
    if (k >= 0.24 && !f.played) { f.played = true; lick(o); lights.flash(0.5); lights.ring(f.top.x, f.top.y - f.top.s * 0.5, world.colors[0], world.small * 0.8); }
    if (k >= 0.68) { const e = Math.min(1, (k - 0.68) / 0.32) ** 2; o.x = mix(f.top.x, spot.x, e); o.y = mix(f.top.y, spot.y, e); o.s = mix(f.top.s, spot.s, e); }
    if (k >= 1) { o.fly = null; land(o, f.kind); }
  }
  function land(o, kind) {
    const spot = slotOf(o.slot), { u } = world.L;
    Object.assign(o, { x: spot.x, y: spot.y, s: spot.s }); o.vsq = -5; o.light = 1;
    audio.thud(); band.play('kick', null, { vol: 1.2 }); band.play('crash', null, { vol: 0.9 });
    world.shake(kind === 'arrive' ? 12 : 7); lights.thump(1.2); lights.flash(0.35);
    sparks.smoke(o.x, o.y, 7, { spread: 0.35, size: o.s * 0.16, ttl: 0.8 });
    fx.stars(o.x, o.y - o.s * 0.5, 10, o.s * 0.4); lights.ring(o.x, o.y - 8 * u, pick(world.colors), o.s);
    crowd.cheer(0.9); members.forEach(m => { if (m !== o && !m.fly) jump(m, 0.45, u); });
    if (kind !== 'arrive') return;
    band.part(o.toy, 1); if (o.toy === 'mic') band.voices.set('mic', o.who.voice);
    want = 0.35 + 0.35 * members.length / need();
    if (ask && ask.found) { fx.burst(o.x, o.y - o.s * 0.4, '#ffd84a', o.s * 0.3, 16); ask = null; }
    if (members.length >= need()) { if (members.every(m => !m.fly)) { queue.forEach(p => { p.out = true; }); world.after(650, ready); } } else if (LEVELS[level].ask) { queue = queue.filter(q => !q.out); offer(); } else offer();
  }

  // Not that one: it plays a sad note, falls through the floor, and climbs back
  // out of the crowd.
  function wrong(q) {
    const { o } = q, spot = places(world.L, need())[ask ? ask.slot : 0];
    if (!slips++) recordOutcome(false, `band:${ask ? ask.toy : o.toy}`);
    if (ask) { ask.hits++; ask.jolt = 0.6; }
    o.fly = { kind: 'oops', t: 0, dur: 1.55, x: o.x, y: o.y, s: o.s, spot, home: { ...q.place }, note: 0 };
    audio.whoosh(); q.hint = false;
    if (world.time - lastComfort > 9) { lastComfort = world.time; later(1700, () => speech.encourage()); }
    world.after(1650, () => { if (ask && ask.hits > 1) help(); else sample(); });
  }
  function oops(o, f, k) {
    const { h } = world, x = f.spot.x + f.spot.s * 0.3, y = f.spot.y;
    if (k < 0.24) { const e = ease(k / 0.24); o.x = mix(f.x, x, e); o.y = mix(f.y, y, e) - Math.sin(e * 3.14) * h * 0.1; o.s = mix(f.s, f.spot.s * 0.8, e); } else if (k < 0.52) {
      if (!f.note) { f.note = 1; o.vsq = 3; sound(o, 62, { vol: 1.4, len: 0.45, slide: -14 }); world.after(180, () => sound(o, 57, { vol: 1.3, len: 0.4, slide: -16 })); audio.squeak(); }
      o.rot = Math.sin(f.t * 40) * 0.1; o.x = x + Math.sin(f.t * 50) * 4;
    } else if (k < 0.72) { if (f.note === 1) { f.note = 2; audio.plummet(0.32); sparks.smoke(x, y, 5, { spread: 0.3, size: f.spot.s * 0.13, ttl: 0.6, tint: 'dust' }); } const e = (k - 0.52) / 0.2; o.y = y + (h - y + f.spot.s) * e * e; o.rot = e * 5; } else {
      if (f.note === 2) { f.note = 3; audio.spring(3); crowd.cheer(0.6); o.rot = 0; o.spin = 0.5; }
      const e = Math.min(1, (k - 0.72) / 0.28), up = Math.sin(e * 1.95) / Math.sin(1.95); o.s = f.home.s; o.x = f.home.x; o.y = mix(h + f.home.s, f.home.y, up);
    }
    if (k >= 1) { Object.assign(o, { x: f.home.x, y: f.home.y, s: f.home.s, rot: 0 }); o.fly = null; o.vsq = -4; audio.boing(); }
  }

  /* ---- the song ---- */

  function ready() {
    if (state !== 'pick' || members.length < need() || members.some(o => o.fly)) return;
    enter('ready'); queue = []; ask = null; clicks = 0;
    band.halt(); band.silence(); wantDark = 0.82; want = 0; audio.whoosh();
  }
  function count() {
    const beat = 60 / (song.speed * 15), n = Math.floor((t - 0.35) / beat);
    if (n >= clicks && clicks < 4) { audio.clack(clicks); band.play('kick', null, { vol: 0.8 }); members.forEach(o => jump(o, 0.28, world.L.u)); lights.thump(0.8); clicks++; }
    if (t > 0.35 + beat * 4) go();
  }
  function go() {
    const { w, h, small } = world;
    enter('song'); hits = 0; step = 0; wantDark = 0; dark = 0; want = 1; power = 1;
    band.begin(song); band.volume(1);
    members.forEach(o => band.part(o.toy, 1)); band.part('claps', 0.9);
    // Somebody has to play the tune.
    if (!members.some(o => ['trumpet', 'xylo', 'mic'].includes(o.toy))) {
      const lead = members.find(o => LEADS[o.toy] !== undefined);
      if (!lead) band.voices.set('tune:crowd', pick(crowd.row.filter(o => o.who.voice)).who.voice);
      band.part(lead ? `tune:${lead.toy}` : 'tune:crowd', 1);
    }
    lights.flash(1.2); world.shake(18); lights.thump(1.4); band.play('crash', null, { vol: 1.5 }); audio.boom();
    for (let i = 0; i < 3; i++) world.after(i * 170, () => sparks.firework(w * (0.2 + 0.3 * i), h, w * (0.2 + 0.3 * i), h * rand(0.12, 0.26), pick(['star', 'heart', 'rings', 'ball']), small * 0.3));
    jets(1.2);
    celebrate.burst(w * 0.2, h * 0.3, { count: 26, sound: false }); celebrate.burst(w * 0.8, h * 0.3, { count: 26, sound: false });
    crowd.cheer(1.4); members.forEach(o => jump(o, 0.9, world.L.u));
  }
  let jet = 0;
  function jets(k = 1) { jet = Math.max(jet, 0.55 * k); audio.puff(2); }
  function flames(dt) {
    if (jet <= 0) return;
    jet -= dt;
    const { w, L } = world;
    for (const x of [0.07, 0.93]) sparks.flame(w * x, L.horizon + (L.showFloor - L.horizon) * 0.35, 30 * L.u, 0.9 + jet, Math.PI);
  }
  function playSong() {
    const bar = band.bar, wrapped = band.step < step - 8, fresh = Math.floor(step / 16) !== bar;
    step = band.step;
    if (fresh && bar % 2 === 1) jets();
    if (fresh && bar % 4 === 0) { lights.flash(0.4); members.forEach(o => { o.spin = Math.random() < 0.4 ? 0.5 : 0; }); crowd.cheer(0.9); }
    if (wrapped || (fresh && hits >= 14 && bar >= 6)) startTurn();
  }
  // Somebody of the band gets a moment alone.
  function solo(o) {
    if (o.fly) return;
    if (members.some(m => m.fly)) { jump(o, 1.1, world.L.u); lick(o, 5); o.light = 1; return; }
    fly(o, 'solo', 1.15); audio.whoosh();
  }
  function startTurn() {
    const kinds = [...new Set(members.map(o => TURN[o.toy]))], kind = wish.turn || kinds.sort((a, b) => used.lastIndexOf(a) - used.lastIndexOf(b))[0];
    wish.turn = null; used.push(kind);
    const star = members.find(o => TURN[o.toy] === kind) || members[0];
    members.forEach(o => { o.fly = null; o.rot = 0; o.hop = o.vhop = 0; });
    want = 0.8; enter('turn'); lights.clear();
    root.dataset.turn = kind;
    turn = createTurn(kind, world, { ...api, song, tune, members, star });
    lights.flash(0.9); audio.whoosh(); audio.tada();
  }
  function endTurn() {
    if (turn && turn.stop) turn.stop();
    turn = null;
    members.forEach((o, i) => { const p = slotOf(o.slot ?? i); Object.assign(o, { x: p.x, y: p.y - world.h * 0.3, s: p.s, rot: 0, spin: 0, hop: 0, vhop: 0, big: 1, alpha: 1, empty: false, flip: false, sq: 0, vsq: -3, move: pick(['sway', 'bounce', 'wave']), phase: 0 }); });
    band.halt(); band.rate = 1; band.vinyl = false; band.muffle(false); band.volume(1);
    enter('bow'); root.dataset.songs = Number(root.dataset.songs || 0) + 1;
    songs++;
    // The last chord, and flowers.
    const c = song.chordAt(0);
    c.forEach((n, i) => { band.play('trumpet', 67 + ((n - 7) % 12 + 12) % 12, { len: 1.1, vol: 0.8 }); band.play('guitar', 45 + n, { vol: 0.9 }); band.play('xylo', 84 + n, { when: 0.1 + i * 0.1 }); });
    band.play('tuba', 36 + song.key + (song.key < 0 ? 12 : 0), { len: 1 }); band.play('crash', null, { vol: 1.4 }); band.play('kick'); audio.clapClap();
    want = 0.7; lights.flash(0.7); world.shake(9); crowd.cheer(1.2);
    celebrate.small(world.w / 2, world.h * 0.3, { count: 34 });
  }
  function bow() {
    members.forEach(o => { const p = slotOf(o.slot); o.y = Math.min(p.y, o.y + world.h * 1.6 * 0.016); if (t > 0.7 && t < 1.7) o.rot = -Math.sin((t - 0.7) * Math.PI) * 0.34; else o.rot = 0; });
    if (t > 0.3 && t < 2) world.pulse('flowers', 0.13, () => { fx.flower(rand(0.1, 0.9) * world.w, world.L.showFloor - rand(0, 0.24) * world.h); lights.note(rand(0, 1) * world.w, world.h * 0.9, pick(RAINBOW)); audio.clapClap(); });
    if (t > 2.4) { if (songs >= SONGS) startChoir(); else nextSong(); }
  }
  function startChoir() {
    songs = 0; enter('choir'); want = 0.9; root.dataset.want = '';
    choir = createChoir(world, { ...api, people, tune: TUNE.get(wish.choir) || tune });
    wish.choir = null;
  }
  function close() {
    choir = null; members = [];
    enter('close'); wantDark = 1; band.halt(); audio.whoosh();
    root.dataset.shows = Number(root.dataset.shows || 0) + 1;
    later(900, () => { if (state === 'close') { pictures.clear(); begin(); } });
  }

  function help() {
    if (state === 'pick') {
      const good = queue.filter(q => q.right && !q.out && !q.o.fly);
      good.forEach(q => { q.hint = true; jump(q.o, 0.5, world.L.u); });
      if (good.length) audio.pluck(4);
      sample();
    } else if (state === 'turn' && turn) turn.help(); else if (state === 'choir' && choir) choir.help();
  }

  /* ---- fingers ---- */

  const spot = ev => { const b = canvas.getBoundingClientRect(); return [(ev.clientX - b.left) * world.w / b.width, (ev.clientY - b.top) * world.h / b.height]; };
  // Any other place is an instrument too: always a note that fits.
  function touch(x, y, soft = false) {
    const { u } = world.L, i = touched++, color = RAINBOW[i % 8], m = song ? ladder(song, band.step, i) : 72, when = band.wait(), lead = ['xylo', 'piano', 'trumpet'][Math.floor(i / 9) % 3];
    band.play(lead, m + (lead === 'xylo' ? 12 : 0), { when, vol: soft ? 0.7 : 1, len: lead === 'trumpet' ? 0.2 : null });
    lights.note(x, y, color, 46 * u); fx.burst(x, y, color, (soft ? 16 : 30) * u, soft ? 5 : 10); lights.ring(x, y, color, (soft ? 50 : 110) * u);
    if (soft) return;
    hits++;
    members.forEach(o => { if (!o.fly) jump(o, state === 'song' ? 0.6 : 0.3, u); }); crowd.cheer(0.4);
    if (state === 'song' && hits % 3 === 0) sparks.firework(x, world.h, x, Math.min(y, world.h * 0.4), pick(['star', 'heart', 'rings', 'circle', 'ball']), world.small * 0.26);
    if (state === 'song' && hits % 5 === 0) jets(0.8);
  }
  const under = (o, x, y) => Math.abs(x - o.x) < o.s * 0.42 && y < o.y + 10 && y > o.y - o.hop - o.s * 1.02;
  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    const f = { x, y, x0: x, y0: y, far: 0 };
    fingers.set(ev.pointerId, f);
    patience = 0; aimed = 1;
    if (state === 'load' || state === 'close') return;
    if (state === 'turn' && turn) { f.owner = turn; turn.down(f); return; }
    if (state === 'choir' && choir) { f.owner = choir; choir.down(f); return; }
    if (state === 'pick') {
      const L = world.L, near = queue.filter(q => !q.out && Math.abs(x - q.place.x) < q.place.wide / 2 && y > q.place.y - q.place.s * 1.08 && y < L.h).sort((a, b) => Math.abs(x - a.place.x) - Math.abs(x - b.place.x))[0];
      if (near && (y < L.crowd + 14 * L.u || !crowd.find(x, y))) { choose(near); return; }
      if (ask) { const p = slotOf(ask.slot); if (Math.abs(x - p.x) < p.s * 0.45 && Math.abs(y - p.y + p.s * 0.4) < p.s * 0.5) { audio.pop(); sample(); return; } }
    }
    const i = lights.speaker(x, y);
    if (i >= 0) { lights.boom(i); band.play('tom', 33, { vol: 1.4 }); audio.boom(); world.shake(12); crowd.blow(i ? -1 : 1); members.forEach(o => { if (!o.fly) jump(o, 0.8, world.L.u); }); hits++; return; }
    const o = members.filter(m => !m.fly && under(m, x, y)).sort((a, b) => b.y - a.y)[0];
    if (o && state === 'song') { solo(o); hits += 2; return; }
    if (o) { jump(o, 1, world.L.u); lick(o, 5); o.light = 1; return; }
    const c = crowd.find(x, y);
    if (c) { crowd.jump(c, 1.35); shout(c); lights.note(c.x, world.L.crowd - 40 * world.L.u, c.color); hits++; return; }
    touch(x, y);
  }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    const [x, y] = spot(ev);
    f.dx = x - f.x; f.dy = y - f.y; f.far += Math.hypot(f.dx, f.dy); f.x = x; f.y = y; aimed = 1;
    if (f.owner) { if (f.owner === turn || f.owner === choir) f.owner.move(f); return; }
    if (state === 'load' || state === 'close') return;
    if (f.far > 34 * world.L.u) world.pulse('slide', 0.09, () => { f.far = 0; patience = 0; touch(x, y, true); });
  }
  function up(ev) {
    const f = fingers.get(ev.pointerId);
    fingers.delete(ev.pointerId);
    if (f && f.owner && (f.owner === turn || f.owner === choir)) f.owner.up(f);
  }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  for (const e of ['pointerup', 'pointercancel']) canvas.addEventListener(e, up);

  /* ---- every frame ---- */

  function update(dt) {
    world.time += dt; t += dt; patience += dt;
    band.tick();
    power += (want - power) * (1 - Math.exp(-3 * dt)); dark += clamp(wantDark - dark, -dt * 2.6, dt * 2.6); low += ((state === 'pick' ? 1 : 0) - low) * (1 - Math.exp(-6 * dt)); aimed = fingers.size ? 1 : Math.max(0, aimed - dt * 0.7);
    const { u } = world.L;
    for (const o of members) {
      updateDancer(o, dt, u);
      if (o.fly) moveFlight(o, dt); else if (state !== 'turn' && state !== 'bow' && o.slot !== undefined) { const p = slotOf(o.slot), e = 1 - Math.exp(-7 * dt); o.x += (p.x - o.x) * e; o.y += (p.y - o.y) * e; o.s += (p.s - o.s) * e; }
    }
    for (const q of queue) {
      q.wait -= dt; updateDancer(q.o, dt, u);
      if (q.o.fly) { moveFlight(q.o, dt); continue; }
      if (q.wait > 0) continue;
      q.vup += (130 * ((q.out ? 0 : 1) - q.up) - 15 * q.vup) * dt; q.up += q.vup * dt;
      if (Math.floor(world.beat) % 4 === q.i && state === 'pick') world.pulse(`q${q.i}`, 1.2, () => { q.o.pulse = 1; q.o.paw ^= 1; });
    }
    queue = queue.filter(q => !(q.out && q.up < 0.04 && !q.o.fly));
    if (ask) { ask.t += dt; ask.jolt = Math.max(0, ask.jolt - dt * 1.5); if (!ask.found && state === 'pick' && (ask.next -= dt) <= 0) sample(); }
    if (state === 'pick' && patience > 6) { patience = 1; help(); }
    if (state === 'ready') count();
    if (state === 'song') playSong();
    if (state === 'bow') bow();
    if (state === 'turn' && turn) { turn.update(dt); root.dataset.act = turn.look().state; if (turn.done) endTurn(); }
    if (state === 'choir' && choir) { choir.update(dt); if (choir.done) close(); }
    flames(dt); crowd.update(dt); lights.update(dt); sparks.update(dt);
    jolt *= Math.exp(-7 * dt);
  }

  // The places on the stage that nobody has taken yet.
  function drawPlaces() {
    const { u } = world.L, n = need(), all = places(world.L, n), row = order(world.L, n);
    for (let i = members.length; i < n; i++) {
      const p = all[row[i]], next = i === members.length, k = next ? 0.5 + 0.5 * Math.sin(world.time * 5) : 0;
      if (ask && next) continue;
      g.save(); g.globalAlpha = next ? 0.9 : 0.4; g.strokeStyle = next ? '#fff3b8' : '#ffffff'; g.lineWidth = (next ? 5 : 3) * u; g.setLineDash([11 * u, 10 * u]); g.lineDashOffset = -world.time * 26 * u;
      g.beginPath(); g.ellipse(p.x, p.y - p.s * 0.02, p.s * (0.42 + 0.03 * k), p.s * (0.1 + 0.008 * k), 0, 0, 7); g.stroke();
      if (next) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.2 + 0.14 * k; g.fillStyle = '#ffe9a0'; g.fill(); const y = p.y - p.s * (0.42 + 0.06 * k); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.95; g.setLineDash([]); g.lineWidth = 9 * u; g.lineCap = g.lineJoin = 'round'; for (const [c, q] of [['#3a3357', 16], ['#fff3b8', 9]]) { g.strokeStyle = c; g.lineWidth = q * u; g.beginPath(); g.moveTo(p.x, y); g.lineTo(p.x, y + p.s * 0.24); g.moveTo(p.x - p.s * 0.09, y + p.s * 0.15); g.lineTo(p.x, y + p.s * 0.24); g.lineTo(p.x + p.s * 0.09, y + p.s * 0.15); g.stroke(); } }
      g.restore();
    }
  }
  // The place that is waiting: a light, and in it the instrument or its box.
  function drawAsk() {
    const p = slotOf(ask.slot), { u } = world.L, s = p.s, k = Math.min(1, ask.t * 4), wob = Math.sin(world.time * 34) * ask.jolt * 0.14, up = Math.abs(Math.sin(Math.PI * world.beat)) * 6 * u + ask.jolt * 12 * u;
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * k;
    const cone = g.createLinearGradient(0, p.y - s * 1.5, 0, p.y); cone.addColorStop(0, 'rgba(255,240,170,0)'); cone.addColorStop(1, 'rgba(255,240,170,.75)');
    g.fillStyle = cone; g.beginPath(); g.moveTo(p.x - s * 0.1, p.y - s * 1.5); g.lineTo(p.x + s * 0.1, p.y - s * 1.5); g.lineTo(p.x + s * 0.46, p.y); g.ellipse(p.x, p.y, s * 0.46, s * 0.09, 0, 0, Math.PI); g.fill(); g.restore();
    g.strokeStyle = '#fff3b8'; g.lineWidth = 4 * u; g.setLineDash([10 * u, 9 * u]); g.lineDashOffset = -world.time * 26 * u; g.beginPath(); g.ellipse(p.x, p.y, s * 0.46, s * 0.09, 0, 0, 7); g.stroke(); g.setLineDash([]);
    const art = tools[ask.kind === 'see' ? HOLD[ask.toy].icon : 'box'];
    if (!art || ask.found && ask.kind === 'see') return;
    const [, , vw, vh] = art.vb, z = s * 0.66 / Math.max(vw, vh) * k;
    g.save(); g.translate(p.x, p.y - 8 * u - up); g.rotate(wob); g.scale(z * (1 + ask.jolt * 0.08), z * (1 - ask.jolt * 0.06)); g.drawImage(art.little, -vw / 2, -vh, vw, vh); g.restore();
  }
  function draw() {
    const { w, h, L, dpr, beat, colors } = world, { u } = L;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!scene) { g.fillStyle = '#1c1450'; g.fillRect(0, 0, w, h); return; }
    g.save();
    if (jolt > 0.4) g.translate(Math.sin(world.time * 71) * jolt * 0.5, Math.cos(world.time * 57) * jolt * 0.5);
    // The whole picture jumps a little with the drum.
    if (!world.quiet && state !== 'pick') { const z = 1 + lights.kick * 0.012 * power; g.translate(w / 2, h * 0.6); g.scale(z, z); g.translate(-w / 2, -h * 0.6); }
    g.drawImage(scene.canvas, 0, 0, w, h);
    lights.floor(g, colors, beat, power * (state === 'ready' ? 0 : 1));
    lights.speakers(g, colors);
    const f = world.finger(), aim = f && aimed && !(turn && turn.calm) ? [f.x, f.y] : null;
    lights.beams(g, colors, beat, state === 'ready' ? 0.3 * clicks : power * (turn ? 0.75 : 1), aim);
    sparks.drawFire(g);
    if (state === 'pick') drawPlaces();
    if (ask) drawAsk();
    if (turn) turn.draw(g); else if (choir) choir.draw(g); else {
      const list = members.filter(o => !o.fly).sort((a, b) => a.y - b.y);
      for (const o of list) {
        if (slotOf(o.slot)?.behind && L.tall) { g.fillStyle = show.frame[1]; g.strokeStyle = show.frame[0]; g.lineWidth = 4 * u; g.beginPath(); g.ellipse(o.x, o.y, o.s * 0.5, o.s * 0.1, 0, 0, 7); g.fill(); g.stroke(); }
        g.fillStyle = 'rgba(20, 8, 50, 0.32)'; g.beginPath(); g.ellipse(o.x, o.y + 2 * u, o.s * 0.4, o.s * 0.055, 0, 0, 7); g.fill();
        if (o.light > 0.02) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = o.light * 0.6; g.fillStyle = '#ffe9a0'; g.beginPath(); g.ellipse(o.x, o.y, o.s * 0.52, o.s * 0.12, 0, 0, 7); g.fill(); g.restore(); }
        drawDancer(g, o, tools, { beat, power: state === 'ready' ? 0 : state === 'bow' ? 0.25 : 0.4 + 0.6 * power });
      }
    }
    if (dark > 0.01) { g.fillStyle = `rgba(12, 6, 34, ${0.8 * dark})`; g.fillRect(-60, -60, w + 120, h + 120); }
    for (const q of queue) {
      const { o } = q, k = q.up;
      if (!o.fly) o.y = q.place.y + (1 - k) * o.s * 1.2;
      if (o.fly && o.fly.kind === 'oops') continue;
      if (k > 0.02) {
        g.save(); g.globalAlpha = clamp(k, 0, 1) * (q.hint ? 0.95 : 0.55); g.fillStyle = q.hint ? '#fff3a0' : colors[q.i % colors.length]; g.beginPath(); g.ellipse(q.place.x, q.place.y - o.s * 0.02, o.s * (0.48 + (q.hint ? 0.05 * Math.sin(world.time * 9) : 0)), o.s * 0.12, 0, 0, 7); g.fill(); g.restore();
        drawDancer(g, o, tools, { beat: beat + q.i * 0.5, power: q.hint ? 0.9 : 0.55, slices: 12 });
      }
    }
    const near = !(turn && turn.alone);
    if (near) crowd.draw(g, beat, state === 'ready' ? 0.1 : power, low);
    for (const o of [...members, ...queue.map(q => q.o)]) if (o.fly) drawDancer(g, o, tools, { beat: beat * 2, power: 0.9, slices: 20 });
    if (turn && turn.over) turn.over(g);
    if (choir && choir.over) choir.over(g);
    sparks.drawSmoke(g); sparks.drawSparks(g); lights.over(g);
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

  // Turned to the other side: the same festival on a stage of the new shape.
  let resizing = 0;
  function resized() {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (!alive || !outgrown()) return;
      if (turn && turn.stop) turn.stop();
      band.halt(); size(); fx.resize(); pictures = createPictures(world);
      begin(show, songs);
    }, 180);
  }
  // A bar of the browser that slides away is no reason to start again.
  const watch = new ResizeObserver(() => { if (stage.clientWidth === world.w && Math.abs(stage.clientHeight - world.h) < world.h * 0.16 && state !== 'load') { later(4000, () => { if (outgrown()) resized(); }); return; } if (outgrown()) resized(); });

  size();
  watch.observe(stage);
  begin();
  frame = requestAnimationFrame(tick);
  setReprompt(() => help());

  // For the browser tests: what is on the screen, and a way to choose it.
  root.look = () => ({
    state, level, show: show && show.id, tune: tune && tune.id, songs, hits, need: LEVELS[level].band, beat: band.beat, playing: band.playing, parts: band.parts(),
    band: members.map(o => ({ toy: o.toy, who: o.who.id, x: o.x, y: o.y - o.s * 0.4, s: o.s, busy: !!o.fly })),
    queue: queue.map(q => ({ toy: q.o.toy, who: q.o.who.id, x: q.place.x, y: q.place.y - q.place.s * 0.55, right: q.right, ready: q.up > 0.85 && !q.out && !q.o.fly })),
    ask: ask ? { toy: ask.toy, kind: ask.kind } : null, turn: turn ? { kind: root.dataset.turn, ...turn.look() } : null, choir: choir ? choir.look() : null,
  });
  root.play = ({ show: id, tune: next, turn: kind, toy, songs: played = 0, choir: last } = {}) => { wish = { tune: next, turn: kind, toy, choir: last }; begin(SHOWS.find(s => s.id === id) || show, played); };
  // Straight to a turn or the choir, with a band of these instruments.
  root.skip = (kind, list = ['drums', 'guitar', 'piano']) => {
    level = list.length > 4 ? 3 : list.length > 3 ? 2 : 1; queue = []; ask = null; members = [];
    list.forEach((toy, i) => { const o = newcomer(toy); o.slot = order(world.L, list.length)[i]; members.push(o); if (toy === 'mic') band.voices.set('mic', o.who.voice); });
    if (kind === 'choir') { startChoir(); return; }
    go(); if (kind !== 'song') { wish.turn = kind; startTurn(); }
  };

  return () => {
    alive = false; visit++;
    if (turn && turn.stop) turn.stop();
    band.stop();
    cancelAnimationFrame(frame); clearTimeout(resizing); watch.disconnect();
    timers.forEach(clearTimeout); timers.clear();
    drop([scene, ...Object.values(tools)]);
    fx.stop(); pictures.clear(); root.remove();
  };
}
