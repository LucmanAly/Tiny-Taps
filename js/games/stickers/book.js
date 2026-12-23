// A pop-up book. A page turns, everything on it stands up, and a packet of stickers
// falls down to be torn open. Whatever is stuck on the page comes alive. The more
// happens, the further the corner of the page curls up, until it lets something loose
// that is as big as the screen (acts.js). After three pages all stickers pour down at
// once (pit.js).
//
//   turn -> pack -> stick -> act -> home -> (pit) -> turn ...

import { createBand } from '../../engine/audio/band.js';
import { arrange, ladder, nextTune } from '../../engine/audio/songs.js';
import { isWindingDown, quietMotion } from '../../engine/calm.js';
import { drawFace } from '../../engine/face.js';
import { createFx } from '../../engine/fx.js';
import { cycler, pick, randFloat as rand } from '../../engine/rand.js';
import { createSparks } from '../../engine/sparks.js';
import { rasterize, still } from '../../engine/storybook.js';
import { earned, owned } from '../../engine/stickers.js';
import { ACTS, createAct } from './acts.js';
import { backdrop, COVER, WORLD_ART } from './art.js';
import { deal, flies } from './cast.js';
import { createCuts } from './cuts.js';
import { measure } from './layout.js';
import { createLife } from './life.js';
import { createPacket } from './packet.js';
import { createPit } from './pit.js';
import { lastPage, markSeen, MOST, PAGES, readScenes, rememberPage, seenStickers, writeScenes } from './scenes.js';
import { closeThings, createThings, loadThings } from './things.js';
import { createTray } from './tray.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = k => k * k * (3 - 2 * k);
const LAYERS = ['drums', 'tune:piano', 'claps', 'guitar', 'accordion', 'cymbals'];
const TINTS = { farm: '#a9de86', jungle: '#66b356', ocean: '#5cc3e8', space: '#7a5cd0' };
const FULL = 4.5, PAGES_A_PARTY = 3;

export function openBook(ctx, { onPage = () => {} } = {}) {
  const { stage, audio, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div'), el = (tag, cls) => { const n = document.createElement(tag); n.className = cls; if (tag === 'button') n.type = 'button'; return n; };
  root.className = 'sb';
  const back = el('canvas', 'sb-back'), front = el('canvas', 'sb-front'), corner = el('button', 'sb-corner');
  corner.setAttribute('aria-label', 'Turn the page');
  root.append(back, front, corner); stage.append(root);
  const bg = back.getContext('2d'), g = front.getContext('2d'), mess = document.createElement('canvas'), mg = mess.getContext('2d');

  let alive = true, visit = 0, state = 'load', t = 0, level = 1, patience = 0, jolt = 0, flash = 0, paused = false, messy = 0;
  let page = null, scene = null, old = null, turn = 1, sway = { a: 0, v: 0 }, fun = 0, ripe = 0, pages = 0, asked = {};
  let packet = null, act = null, pit = null, wish = null, tune = nextTune(), sung = 0, song = null, heat = 0, blooms = [], drops = [], hits = [], drips = [], wave = 0, cover = null;
  const scenes = readScenes(), timers = new Set(), fingers = new Map(), pulses = new Map(), nextAct = cycler(ACTS);
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); };

  const world = {
    w: 1, h: 1, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion() || isWindingDown(), audio, L: null,
    after(ms, fn) { const mine = visit; later(ms, () => { if (mine === visit) fn(); }); },
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    flash() { if (!world.quiet) flash = 0.6; },
    pulse(key, gap, fn) { if (world.time - (pulses.get(key) ?? -99) < gap) return; pulses.set(key, world.time); fn(); },
    finger: () => [...fingers.values()].pop() || null,
    idle: () => state === 'stick' && patience > 0.9 && !fingers.size,
    visit: b => !!scene && !!scene.things && scene.things.visit(b),
    face: (c, x, y, r, mood) => drawFace(c, x, y, r, { mood }),
    // Something hits the glass: a ring and short lines all around.
    smack(x, y, r) { hits.push({ x, y, r, t: 0, a: rand(0, 6) }); },
    wave() { if (!world.quiet) wave = 0.001; },
    drip(x, y) { if (drips.length < 26) drips.push({ x, y, y0: y, v: rand(40, 130) * world.L.u, r: rand(4, 9) * world.L.u, t: 0 }); },
    // Pieces of paper, water or mud flying about.
    spray(x, y, col, n = 12, power = 1, up = 0) {
      const { u } = world.L;
      for (let i = 0; i < (world.quiet ? n * 0.4 : n) && drops.length < 240; i++) { const a = rand(0, 6.283), v = rand(90, 420) * u * power; drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (160 + up) * u, r: rand(3, 9) * u, col: Array.isArray(col) ? pick(col) : col, t: 0 }); }
    },
    // A splat on the glass; a finger wipes it off again.
    splat(x, y, col, r) {
      if (world.quiet) return;
      mg.save(); mg.setTransform(world.dpr, 0, 0, world.dpr, 0, 0); mg.fillStyle = col; mg.beginPath();
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rand(-0.2, 0.2), q = r * rand(0.9, 1.75); mg.moveTo(x, y); mg.arc(x + Math.cos(a) * q * 0.7, y + Math.sin(a) * q * 0.7, r * rand(0.18, 0.42), 0, 6.3); }
      mg.fill(); mg.beginPath(); mg.arc(x, y, r, 0, 6.3); mg.fill(); mg.fillStyle = 'rgba(255,255,255,.35)'; mg.beginPath(); mg.ellipse(x - r * 0.3, y - r * 0.36, r * 0.26, r * 0.15, -0.6, 0, 6.3); mg.fill(); mg.restore(); messy = 5;
    },
    sing,
  };
  const band = world.band = createBand();
  band.warm(['xylo', 'kick', 'snare', 'hat', 'clap', 'shaker', 'tom', 'crash', 'tuba', 'guitar', 'piano', 'accordion']);
  size();
  const fx = world.fx = createFx(root), sparks = world.sparks = createSparks(world), cuts = createCuts(world), life = createLife(world, cuts);
  const tray = createTray(root, world, cuts, { pick: tapped, pull: pulled });
  root.insertBefore(tray.box, front);

  function enter(next) { state = next; t = 0; patience = 0; root.dataset.state = next; corner.disabled = next !== 'stick' || fun < FULL; }

  /* ---- sounds ---- */

  // A surprise has a band. It starts with the bass and grows with every touch.
  function music() {
    if (world.quiet) return;
    song = arrange(nextTune(), pick(['calypso', 'hoedown', 'rock', 'parade'])); heat = 0;
    band.rate = 1; band.volume(0.7, 0.02); band.begin(song); band.part('maracas', 1); band.part('tuba', 1);
  }
  function hush() { if (!song) return; song = null; band.halt(); band.silence(); band.volume(1, 0.05); }
  function sing(n = 1, vol = 1) {
    if (song) {
      const layer = heat % 2 ? null : LAYERS[heat / 2]; if (layer) band.part(layer, 1);
      for (let i = 0; i < n; i++) band.play('xylo', 12 + ladder(song, band.step, heat + i), { vol, when: band.wait(1) + i * 0.09 });
      heat++; return;
    }
    for (let i = 0; i < n; i++) band.play('xylo', 72 + tune.notes[sung++ % tune.notes.length].tone, { vol, when: i * 0.09 });
  }

  /* ---- a page ---- */

  function size() {
    world.w = stage.clientWidth; world.h = stage.clientHeight; world.small = Math.min(world.w, world.h);
    for (const c of [back, front, mess]) { c.width = Math.floor(world.w * world.dpr); c.height = Math.floor(world.h * world.dpr); }
    const pad = getComputedStyle(root), px = side => parseFloat(pad[`padding${side}`]) || 0;
    const L = world.L = measure(world.w, world.h, { top: px('Top'), bottom: px('Bottom'), left: px('Left'), right: px('Right') });
    root.style.setProperty('--tray', `${L.tray}px`); root.style.setProperty('--u', L.u); root.style.setProperty('--pad', `${L.pad.bottom * 0.7}px`);
    root.dataset.shape = L.tall ? 'tall' : 'wide';
  }
  const outgrown = () => stage.clientWidth && (stage.clientWidth !== world.w || stage.clientHeight !== world.h);

  async function loadPage(id) {
    const { L, dpr } = world, mine = visit;
    const [plate, art, ...pieces] = await Promise.all([rasterize(backdrop(id, L), dpr), loadThings(id, world), ...WORLD_ART[id].pieces(L).map(async p => ({ ...p, pic: await still(await rasterize(p.art, L.k * dpr)), rise: 0, v: 0, wait: 0 }))]);
    if (!alive || mine !== visit || !plate) { closeThings(art); pieces.forEach(p => p.pic && closeThings({ p: p.pic })); return null; }
    const paper = await createImageBitmap(plate.canvas).catch(() => plate.canvas);
    pieces.forEach((p, i) => { p.x = world.w * p.at[0]; p.y = L.floor * p.at[1]; p.wait = 0.05 + i * 0.09; });
    return { id, paper, art, pieces: pieces.filter(p => p.pic), things: null, open: false };
  }
  function toss(s) { if (!s) return; if (s.things) s.things.stop(); closeThings(s.art); closeThings(Object.fromEntries(s.pieces.map((p, i) => [i, p.pic]))); if (s.paper.close) s.paper.close(); }

  // Turns to a page. Its things and stickers stand up as soon as it lies flat.
  async function open(id, { flip = true } = {}) {
    const mine = ++visit, have = owned();
    stopAct(); pit = null; packet = null; wish = null; enter('load'); tray.away(true); fingers.clear();
    page = id; rememberPage(id); onPage(id); level = clamp(asked.level || difficulty(), 1, 3);
    scenes[id].forEach(p => cuts.load(p.id));
    const made = await loadPage(id);
    if (!alive || mine !== visit || !made) return;
    if (scene && flip && !world.quiet) { old = document.createElement('canvas'); old.width = back.width; old.height = back.height; old.getContext('2d').drawImage(back, 0, 0); turn = 0; audio.whoosh(); audio.rustle(); } else { old = null; turn = 1; }
    life.clear(); toss(scene); scene = made; blooms = []; drips = []; fun = 0; ripe = 0; wipeMess();
    scene.things = createThings(id, world, life, cuts, scene.art);
    Object.assign(root.dataset, { page: id, level, round: Number(root.dataset.round || 0) + 1 });
    enter('turn');
    world.after(turn < 1 ? 430 : 80, () => { scene.open = true; scene.pieces.forEach((p, i) => world.after(p.wait * 1000, () => { audio.spring(i); band.play('xylo', 60 + [0, 4, 7, 12, 16, 19, 24][i % 7], { vol: 0.6 }); })); scene.things.list.forEach((o, i) => world.after(160 + i * 120, () => audio.pop())); });
    // Whoever was stuck here before jumps back in.
    scenes[id].forEach((p, i) => world.after((turn < 1 ? 720 : 320) + Math.min(i, 14) * 70, () => {
      const { L } = world, b = life.add(p.id, { p, x: L.x(p.x), y: -L.s }); b.k = 1.4;
      life.play(b, [life.arc(() => b.hx, () => b.hy, { time: 0.4, up: 0, ease: k => k * k, land: life.thump })], true); if (i % 3 === 0) world.sing(1, 0.7);
    }));
    world.after(turn < 1 ? 1050 : 700, () => offer(have));
  }
  function offer(have) {
    const seen = seenStickers(earned()), fresh = have.filter(id => !seen.has(id));
    if (world.quiet) { markSeen(fresh); tray.set(deal(page, new Set(have), 5), have); tray.away(false); enter('stick'); return; }
    const inside = [...new Set([...fresh.slice(-3), ...deal(page, new Set(have), 5)])].slice(0, 5), news = inside.filter(id => !seen.has(id));
    tray.set(inside, have.filter(id => seen.has(id) || inside.includes(id)), { hide: inside }); tray.away(false);
    markSeen(news); enter('pack');
    packet = createPacket(world, { life, cuts, deal: inside, fresh: news, land: id => tray.where(id) });
  }
  const following = () => PAGES[(PAGES.indexOf(page) + 1) % PAGES.length];

  /* ---- sticking ---- */

  const keep = () => writeScenes(scenes);
  function more(n) { if (state !== 'stick') return; fun = Math.min(FULL, fun + n); if (fun >= FULL && !ripe) { ripe = world.time; corner.disabled = false; audio.chime(); audio.shimmer(700); } }
  // A free place on the page: far from the others, high up for those who fly.
  function free(id) {
    const { L } = world, up = flies(id), taken = [...life.list.filter(b => !b.guest).map(b => [b.hx, b.hy, 0]), ...scene.things.list.map(o => [o.x, o.ty ?? o.y, o.r * 0.5]), ...(wish ? wish.list.map(o => [o.x, o.y, 0]) : [])];
    let best = null;
    for (let i = 0; i < 26; i++) {
      const x = world.w * rand(0.13, 0.87), y = L.top + (L.floor - L.top) * (up ? rand(0.12, 0.5) : rand(0.4, 0.88)), d = Math.min(9999, ...taken.map(([a, b, r]) => Math.hypot(a - x, b - y) - r));
      if (!best || d > best.d) best = { x, y, d };
    }
    return best;
  }
  function store(b) { const { L } = world; b.p.x = L.shareX(b.hx); b.p.y = L.shareY(b.hy); keep(); }
  function enroll(b) {
    const list = scenes[page]; list.push(b.p);
    while (list.length > MOST) { const gone = life.list.find(q => q.p === list[0]); list.shift(); if (gone) life.remove(gone); }
    store(b);
  }
  // A tap on the sheet: up to the glass as big as the screen, and down onto the page.
  function tapped(id, from) {
    if (state === 'pack' && packet) { packet.help(); return; }
    if (state !== 'stick') { audio.boing(); return; }
    patience = 0;
    const hit = wish && !wish.gone && wish.list.find(o => o.id === id), to = hit || free(id), p = { id, x: 0, y: 0 }, b = life.add(id, { p, x: from.x, y: from.y, hx: to.x, hy: to.y });
    b.k = from.s / b.s; enroll(b); audio.unstick(); cuts.ahead(id); more(1); if (hit) hit.mine = b;
    life.play(b, [...life.glass({ from: 0.26, hold: 0.3 }), life.arc(() => b.hx, () => b.hy, { time: 0.36, up: 60, land: q => { life.thump(q); landed(q, hit); } })], true);
  }
  function landed(b, hit) { if (hit && wish && !wish.gone) { granted(b); return; } b.run = null; b.busy = false; if (!wish) world.after(1500, newWish); life.arrive(b); }
  // Pulled off the sheet, it hangs on the finger.
  function pulled(id, ev) {
    if (state !== 'stick') return;
    const [x, y] = spot(ev), from = tray.where(id), b = life.add(id, { p: { id, x: 0, y: 0 }, x: from.x, y: from.y, hx: x, hy: y }), f = { x, y, x0: x, y0: y, dx: 0, dy: 0, on: b, fresh: true, drag: true, t: 0 };
    b.k = 0.6; fingers.set(ev.pointerId, f); patience = 0; life.grab(b, f); world.sing(1); life.call(id, 0.6);
  }
  function release(b, f) {
    const { L } = world;
    if (f.y > L.floor + 6 * L.u) {
      // Back on the sheet.
      const to = tray.where(b.id); b.held = null; if (!f.fresh) { scenes[page] = scenes[page].filter(p => p !== b.p); keep(); }
      audio.whoosh(); life.play(b, [life.arc(to.x, to.y, { time: 0.22, up: 40, k: to.s / b.s, land: () => { to.arrive(); audio.pop(); } }), life.wait(0.02, null, q => world.after(0, () => life.remove(q))), life.wait(1)], true); return;
    }
    if (f.fresh) more(1); else more(0.3);
    const settle = q => {
      const near = wish && !wish.gone && wish.list.find(o => o.id === q.id && Math.hypot(o.x - q.x, o.y - q.y) < q.s * 0.85), thing = !near && scene.things.at(q.x, q.y + q.s * 0.1);
      if (near) { q.hx = near.x; q.hy = near.y; } else if (!thing) { q.hx = clamp(q.x, q.s * 0.3, world.w - q.s * 0.3); q.hy = clamp(q.y, L.top + q.s * 0.2, L.floor - q.s * 0.3); } else if (f.fresh) Object.assign(q, (({ x, y }) => ({ hx: x, hy: y }))(free(q.id)));
      if (f.fresh) { f.fresh = false; enroll(q); } else store(q);
      if (thing && thing.take(q) !== false) { more(0.4); return; }
      life.play(q, [life.arc(() => q.hx, () => q.hy, { time: 0.14, up: 0, k: 1, land: o => { life.thump(o); audio.slap(); world.shake(5); world.smack(o.x, o.y, o.s * 0.5); landed(o, near); } })], true);
    };
    if (f.fresh && Math.hypot(f.vx, f.vy) >= 620 * L.u) { Object.assign(b, (({ x, y }) => ({ hx: x, hy: y }))(free(b.id))); enroll(b); f.fresh = false; }
    life.drop(b, f, { over: q => { const o = scene.things.at(q.x, q.y); if (!o || q.y < L.top) return false; q.run = null; q.busy = false; more(0.4); return o.take(q) !== false; }, settle });
  }

  /* ---- a wish ---- */

  // The shadow of a sticker from the sheet. Nobody has to look for it.
  function newWish() {
    if (state !== 'stick' || wish) return;
    const some = tray.seen().filter(id => cuts.get(id)), first = some.length ? pick(some) : null; if (!first) return;
    const list = [first]; if (level > 2) { const o = some.filter(id => id !== first); if (o.length) list.push(pick(o)); }
    wish = { list: [], t: 0, gone: 0 }; for (const id of list) wish.list.push({ id, ...free(id), rot: level > 2 ? rand(-0.8, 0.8) : 0 }); audio.shimmer(620);
  }
  function granted(b) {
    wish.gone = 0.001; more(1.5); recordOutcome(true, 'wish'); audio.tada(); audio.sparkle(); world.flash(); world.sing(4); fx.stars(b.x, b.y, 16, b.s); fx.hearts(b.x, b.y, 12); life.quake(1.1);
    world.after(260, () => { life.tricks.glass(b); }); world.after(500, () => life.list.forEach((q, i) => { if (q !== b && i % 2 === 0) life.call(q.id, 0.3); }));
  }

  /* ---- the surprise ---- */

  function go() {
    if (state !== 'stick' || !scene) return;
    for (const f of fingers.values()) if (f.on && f.on.held === f) release(f.on, f);
    const kind = asked.act || (world.quiet ? 'drift' : nextAct()); asked.act = null; wish = null; fun = 0; ripe = 0;
    enter('act'); tray.away(true); music(); audio.whistle(); fingers.forEach(f => { f.on = null; f.drag = false; });
    act = createAct(kind, world, { life, cuts, things: scene.things, owned: owned(), tint: TINTS[page], paper: scene.paper, face: world.face, snap, drawCover(c, x, y, w, h, rot) { if (!cover) return; c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(cover.canvas, -w / 2 * 1.12, -h / 2 * 1.09, w * 1.12, h * 1.09); c.restore(); } });
    root.dataset.act = kind;
  }
  function snap() { const c = document.createElement('canvas'), k = world.dpr * 0.75; c.width = world.w * k; c.height = world.h * k; const q = c.getContext('2d'); q.setTransform(k, 0, 0, k, 0, 0); drawPage(q); for (const b of life.list) if (b.act) life.draw(q, b); return c; }
  function stopAct() { hush(); if (act) act.stop(); act = null; delete root.dataset.act; }
  function over() {
    stopAct(); enter('home'); recordOutcome(true, page); celebrate.big({ quick: false }); pages++; world.sing(4);
    world.after(world.quiet ? 2600 : 1900, () => { if (!world.quiet && (pages % PAGES_A_PARTY === 0 || asked.pit)) party(); else open(following()); });
  }
  function party() { asked.pit = false; life.clear(); enter('pit'); fingers.forEach(f => { f.on = null; }); pit = createPit(world, { life, cuts, owned: owned() }); music(); }

  /* ---- fingers ---- */

  const spot = ev => { const r = root.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  // A touch where nothing is: something small grows there, with a note.
  function bloom(x, y, big = 1) {
    if (blooms.length > 60) blooms.shift();
    blooms.push({ x, y, t: 0, r: rand(15, 24) * world.L.u * big, a: rand(-0.4, 0.4), c: pick(page === 'space' ? ['#fff3b0', '#ff9fd6', '#8fe0ff', '#c9a4ff'] : page === 'ocean' ? ['#d8f5ff', '#ffffff', '#bfeaff'] : ['#ff8fc0', '#ffd93a', '#ffffff', '#c9a4ff', '#ff7a5c']) }); sing(1, 0.8);
  }
  function down(ev) {
    if (ev.target.closest && ev.target.closest('button')) return;
    ev.preventDefault();
    const [x, y] = spot(ev), f = { x, y, x0: x, y0: y, dx: 0, dy: 0, on: null, drag: false, t: 0 };
    fingers.set(ev.pointerId, f); patience = 0;
    if (state === 'pit' && pit) { pit.down(f); return; }
    if (state === 'act' && act) { if (act.down(f) === false) { bloom(x, y); fx.burst(x, y, '#ffffff', 40 * world.L.u, 8); audio.pop(); } return; }
    if (state === 'pack' && packet) { packet.down(f); return; }
    if (state !== 'stick') { audio.pop(); if (scene && scene.open) bloom(x, y); return; }
    const b = life.at(x, y);
    if (b) { f.on = b; b.vsq = 6; audio.pop(); return; }
    if (y > world.L.floor) return;
    if (scene.things.tap(x, y)) { more(0.45); return; }
    bloom(x, y); audio.pop(); fx.burst(x, y, '#ffffff', 26 * world.L.u, 6); more(0.08); life.near({ x, y }, 2, world.L.s * 1.5).forEach(q => life.hop(q, 340));
  }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    const [x, y] = spot(ev), { u } = world.L;
    f.dx = x - f.x; f.dy = y - f.y; const px = f.x, py = f.y; f.x = x; f.y = y;
    if (Math.hypot(f.dx, f.dy) < 0.5) return;
    if (f.vx !== undefined) { f.vx += f.dx * 11; f.vy += f.dy * 11; }
    patience = 0;
    if (messy > 0) { mg.save(); mg.setTransform(world.dpr, 0, 0, world.dpr, 0, 0); mg.globalCompositeOperation = 'destination-out'; mg.lineCap = 'round'; mg.lineWidth = 62 * u; mg.beginPath(); mg.moveTo(px, py); mg.lineTo(x, y); mg.stroke(); mg.restore(); world.pulse('wipe', 0.16, () => audio.squeak()); }
    if (state === 'pit' && pit) { pit.move(f); return; }
    if (state === 'act' && act) { act.move(f); return; }
    if (state === 'pack' && packet) { packet.move(f); return; }
    if (state !== 'stick') return;
    if (f.on && !f.drag && Math.hypot(x - f.x0, y - f.y0) > 11 * u) { f.drag = true; if (!f.on.away && !f.on.held) { life.grab(f.on, f); life.call(f.on.id, 0.5); } else f.on = null; }
    if (!f.on && y < world.L.floor && Math.hypot(x - (f.bx ?? f.x0), y - (f.by ?? f.y0)) > 42 * u) { f.bx = x; f.by = y; bloom(x, y, 0.85); more(0.03); if (!scene.things.at(x, y)) life.near({ x, y }, 1, world.L.s * 0.7).forEach(q => life.hop(q, 380)); }
  }
  function lift(ev) {
    const f = fingers.get(ev.pointerId); fingers.delete(ev.pointerId);
    if (!f) return;
    if (state === 'pit' && pit) { pit.up(f); return; }
    if (state === 'act' && act) { act.up(f); return; }
    if (state === 'pack' && packet) { packet.up(f); return; }
    if (!f.on) return;
    if (f.drag && f.on.held === f) release(f.on, f); else if (state === 'stick' && !f.on.held) { life.poke(f.on); more(0.35); }
  }
  root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move);
  for (const e of ['pointerup', 'pointercancel']) root.addEventListener(e, lift);
  corner.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); if (!corner.disabled) go(); });
  corner.addEventListener('keydown', ev => { if (!corner.disabled && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); go(); } });

  function wipeMess() { mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, mess.width, mess.height); messy = 0; }
  let hints = 0;
  function help() {
    if (state === 'act' && act) { act.help(); return; }
    if (state === 'pit' && pit) { pit.help(); return; }
    if (state !== 'stick') return;
    if (ripe) { go(); return; }
    // First a sticker on the sheet hops; if nobody comes, it sticks itself on.
    const ids = tray.seen(), id = (wish && !wish.gone && wish.list.find(o => ids.includes(o.id)) || {}).id || ids[hints % Math.max(1, ids.length)];
    hints++; if (!id) return;
    if (hints % 2 || world.quiet) { tray.jump(id); audio.boing(); } else { tapped(id, tray.where(id)); tray.peel(id); }
  }

  /* ---- every frame ---- */

  function update(dt) {
    world.time += dt; t += dt; band.tick(); patience += dt;
    const { u } = world.L;
    if (turn < 1) { turn = Math.min(1, turn + dt / 0.72); if (turn === 1) old = null; }
    sway.v += (-120 * sway.a - 6 * sway.v) * dt; sway.a += sway.v * dt; if (jolt > 6) sway.v += rand(-1, 1) * jolt * 0.05;
    if (scene) {
      for (const p of scene.pieces) if (scene.open) { if (p.wait > 0) p.wait -= dt; else { p.v += ((1 - p.rise) * 170 - 10 * p.v) * dt; p.rise = Math.max(0, p.rise + p.v * dt); } }
      scene.things.update(dt, scene.open);
      life.update(dt, song ? band.beat : null);
    }
    for (const f of fingers.values()) { f.t += dt; if (f.on && !f.drag && f.t > 0.5 && state === 'stick') world.pulse('tickle', 0.3, () => { f.on.vsq = 6; audio.giggle(); fx.hearts(f.on.x, f.on.y - f.on.s * 0.3, 3); }); }
    if (state === 'pack') { packet.update(dt); if (packet.done) { packet = null; enter('stick'); fun = 0; hints = 0; world.after(1200, newWish); } }
    if (state === 'stick') {
      if (wish) { wish.t += dt; if (wish.gone) { wish.gone += dt * 2.6; if (wish.gone > 1) { wish = null; world.after(2600, newWish); } } }
      if (patience > (ripe ? 3 : 4)) { patience = 0; help(); }
      // It does not wait for ever for a quiet moment.
      if (ripe && world.time - ripe > 16 && ![...fingers.values()].some(f => f.drag && f.on)) go();
    }
    if (state === 'act' && act) { act.update(dt); root.dataset.step = act.look().state; if (patience > 4) { patience = 0; act.help(); } if (act.done) over(); }
    if (state === 'pit' && pit) { pit.update(dt); if (patience > 3.5) { patience = 0; pit.help(); } if (pit.done) { pit.stop(); hush(); open(following(), { flip: true }); } }
    for (const o of blooms) o.t += dt; blooms = blooms.filter(o => o.t < 2.6);
    for (const o of drops) { o.t += dt; o.vy += 1300 * u * dt; o.x += o.vx * dt; o.y += o.vy * dt; } drops = drops.filter(o => o.y < world.h + 30 && o.t < 2.2);
    for (const o of hits) o.t += dt; hits = hits.filter(o => o.t < 0.32);
    for (const o of drips) { o.t += dt; o.y += o.v * (0.5 + 0.5 * Math.sin(o.t * 5 + o.r)) * dt; } drips = drips.filter(o => o.t < 3.4 && o.y < world.h);
    if (wave) { wave += dt * 1.1; if (wave > 1) wave = 0; }
    if (messy > 0) { messy = Math.max(0, messy - dt); if (!messy) wipeMess(); }
    sparks.update(dt); jolt *= Math.exp(-7 * dt); flash = Math.max(0, flash - dt * 2.4);
  }

  function drawPage(c) {
    const { w, h, L } = world; c.drawImage(scene.paper, 0, 0, w, h);
    const piece = p => { if (p.rise < 0.01) return; const [vx, vy, vw, vh] = p.pic.vb, wide = p.at[0] === 0; c.save(); c.translate(p.x, p.y); if (!wide) c.rotate(sway.a * (p.hang ? -0.12 : 0.09)); c.scale(L.k, L.k * p.rise * (1 + sway.a * 0.05)); c.drawImage(p.pic.canvas, vx, vy, vw, vh); c.restore(); };
    for (const p of scene.pieces) if (!p.late) piece(p);
    for (const o of blooms) bloomed(c, o);
    if (wish) drawWish(c);
    scene.things.draw(c); life.drawPage(c); scene.things.over(c);
    for (const p of scene.pieces) if (p.late) piece(p);
  }
  function bloomed(c, o) {
    const k = Math.min(1, o.t * 6) * Math.min(1, (2.6 - o.t) * 3), r = o.r * k * (1 + 0.25 * Math.sin(Math.min(1, o.t * 4) * 3.14)), y = page === 'ocean' ? o.y - o.t * o.t * 34 * world.L.u : o.y; if (r < 0.5) return;
    c.save(); c.translate(o.x, y); c.rotate(o.a + (page === 'space' ? o.t : 0)); c.strokeStyle = '#fffdf4'; c.fillStyle = o.c; c.lineWidth = 2.4 * world.L.u;
    if (page === 'ocean') { c.globalAlpha = 0.75; c.beginPath(); c.arc(0, 0, r, 0, 6.3); c.stroke(); c.globalAlpha = 0.25; c.fill(); c.globalAlpha = 0.9; c.beginPath(); c.arc(0, 0, r * 0.68, 3.5, 4.3); c.stroke(); }
    else if (page === 'space') { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.571, q = i % 2 ? r * 0.5 : r * 1.1; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill(); }
    else { c.strokeStyle = '#5f9d4f'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r * 1.5); c.stroke(); c.strokeStyle = 'rgba(107,74,58,.45)'; c.lineWidth = 1.6 * world.L.u; for (let i = 0; i < 6; i++) { const a = i * 1.047; c.beginPath(); c.arc(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.46, 0, 6.3); c.fill(); c.stroke(); } c.fillStyle = o.c === '#ffd93a' ? '#ff9a3c' : '#ffd93a'; c.beginPath(); c.arc(0, 0, r * 0.42, 0, 6.3); c.fill(); }
    c.restore();
  }
  function drawWish(c) {
    const { s, u } = world.L, a = Math.min(1, wish.t * 2) * (1 - wish.gone), beat = 1 + Math.sin(world.time * 4) * 0.04;
    for (const o of wish.list) {
      const e = cuts.get(o.id); if (!e || a <= 0) continue; const q = s * life.crowd * beat * (1 + wish.gone * 0.8), w = q * e.pic.fx, h = q * e.pic.fy;
      c.save(); c.translate(o.x, o.y); c.rotate(o.rot);
      c.globalAlpha = a * 0.75; for (let i = 0; i < 8; i++) { const b = i / 8 * 6.283 + world.time * 0.8; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(Math.cos(b) * q * 0.58, Math.sin(b) * q * 0.58, 4 * u, 0, 6.3); c.fill(); }
      c.globalAlpha = a * (level > 1 ? 0.5 : 0.24); c.drawImage(e.pic.dark, -w / 2, -h / 2, w, h); if (level === 1) { c.globalAlpha = a * 0.42; c.drawImage(e.pic.little, -w / 2, -h / 2, w, h); } c.restore();
    }
  }
  // The old page swings over to the left, bending as paper does.
  function drawTurning() {
    const { w, h } = world, n = 26, a = ease(turn) * 3.3, src = old.width / n; let x = 0, z = 0;
    const strips = []; for (let i = 0; i < n; i++) { const q = i / n, b = clamp(a - (1 - q) * 0.25 + Math.sin(turn * 3.14) * (q - 0.5) * 1.1, 0, 3.14), x1 = x + Math.cos(b) * w / n, z1 = z + Math.sin(b) * w / n; strips.push([i, x, x1, z, z1, b]); x = x1; z = z1; }
    bg.fillStyle = `rgba(43,37,80,${0.3 * (1 - turn)})`; bg.fillRect(0, 0, w, h);
    for (const [i, x0, x1, z0, z1, b] of strips) { const f = 1 + (z0 + z1) / 2 / w * 0.42, lo = Math.min(x0, x1), wide = Math.abs(x1 - x0) + 1; if (b < 1.571) bg.drawImage(old, i * src, 0, src, old.height, lo, h / 2 - h * f / 2, wide, h * f); else { bg.fillStyle = '#fffaf0'; bg.fillRect(lo, h / 2 - h * f / 2, wide, h * f); } bg.fillStyle = `rgba(43,37,80,${(0.3 * Math.sin(b)).toFixed(3)})`; bg.fillRect(lo, h / 2 - h * f / 2, wide, h * f); }
  }
  function drawCorner(c) {
    const { w, L } = world, { u } = L, full = fun >= FULL, r = ((22 + 66 * fun / FULL) * (full ? 1.12 + Math.sin(world.time * 9) * 0.1 : 1)) * u, y = L.floor + 2;
    corner.style.setProperty('--r', `${Math.max(48, r * 1.15)}px`);
    c.save(); c.fillStyle = TINTS[following()]; c.beginPath(); c.moveTo(w, y); c.lineTo(w - r, y); c.lineTo(w, y - r); c.closePath(); c.fill();
    if (full) { c.globalAlpha = 0.5 + 0.3 * Math.sin(world.time * 9); c.fillStyle = '#fff6b0'; c.fill(); c.globalAlpha = 1; world.pulse('corner', 0.35, () => fx.stars(w - r * 0.5, y - r * 0.5, 3, 30 * u)); }
    c.fillStyle = '#fffaf0'; c.strokeStyle = '#b9a99a'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(w - r, y); c.quadraticCurveTo(w - r * 0.86, y - r * 0.34, w - r * 0.94, y - r * 0.94); c.quadraticCurveTo(w - r * 0.34, y - r * 0.86, w, y - r); c.closePath(); c.fill(); c.stroke();
    if (r > 40 * u) drawFace(c, w - r * 0.62, y - r * 0.6, r * 0.22, { mood: full ? 'laugh' : 'smile' }); c.restore();
  }
  function draw() {
    const { w, h, dpr, L } = world, { u } = L, sx = jolt > 0.4 ? Math.sin(world.time * 71) * jolt * 0.5 : 0, sy = jolt > 0.4 ? Math.cos(world.time * 57) * jolt * 0.5 : 0;
    bg.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.translate(sx, sy);
    if (!scene) { bg.fillStyle = '#d9f3fd'; bg.fillRect(-20, -20, w + 40, h + 40); return; }
    if (state === 'pit' && pit) pit.back(bg); else if (state === 'act' && act && act.back) act.back(bg, () => drawPage(bg)); else { if (jolt > 0.4) { bg.save(); bg.setTransform(dpr, 0, 0, dpr, 0, 0); bg.drawImage(scene.paper, 0, 0, w, h); bg.restore(); } drawPage(bg); }
    if (turn < 1 && old) drawTurning();
    if (state === 'stick') drawCorner(bg);
    sparks.drawFire(g); sparks.drawSmoke(g);
    if (state !== 'pit') { if (scene.things.list.some(o => o.front)) scene.things.list.forEach(o => o.front && o.front(g)); life.drawFront(g); }
    if (act) act.draw(g);
    if (packet) packet.draw(g);
    if (pit) pit.draw(g);
    for (const o of drops) { g.fillStyle = o.col; g.beginPath(); g.ellipse(o.x, o.y, o.r, o.r * 1.15, 0, 0, 6.3); g.fill(); }
    sparks.drawSparks(g);
    if (messy > 0) { g.save(); g.globalAlpha = Math.min(1, messy * 0.7); g.drawImage(mess, 0, 0, w, h); g.restore(); }
    for (const o of hits) { const k = o.t / 0.32; g.save(); g.globalAlpha = 1 - k; g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineWidth = 7 * u * (1 - k); for (let i = 0; i < 12; i++) { const a = o.a + i * 0.5236, r0 = o.r * (1 + k * 0.35), r1 = o.r * (1.18 + k * 0.7); g.beginPath(); g.moveTo(o.x + Math.cos(a) * r0, o.y + Math.sin(a) * r0); g.lineTo(o.x + Math.cos(a) * r1, o.y + Math.sin(a) * r1); g.stroke(); } g.restore(); }
    for (const o of drips) { g.save(); g.globalAlpha = Math.min(0.7, (3.4 - o.t)); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = o.r * 1.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(o.x, Math.max(o.y0, o.y - 90 * u)); g.lineTo(o.x, o.y); g.stroke(); g.fillStyle = '#d8f5ff'; g.beginPath(); g.arc(o.x, o.y, o.r, 0, 6.3); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(o.x - o.r * 0.3, o.y - o.r * 0.3, o.r * 0.3, 0, 6.3); g.fill(); g.restore(); }
    if (wave) { const y = h - Math.sin(wave * 3.14) * h * 0.82; for (const [d, c] of [[0, 'rgba(255,255,255,.9)'], [15 * u, 'rgba(100,200,245,.62)']]) { g.fillStyle = c; g.beginPath(); g.moveTo(-10, h + 20); for (let x = -10; x <= w + 20; x += 18) g.lineTo(x, y + d + Math.sin(x / (38 * u) + world.time * 9) * 13 * u); g.lineTo(w + 20, h + 20); g.fill(); } }
    if (flash > 0) { g.fillStyle = `rgba(255,255,255,${(flash * 0.6).toFixed(3)})`; g.fillRect(-20, -20, w + 40, h + 40); }
  }
  let last = performance.now(), frame = 0;
  function tick(now) {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
    if (!paused) { update(dt); draw(); } else band.tick();
  }

  let resizing = 0;
  function resized() { clearTimeout(resizing); resizing = setTimeout(() => { if (!alive || !outgrown() || !page) return; size(); fx.resize(); tray.repaint(); open(page, { flip: false }); }, 180); }
  const watch = new ResizeObserver(() => { if (outgrown()) resized(); });
  watch.observe(stage); rasterize(COVER, world.dpr * 1.6).then(async a => { cover = await still(a); });
  open(lastPage() || 'farm', { flip: false });
  frame = requestAnimationFrame(tick);
  setReprompt(() => { if (patience > 3.5 && !paused) help(); });

  const self = {
    root,
    get page() { return page; },
    go(id) { if (id !== page || state !== 'stick') open(id); },
    pause(on) { paused = on; patience = 0; last = performance.now(); band.volume(on ? 0 : song ? 0.7 : 1, 0.15); },
    stop() { alive = false; visit++; stopAct(); if (pit) pit.stop(); band.stop(); cancelAnimationFrame(frame); clearTimeout(resizing); watch.disconnect(); timers.forEach(clearTimeout); timers.clear(); life.clear(); toss(scene); tray.close(); cuts.close(); fx.stop(); root.remove(); },
  };
  // For the browser tests: what is on the screen, and a way to choose it.
  root.look = () => ({ state, level, page, fun, ripe: !!ripe, pages, floor: world.L.floor, top: world.L.top, saved: scenes[page].length, stickers: life.list.map(b => ({ id: b.id, x: b.x, y: b.y - b.h, k: b.k, busy: b.busy, away: b.away > 0, mud: b.mud })), things: scene && scene.things ? scene.things.list.map(o => ({ x: o.x, y: o.ty ?? o.y, r: o.r, busy: !!(o.taken && o.taken()) })) : [], wish: wish && !wish.gone ? wish.list.map(o => ({ id: o.id, x: o.x, y: o.y })) : null, packet: packet && packet.look(), act: act ? { kind: root.dataset.act, ...act.look() } : null, pit: pit && pit.look() });
  root.play = ({ page: id, act: kind, level: hard, pit: feast } = {}) => { Object.assign(asked, { act: kind, level: hard, pit: feast }); open(id || page, { flip: false }); };
  // Straight to the surprise.
  root.skip = () => { if (packet) { packet = null; enter('stick'); } fun = FULL; go(); };
  return self;
}
