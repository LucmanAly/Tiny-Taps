// One picture after the other. A finger fills the parts with paint and rubs the
// color into the world behind. Then the star is touched: color bursts over the
// whole screen, the picture jumps off the paper and does something as big as the
// screen (acts.js), and hangs itself on the line at the top. With three of them on
// the line all pictures dance (party.js) and a new world comes.
//
//   load -> color -> wake -> act -> hang -> (party) -> load ...

import { animal } from '../../data/animals.js';
import { createBand } from '../../engine/audio/band.js';
import { arrange, ladder, nextTune } from '../../engine/audio/songs.js';
import { isWindingDown, quietMotion } from '../../engine/calm.js';
import { createFx } from '../../engine/fx.js';
import { cycler, pick, randFloat as rand } from '../../engine/rand.js';
import { createSparks } from '../../engine/sparks.js';
import { rasterize } from '../../engine/storybook.js';
import { ACTS, GENTLE, createAct } from './acts.js';
import { TOP, WORLDS, worldArt } from './art.js';
import { cutOut, drawCut, drop, reach } from './cutout.js';
import { lineAt, measure } from './layout.js';
import { baseOf, crayon, isMagic, MAGIC, PALETTE } from './paints.js';
import { PAGES, pagesFor, savedCategory, saveCategory } from './pages.js';
import { createParty } from './party.js';
import { createSheet } from './sheet.js';
import { lastPage, readDrafts, rememberPage, savedPictures, savePicture, writeDrafts } from './store.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
const RAINBOW = ['#ff4d4d', '#ff9a2e', '#ffe03a', '#57cf5c', '#3fa4ff', '#a05cf0'], INK = '#3a3357';
const nextWorld = cycler(WORLDS), LINE = 3;
const LAYERS = ['drums', 'tune:piano', 'claps', 'guitar', 'accordion', 'cymbals'];
const ICONS = {
  done: '<svg viewBox="0 0 80 80" aria-hidden="true"><defs><clipPath id="czs"><path d="M40 6L50 28L74 31L56 47L61 71L40 59L19 71L24 47L6 31L30 28Z"/></clipPath></defs><path d="M40 6L50 28L74 31L56 47L61 71L40 59L19 71L24 47L6 31L30 28Z" fill="#fff"/><g clip-path="url(#czs)"><rect class="cz-full" x="0" y="0" width="80" height="80" fill="#ffd93a"/></g><path d="M40 6L50 28L74 31L56 47L61 71L40 59L19 71L24 47L6 31L30 28Z" fill="none" stroke="#3a3357" stroke-width="4" stroke-linejoin="round"/><circle cx="33" cy="39" r="3.6" fill="#3a3357"/><circle cx="47" cy="39" r="3.6" fill="#3a3357"/><path d="M33 47Q40 54 47 47" fill="none" stroke="#3a3357" stroke-width="3.4" stroke-linecap="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.500L4 10L9 14.500M4.500 10H14.500A5 5 0 0 1 14.500 20H10" fill="none" stroke="#3a3357" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

export function openRoom(ctx, { onPage }) {
  const { stage, audio, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div'), el = (tag, cls) => { const n = document.createElement(tag); n.className = cls; if (tag === 'button') n.type = 'button'; return n; };
  root.className = 'cz';
  const back = el('canvas', 'cz-back'), paper = el('div', 'cz-page'), play = el('canvas', 'cz-play'), box = el('div', 'cz-box'), done = el('button', 'cz-done'), undo = el('button', 'cz-undo');
  done.innerHTML = ICONS.done; done.setAttribute('aria-label', 'Done coloring, save picture');
  undo.innerHTML = ICONS.undo; undo.setAttribute('aria-label', 'Undo last color');
  box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Colors');
  root.append(back, paper, play, box, undo, done);
  stage.append(root);
  const bg = back.getContext('2d'), g = play.getContext('2d'), sheet = createSheet(paper);

  let alive = true, visit = 0, state = 'load', t = 0, level = 1, patience = 0, jolt = 0, paused = false;
  let category = savedCategory(), page = null, at = { x: 0, y: 0, s: 1, w: 1, h: 1 }, pose = { y: 0, vy: 0, sq: 0, vsq: 0, rot: 0, in: 0, call: 0 };
  let scene = null, leaving = null, turn = 1, view = 0, cut = null, act = null, party = null, hang = null, wish = null, asked = {}, tune = nextTune(), sung = 0, song = null, heat = 0;
  let color = PALETTE[3].color, magicAt = 0, friends = [], jolly = 0;
  const drafts = readDrafts(), timers = new Set(), fingers = new Map(), pulses = new Map(), crayons = new Map(), acts = cycler(ACTS), gentle = cycler(GENTLE);
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); };
  const mess = document.createElement('canvas'), mg = mess.getContext('2d');
  let messy = 0;

  const world = {
    w: 1, h: 1, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion() || isWindingDown(), audio, L: null, view: 0,
    font: getComputedStyle(document.body).fontFamily || 'sans-serif',
    after(ms, fn) { const mine = visit; later(ms, () => { if (mine === visit) fn(); }); },
    shake(k) { if (!world.quiet) jolt = Math.max(jolt, k); },
    pulse(key, gap, fn) { if (world.time - (pulses.get(key) ?? -99) < gap) return; pulses.set(key, world.time); fn(); },
    finger: () => [...fingers.values()].pop() || null,
    // Everything drawn here stays on the screen until the page is turned.
    mess(fn) { mg.save(); mg.setTransform(world.dpr, 0, 0, world.dpr, 0, 0); fn(mg); mg.restore(); messy = 1; },
  };
  const band = world.band = createBand(), fx = world.fx = createFx(root), sparks = world.sparks = createSparks(world);
  band.warm(['xylo', 'kick', 'snare', 'hat', 'clap', 'shaker', 'tom', 'crash', 'tuba', 'guitar', 'piano', 'accordion']);
  let drops = [];
  // Paint flying about.
  function spray(x, y, col, n = 12, power = 1, up = 0) {
    const { u } = world.L;
    for (let i = 0; i < (world.quiet ? n * 0.4 : n) && drops.length < 240; i++) { const a = rand(0, 6.283), v = rand(90, 420) * u * power; drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (160 + up) * u, r: rand(3, 9) * u, col: Array.isArray(col) ? pick(col) : col, t: 0 }); }
  }
  world.spray = spray;
  // A splat of paint on the glass.
  world.splat = (x, y, col, r) => world.mess(m => {
    m.fillStyle = col; m.beginPath();
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rand(-0.2, 0.2), q = r * rand(0.9, 1.75); m.moveTo(x, y); m.arc(x + Math.cos(a) * q * 0.7, y + Math.sin(a) * q * 0.7, r * rand(0.18, 0.42), 0, 6.3); }
    m.fill(); m.beginPath(); m.arc(x, y, r, 0, 6.3); m.fill(); m.fillStyle = 'rgba(255,255,255,.45)'; m.beginPath(); m.ellipse(x - r * 0.3, y - r * 0.36, r * 0.26, r * 0.15, -0.6, 0, 6.3); m.fill();
  });

  function enter(next) { state = next; t = 0; patience = 0; root.dataset.state = next; paint(); }

  /* ---- sounds ---- */

  const soundOf = p => p && (p.sound || (animal(p.id) || {}).sound);
  function call(p = page, volume = 0.8, rate = 1) { const s = soundOf(p); if (s) audio.playVoice(`coloring:${p.id}`, { channel: 'animal', volume, rate }); else audio.giggle(); }
  world.call = call;
  // A surprise has a band. It starts with the bass and grows with every touch.
  function music() {
    if (world.quiet) return;
    song = arrange(nextTune(), pick(['calypso', 'hoedown', 'rock'])); heat = 0;
    band.rate = 1; band.volume(0.7, 0.02); band.begin(song); band.part('maracas', 1); band.part('tuba', 1);
  }
  function hush() { if (!song) return; song = null; band.halt(); band.silence(); band.volume(1, 0.05); band.rate = 1; }
  // The next notes of an old song, or notes that fit the one the band is playing.
  function sing(n = 1, vol = 1) {
    if (song) {
      const layer = heat % 2 ? null : LAYERS[heat / 2]; if (layer) band.part(layer, 1);
      for (let i = 0; i < n; i++) band.play('xylo', 12 + ladder(song, band.step, heat + i), { vol, when: band.wait(1) + i * 0.09 });
      heat++; return;
    }
    for (let i = 0; i < n; i++) band.play('xylo', 72 + tune.notes[sung++ % tune.notes.length].tone, { vol, when: i * 0.09 });
  }
  world.sing = sing;

  /* ---- the crayons ---- */

  for (const { color: c, name } of PALETTE) addCrayon(c, name);
  addCrayon(`magic:${MAGIC[0].id}`, 'Magic crayon');
  function addCrayon(c, name) {
    const b = el('button', 'cz-crayon');
    b.setAttribute('aria-label', name); b.dataset.color = c; b.innerHTML = crayon(c); b.classList.toggle('magic', isMagic(c));
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); choose(b); });
    b.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(b); } });
    box.append(b); crayons.set(b, c);
  }
  function choose(b) {
    patience = 0;
    if (isMagic(b.dataset.color)) {
      if (color === b.dataset.color) { magicAt = (magicAt + 1) % MAGIC.length; b.dataset.color = `magic:${MAGIC[magicAt].id}`; b.innerHTML = crayon(b.dataset.color); }
      audio.shimmer(520 + magicAt * 90);
      const r = b.getBoundingClientRect(), o = root.getBoundingClientRect(); fx.stars(r.left - o.left + r.width / 2, r.top - o.top, 6, 34 * world.L.u);
    } else audio.pop();
    color = b.dataset.color; mark(); jump(b);
    band.play('xylo', 72 + [0, 2, 4, 7, 9, 12][[...crayons.keys()].indexOf(b) % 6], { vol: 0.5 });
  }
  function mark() { for (const b of crayons.keys()) { const on = b.dataset.color === color; b.classList.toggle('selected', on); b.setAttribute('aria-pressed', String(on)); } }
  const chosen = () => [...crayons.keys()].find(b => b.classList.contains('selected'));
  function jump(b) { if (!b) return; b.classList.remove('jump'); void b.offsetWidth; b.classList.add('jump'); }

  /* ---- getting ready ---- */

  function size() {
    world.w = stage.clientWidth; world.h = stage.clientHeight; world.small = Math.min(world.w, world.h);
    for (const c of [back, play, mess]) { c.width = Math.floor(world.w * world.dpr); c.height = Math.floor(world.h * world.dpr); }
    const pad = getComputedStyle(root), px = side => parseFloat(pad[`padding${side}`]) || 0;
    const L = world.L = measure(world.w, world.h, { top: px('Top'), bottom: px('Bottom'), left: px('Left'), right: px('Right') });
    for (const [k, v] of Object.entries({ row: L.row, cell: L.cell, box: L.box, floor: L.floor, u: L.u })) root.style.setProperty(`--${k}`, k === 'u' ? v : `${v}px`);
    root.style.setProperty('--cols', L.cols);
    root.dataset.shape = L.tall ? 'tall' : 'wide';
    if (page) place();
  }
  const outgrown = () => stage.clientWidth && (stage.clientWidth !== world.w || stage.clientHeight !== world.h);
  // Where the picture stands, as big as it can be.
  function place() {
    const { page: p, line, tall } = world.L, a = sheet.aspect(), top = tall && friends.length ? Math.min(line.s * 0.7, (p.y1 - p.y0) * 0.12) : 0, W = p.x1 - p.x0, H = p.y1 - p.y0 - top;
    const w = Math.min(W, H * a), h = w / a;
    at = { w, h, x: (p.x0 + p.x1) / 2, y: p.y0 + top + (H - h) * (tall ? 0.56 : 0.5) + h / 2, s: Math.max(w, h) };
    Object.assign(paper.style, { left: `${at.x - w / 2}px`, top: `${at.y - h / 2}px`, width: `${w}px`, height: `${h}px` });
  }
  async function newScene(id) {
    const { L, dpr } = world, mine = visit;
    const [line, full] = await Promise.all([rasterize(worldArt(id, L, false), dpr), rasterize(worldArt(id, L, true), dpr)]);
    if (!alive || mine !== visit || !line || !full) return null;
    const rub = document.createElement('canvas'); rub.width = line.canvas.width; rub.height = line.canvas.height;
    const [a, b] = await Promise.all([line, full].map(c => createImageBitmap(c.canvas).catch(() => c.canvas)));
    return { id, line: a, full: b, rub, r: rub.getContext('2d'), rubbed: false, grow: null, bright: false };
  }
  const toss = s => { if (s) for (const c of [s.line, s.full]) if (c.close) c.close(); };

  // Lays the next page down. `fresh` is a new world; the old one slides away.
  async function open(next, { fresh = true, id = null } = {}) {
    const mine = ++visit;
    stopAct(); party = null; hang = null; wish = null; page = next; sheet.want(null);
    enter('load');
    paper.classList.add('away');
    rememberPage(next.id); onPage(next);
    const s = soundOf(next); if (s) audio.load(`coloring:${next.id}`, s);
    level = clamp(asked.level || difficulty(), 1, 3);
    const [ok, made] = await Promise.all([sheet.load(next, drafts[next.id]), fresh || !scene || outgrown() ? newScene(id || nextWorld()) : null]);
    if (!alive || mine !== visit) { toss(made); return; }
    if (made) { toss(leaving); leaving = scene; scene = made; turn = leaving ? 0 : 1; view = 0; if (leaving) audio.whoosh(); }
    if (!ok) { audio.squeak(); later(600, () => { if (mine === visit) open(following(next), { fresh: false }); }); return; }
    wipeMess();
    place();
    Object.assign(root.dataset, { page: next.id, world: scene.id, level, round: Number(root.dataset.round || 0) + 1 });
    world.after(turn < 1 ? 480 : 60, () => {
      paper.classList.remove('away'); Object.assign(pose, { in: 0, sq: -0.25, vsq: 0, rot: 0, y: 0, vy: 0 });
      enter('color'); audio.spring(2); world.after(350, () => call(next, 0.7));
      if (level > 1) world.after(2600, newWish);
    });
  }
  const following = p => { const list = pagesFor(category), i = list.indexOf(p); return list[(i + 1) % list.length]; };

  /* ---- coloring ---- */

  function keep() { if (sheet.ops.length) drafts[page.id] = sheet.ops.slice(); else delete drafts[page.id]; writeDrafts(drafts); paint(); }
  function paint() {
    const share = state === 'color' ? sheet.share() : 0, some = state === 'color' && sheet.ops.length > 0;
    done.disabled = undo.disabled = !some;
    done.classList.toggle('ready', share === 1);
    done.style.setProperty('--share', share);
    root.dataset.share = share.toFixed(2);
  }
  // A finger has come down on, or slid into, a part of the picture.
  function dye(name, x, y) {
    const wet = baseOf(color), { u } = world.L;
    jump(chosen());
    const o = root.getBoundingClientRect();
    if (!sheet.fill(name, color, x + o.left, y + o.top)) {
      pose.vsq += 5; audio.boing(); fx.hearts(x, y, 2); if (Math.random() < 0.4) call(page, 0.6); return;
    }
    keep(); audio.splash(); sing(3, 0.9);
    spray(x, y, isMagic(color) ? RAINBOW : wet, 16); fx.burst(x, y, wet, 30 * u, 8);
    if (isMagic(color)) { fx.stars(x, y, 10, 70 * u); audio.sparkle(); }
    pose.vsq -= 4.6; pose.vy -= 90 * u; jolly = 1;
    if (wish && wish.color === color && (!wish.part || wish.part === name)) granted(); else if (wish && wish.part === name) sheet.want(null);
    if (sheet.share() === 1) { world.after(420, () => { if (state !== 'color') return; audio.chime(); call(page, 0.8); fx.stars(at.x, at.y, 14, at.s * 0.4); }); }
  }
  // From the second level on a picture has a wish. Nobody has to listen.
  function newWish() {
    if (state !== 'color' || wish || sheet.share() > 0.7) return;
    const parts = sheet.blank(), c = Math.random() < 0.22 ? `magic:${MAGIC[magicAt].id}` : pick(PALETTE.filter(p => !['#FFFFFF', '#000000', color].includes(p.color))).color;
    wish = { color: c, part: level > 2 && parts.length ? pick(parts) : null, t: 0, gone: 0 };
    sheet.want(wish.part); audio.pop();
  }
  function granted() {
    wish.gone = 0.001; sheet.want(null); recordOutcome(true, 'wish');
    audio.tada(); call(page, 1); pose.vy = -520 * world.L.u; pose.vsq = 7; fx.hearts(at.x, at.y - at.h * 0.3, 12); world.after(5200, newWish);
  }
  // Rubs the world behind the picture into color.
  function rub(x0, y0, x1, y1, r) {
    if (!scene || scene.bright) return;
    const { dpr } = world, n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 0.4))), q = scene.r;
    q.save(); q.beginPath();
    for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n) * dpr, y = mix(y0, y1, i / n) * dpr; for (let k = 0; k < 3; k++) { const a = rand(0, 6.28), d = r * 0.3 * dpr, s = r * rand(0.6, 0.92) * dpr; q.moveTo(x + Math.cos(a) * d + s, y + Math.sin(a) * d); q.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s, 0, 6.3); } }
    q.clip(); q.drawImage(scene.full, 0, 0); q.restore();
    scene.rubbed = true;
  }
  function touchFriend(x, y) {
    const o = friends.find(q => Math.hypot(q.x - x, q.y - y) < world.L.line.s * 0.62);
    if (!o) return false;
    o.vr += rand(6, 9) * (Math.random() < 0.5 ? 1 : -1); o.hop = 1; call(o.page, 0.8); audio.boing(); fx.stars(o.x, o.y, 6, 40 * world.L.u); return true;
  }

  /* ---- it comes alive ---- */

  async function wake() {
    if (state !== 'color' || !sheet.ops.length) return;
    const mine = visit, svg = sheet.snapshot(Date.now().toString(36));
    enter('wake'); wish = null; sheet.want(null);
    savePicture(svg, page.name, page.id);
    delete drafts[page.id]; writeDrafts(drafts); onPage(page);
    recordOutcome(true, page.id);
    audio.whoosh(); audio.strain(4);
    const seen = sheet.box, made = await cutOut(svg, seen, Math.min(1100, at.s * world.dpr * 1.05)).catch(() => null);
    if (!alive || mine !== visit) { drop(made); return; }
    if (!made) { open(following(page)); return; }
    drop(cut); cut = made; cut.page = page; cut.colors = sheet.colors().length ? sheet.colors() : RAINBOW;
    paper.classList.add('away'); t = 0;
    scene.grow = { x: at.x, y: at.y, r: at.s * 0.3, v: 0 };
    audio.boom(); audio.tada(); world.shake(15); celebrate.big({ quick: false });
    spray(at.x, at.y, cut.colors, 46, 1.7, 160); call(page, 1);
    friends.forEach(o => { o.vr += rand(-9, 9); o.hop = 1; });
  }
  // The scene has turned to color and the picture is in the air.
  function awake() {
    const kind = asked.act || (world.quiet ? 'sway' : page.person ? gentle() : acts());
    asked.act = null; enter('act'); music();
    act = createAct(kind, world, { cut, page, colors: cut.colors, call: (v, r) => call(page, v, r), at: { x: at.x, y: at.y, s: at.s * 0.96 }, crayon: () => { const b = chosen(), r = b.getBoundingClientRect(), o = root.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, el: b, color: baseOf(color) }; }, view: v => { view = v; } });
    root.dataset.act = kind;
  }
  function stopAct() { hush(); if (act && act.stop) act.stop(); act = null; view = 0; delete root.dataset.act; }
  // Up to the line, where it is hung with two pegs.
  function goHome() {
    const from = act.exit || { x: world.w / 2, y: world.L.floor * 0.5, s: at.s * 0.6, rot: 0 };
    stopAct(); enter('hang');
    const i = friends.length, x = world.w * world.L.line.xs[i];
    hang = { from, x, y: lineAt(world.L, x) + world.L.line.s * 0.5, s: world.L.line.s }; audio.whoosh();
  }
  function hung() {
    friends.push({ cut, page, x: hang.x, y: hang.y, r: 0.5, vr: 0, hop: 0, art: cut.little });
    if (cut.canvas.close) cut.canvas.close(); cut.canvas = cut.little; cut = null; hang = null;
    audio.clack(friends.length * 2); audio.chime();
    root.dataset.friends = friends.length;
    if (friends.length < LINE && !asked.party) { open(following(page)); return; }
    asked.party = false; startParty();
  }
  async function startParty() {
    const mine = ++visit;
    enter('party'); sheet.clear(); paper.classList.add('away'); if (scene) scene.bright = true;
    const guests = friends.map(o => ({ cut: o.cut, page: o.page, x: o.x, y: o.y })), old = savedPictures().slice(0, -guests.length || undefined).reverse(), seen = new Set(guests.map(q => q.page.id));
    friends = []; root.dataset.friends = 0;
    party = createParty(world, guests, { call });
    for (const o of old) {
      if (party.size() >= 9) break;
      if (o.id && seen.has(o.id)) continue;
      const p = PAGES.find(q => q.id === o.id) || PAGES.find(q => q.name === o.name) || { id: 'someone', name: o.name };
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      const c = await reach(o.svg).then(b => cutOut(o.svg, b, 380)).catch(() => null);
      if (!alive || mine !== visit || !party) { drop(c); return; }
      if (c) { c.colors = RAINBOW; const s = soundOf(p); if (s) audio.load(`coloring:${p.id}`, s); party.join({ cut: c, page: p }); }
    }
  }

  /* ---- fingers ---- */

  const spot = ev => { const r = root.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  function down(ev) {
    if (ev.target.closest && ev.target.closest('button')) return;
    ev.preventDefault();
    const [x, y] = spot(ev), { u } = world.L, f = { x, y, x0: x, y0: y, dx: 0, dy: 0, last: null };
    fingers.set(ev.pointerId, f); patience = 0;
    if (state === 'party' && party) { party.down(f); return; }
    if (state === 'act' && act) { if (act.down(f) === false) puddle(x, y); return; }
    if (state !== 'color') { puddle(x, y); return; }
    const name = sheet.hit(ev.clientX, ev.clientY, 15 * u);
    if (name) { f.last = name; dye(name, x, y); return; }
    f.rubs = true;
    if (touchFriend(x, y)) return;
    rub(x, y, x, y, 44 * u); audio.shimmer(420 + rand(0, 400)); spray(x, y, baseOf(color), 7, 0.6); fx.stars(x, y, 4, 36 * u); pose.vsq += 1.6; band.play('xylo', 72 + pick([0, 4, 7, 12, 16]), { vol: 0.7 });
  }
  // A touch nothing else had an answer for.
  function puddle(x, y) { audio.splat(); spray(x, y, baseOf(color), 12, 0.9); fx.burst(x, y, baseOf(color), 34 * world.L.u, 8); if (scene && !scene.bright) rub(x, y, x, y, 40 * world.L.u); }
  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    const [x, y] = spot(ev), { u } = world.L;
    f.dx = x - f.x; f.dy = y - f.y; const x0 = f.x, y0 = f.y; f.x = x; f.y = y;
    if (Math.hypot(f.dx, f.dy) < 0.5) return;
    patience = 0;
    if (state === 'party' && party) { party.move(f); return; }
    if (state === 'act' && act) { act.move(f); return; }
    if (state !== 'color') return;
    if (f.rubs) { rub(x0, y0, x, y, 40 * u); world.pulse('rub', 0.13, () => { audio.shimmer(380 + (1 - y / world.h) * 700); spray(x, y, baseOf(color), 2, 0.5); }); }
    // Sliding over the lines fills what is still white; only a tap changes a color.
    const name = sheet.hit(ev.clientX, ev.clientY);
    if (name && name !== f.last) { f.last = name; if (!sheet.colorOf(name) && (!f.rubs || Math.hypot(x - f.x0, y - f.y0) > 40 * u)) dye(name, x, y); }
  }
  function lift(ev) {
    const f = fingers.get(ev.pointerId); fingers.delete(ev.pointerId);
    if (!f) return;
    if (state === 'party' && party) party.up(f); else if (state === 'act' && act) act.up(f);
  }
  root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move);
  for (const e of ['pointerup', 'pointercancel']) root.addEventListener(e, lift);
  // A press that starts on the star or the arrow; a click would be too late for small fingers.
  const press = (b, fn) => { b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); if (!b.disabled) fn(); }); b.addEventListener('keydown', ev => { if (!b.disabled && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); fn(); } }); };
  press(done, wake);
  press(undo, () => {
    const name = sheet.undo(root.getBoundingClientRect().left + at.x, root.getBoundingClientRect().top + at.y); patience = 0;
    if (name) { keep(); audio.unstick(); audio.pluck(); pose.vsq += 4; }
  });

  function wipeMess() { mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, mess.width, mess.height); messy = 0; }
  function help() {
    if (state === 'color') {
      if (sheet.share() === 1) { wake(); return; }
      const next = sheet.blank()[0]; pose.vy = -260 * world.L.u; audio.boing(); jump(chosen());
      if (next && !wish) { sheet.want(next); world.after(1700, () => { if (!wish) sheet.want(null); }); }
    } else if (state === 'act' && act) act.help(); else if (state === 'party' && party) party.help();
  }

  /* ---- every frame ---- */

  function update(dt) {
    world.time += dt; t += dt; band.tick(); sheet.update(dt);
    if (!paused) patience += dt;
    if (turn < 1) { turn = Math.min(1, turn + dt / 0.6); if (turn === 1) { toss(leaving); leaving = null; } }
    const { u } = world.L;
    if (scene && scene.grow) { const o = scene.grow; o.v += dt * (world.quiet ? 700 : 2600) * u; o.r += o.v * dt; if (o.r > Math.hypot(world.w, world.h)) { scene.grow = null; scene.bright = true; } }
    pose.in = Math.min(1, pose.in + dt * 3);
    pose.vsq += (-210 * pose.sq - 11 * pose.vsq) * dt; pose.sq = clamp(pose.sq + pose.vsq * dt, -0.3, 0.3);
    pose.vy += 1500 * u * dt; pose.y += pose.vy * dt; if (pose.y > 0) { if (pose.vy > 220 * u) { pose.vsq -= pose.vy / (150 * u); audio.footstep(); } pose.y = 0; pose.vy = 0; }
    jolly = Math.max(0, jolly - dt);
    if (state === 'color') {
      const share = sheet.share(), calm = world.quiet ? 0.25 : 1;
      // The more color it has, the harder it is to stand still.
      pose.rot = Math.sin(world.time * (2 + share * 3)) * (0.006 + share * 0.022) * calm + (share === 1 ? Math.sin(world.time * 34) * 0.008 * calm : 0);
      // Never while somebody is aiming at a small part.
      if (share > 0.45 && !world.quiet && (share === 1 || patience > 1.8)) world.pulse('hop', share === 1 ? 1.5 : 4.2, () => { if (pose.y === 0) { pose.vy = -(120 + share * 170) * u; } });
      paper.style.transform = `translate3d(0,${pose.y.toFixed(1)}px,0) rotate(${pose.rot.toFixed(4)}rad) scale(${((1 - pose.sq * 0.5) * (0.6 + 0.4 * ease(pose.in))).toFixed(4)},${((1 + pose.sq) * (0.6 + 0.4 * ease(pose.in))).toFixed(4)})`;
      if (patience > (share === 1 ? 4.5 : 7)) { patience = 0; help(); }
      if (wish) { wish.t += dt; if (wish.gone) { wish.gone += dt * 3; if (wish.gone > 1) wish = null; } }
    }
    if (state === 'wake' && cut && t > (world.quiet ? 1.6 : 0.95)) awake();
    if (state === 'act') { act.update(dt); root.dataset.step = act.look().state; if (patience > 5) { patience = 0; act.help(); } if (act.done) goHome(); }
    if (state === 'hang' && t > 0.75) hung();
    if (state === 'party' && party) { party.update(dt); if (patience > 6) { patience = 0; party.help(); } if (party.done) { party.stop(); open(following(page)); } }
    for (const o of friends) { o.vr += (-60 * o.r - 1.7 * o.vr) * dt; o.r = clamp(o.r + o.vr * dt, -1.2, 1.2); o.hop = Math.max(0, o.hop - dt * 2); }
    for (const o of drops) { o.t += dt; o.vy += 1300 * u * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
    drops = drops.filter(o => o.y < world.h + 30 && o.t < 2.2);
    if (state === 'color' || state === 'load' || (state === 'party' && t < 0.8)) { messy = Math.max(0, messy - dt * 2); if (messy === 0 && state === 'party') wipeMess(); }
    sparks.update(dt); jolt *= Math.exp(-7 * dt);
  }

  function drawWorld(s, x) {
    const { w, h } = world;
    if (view > 0) { bg.fillStyle = TOP[s.id]; bg.fillRect(0, 0, w, h); }
    const y = view;
    if (s.bright) { bg.drawImage(s.full, x, y, w, h); return; }
    bg.drawImage(s.line, x, y, w, h); if (s.rubbed) bg.drawImage(s.rub, x, y, w, h);
    if (s.grow) {
      const o = s.grow; bg.save(); bg.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, r = o.r * (1 + 0.05 * Math.sin(a * 9 + world.time * 8) + 0.03 * Math.sin(a * 17)); bg.lineTo(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r); }
      const edge = new Path2D(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, r = o.r * (1 + 0.05 * Math.sin(a * 9 + world.time * 8) + 0.03 * Math.sin(a * 17)); edge.lineTo(o.x + Math.cos(a) * r, o.y + Math.sin(a) * r); }
      bg.clip(); bg.drawImage(s.full, x, y, w, h); bg.restore();
      RAINBOW.forEach((c, i) => { bg.strokeStyle = c; bg.lineWidth = 15 * world.L.u; bg.save(); bg.translate(o.x, o.y); const k = Math.max(0.01, 1 - i * 14 * world.L.u / o.r); bg.scale(k, k); bg.translate(-o.x, -o.y); bg.stroke(edge); bg.restore(); });
    }
  }
  function drawLine() {
    const { L, w } = world, { u } = L, y = lineAt;
    if (!friends.length && !hang) return;
    bg.strokeStyle = scene && (scene.bright || scene.grow) ? '#fff6dc' : '#8a7fae'; bg.lineWidth = 3 * u; bg.beginPath(); for (let i = 0; i <= 20; i++) bg.lineTo(i / 20 * w, y(L, i / 20 * w)); bg.stroke();
    for (const o of friends) {
      const top = y(L, o.x), s = L.line.s; bg.save(); bg.translate(o.x, top - Math.sin(o.hop * 3.14) * 12 * u); bg.rotate(o.r);
      drawCut(bg, o.cut, 0, s * o.cut.fy * 0.5 - 2 * u, s, { lift: 4 * u, sy: 1 + Math.sin(world.time * 3 + o.x) * 0.012 });
      for (const k of [-1, 1]) { bg.fillStyle = '#ffc94a'; bg.strokeStyle = INK; bg.lineWidth = 1.8 * u; bg.beginPath(); bg.roundRect(k * s * o.cut.fx * 0.2 - 3.5 * u, -7 * u, 7 * u, 19 * u, 2 * u); bg.fill(); bg.stroke(); }
      bg.restore();
    }
  }
  function drawWish() {
    const { L: { u, page: p } } = world, k = Math.min(1, wish.t * 4) * (wish.gone ? 1 + wish.gone * 0.6 : 1), r = 33 * u * k, a = wish.gone ? 1 - wish.gone : 1;
    const x = Math.min(p.x1 - 40 * u, at.x + at.w * 0.38), y = Math.max(p.y0 + 44 * u, at.y - at.h / 2 + 4 * u) + Math.sin(world.time * 2.4) * 4 * u + pose.y;
    g.save(); g.globalAlpha = Math.max(0, a); g.strokeStyle = INK; g.lineWidth = 3 * u; g.fillStyle = '#ffffff';
    for (const [dx, dy, q] of [[-0.95, 1.28, 0.13], [-0.68, 0.98, 0.21]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, q * r, 0, 6.3); g.fill(); g.stroke(); }
    g.beginPath(); for (let i = 0; i < 9; i++) { const b = i / 9 * 6.283; g.moveTo(x + Math.cos(b) * r * 0.8 + r * 0.38, y + Math.sin(b) * r * 0.72); g.arc(x + Math.cos(b) * r * 0.8, y + Math.sin(b) * r * 0.72, r * 0.38, 0, 6.3); } g.stroke(); g.fill(); g.beginPath(); g.arc(x, y, r * 0.9, 0, 6.3); g.fill();
    const wet = baseOf(wish.color), list = isMagic(wish.color) ? RAINBOW : [wet];
    list.forEach((c, i) => { g.fillStyle = c; g.beginPath(); for (let j = 0; j <= 40; j++) { const b = j / 40 * 6.283, q = r * (0.62 - i * 0.1) * (1 + 0.14 * Math.sin(b * 5 + 1)); g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.fill(); if (!i) { g.lineWidth = 2.6 * u; g.stroke(); } });
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(x - r * 0.24, y - r * 0.28, r * 0.15, r * 0.09, -0.6, 0, 6.3); g.fill(); g.restore();
  }
  function draw() {
    const { w, h, dpr } = world, sx = jolt > 0.4 ? Math.sin(world.time * 71) * jolt * 0.5 : 0, sy = jolt > 0.4 ? Math.cos(world.time * 57) * jolt * 0.5 : 0;
    bg.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.translate(sx, sy);
    if (!scene) { bg.fillStyle = '#fffdf8'; bg.fillRect(-20, -20, w + 40, h + 40); return; }
    if (turn < 1) {
      const x = (1 - ease(turn)) * w * 1.08; bg.save(); if (leaving) drawWorld(leaving, 0); bg.fillStyle = 'rgba(43,37,80,.22)'; bg.fillRect(x - 16 * world.L.u, 0, w, h); drawWorld(scene, x); bg.restore();
    } else drawWorld(scene, 0);
    if (state !== 'party') drawLine();
    if (messy > 0.01) { g.save(); g.globalAlpha = messy; g.drawImage(mess, 0, 0, w, h); g.restore(); }
    if (state === 'wake' && cut) {
      const k = Math.min(1, t / 0.95), up = Math.sin(k * 3.14) * at.h * (world.quiet ? 0.05 : 0.2); drawCut(g, cut, at.x, at.y - up, at.s * 1.04, { rot: world.quiet ? 0 : Math.sin(k * 9) * 0.12 * (1 - k), sx: 1 + Math.sin(k * 22) * 0.1 * (1 - k), sy: 1 - Math.sin(k * 22) * 0.12 * (1 - k), lift: 6 + up * 0.4 });
    }
    if (party) party.light(g);
    sparks.drawSmoke(g);
    if (act) act.draw(g);
    if (hang) { const k = ease(Math.min(1, t / 0.75)), a = hang.from; drawCut(g, cut, mix(a.x, hang.x, k), mix(a.y, hang.y, k) - Math.sin(k * 3.14) * h * 0.06, mix(a.s, hang.s, k), { rot: mix(a.rot || 0, (a.rot || 0) + 6.283, k), lift: 8 * (1 - k) }); }
    if (party) party.draw(g);
    if (wish && state === 'color') drawWish();
    for (const o of drops) { g.fillStyle = o.col; g.beginPath(); g.ellipse(o.x, o.y, o.r, o.r * 1.15, 0, 0, 6.3); g.fill(); }
    sparks.drawSparks(g);
  }
  let last = performance.now(), frame = 0;
  function tick(now) {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
    if (!paused) update(dt); else { sheet.update(dt); band.tick(); }
    draw();
  }

  let resizing = 0;
  function resized() { clearTimeout(resizing); resizing = setTimeout(() => { if (!alive || !outgrown() || !page) return; const id = scene && scene.id; if (state === 'color') keep(); size(); fx.resize(); if (state === 'party' || state === 'act' || state === 'hang' || state === 'wake') page = following(page); friends.forEach((o, i) => { o.x = world.w * world.L.line.xs[i]; o.y = lineAt(world.L, o.x) + world.L.line.s * 0.5; }); drop(cut); cut = null; open(page, { id }); }, 180); }
  const watch = new ResizeObserver(() => { if (outgrown()) resized(); });
  size(); watch.observe(stage); mark();
  const start = pagesFor(category).find(p => p.id === lastPage() && drafts[p.id]) || pagesFor(category)[0];
  open(start);
  frame = requestAnimationFrame(tick);
  setReprompt(() => { if (patience > 4 && !paused) help(); });

  const self = {
    root, drafts,
    get page() { return page; },
    get category() { return category; },
    setCategory(id) { category = id; saveCategory(id); if (!pagesFor(id).includes(page)) self.go(pagesFor(id)[0]); },
    // Another page. What was colored on this one waits.
    go(next) { if (next !== page || state !== 'color') { drop(cut); cut = null; open(next); } },
    pause(on) { paused = on; patience = 0; band.volume(on ? 0 : song ? 0.7 : 1, 0.15); },
    stop() {
      alive = false; visit++; stopAct(); if (party) party.stop(); band.stop();
      cancelAnimationFrame(frame); clearTimeout(resizing); watch.disconnect(); timers.forEach(clearTimeout); timers.clear();
      toss(scene); toss(leaving); drop(cut); friends.forEach(o => drop(o.cut)); sheet.clear(); fx.stop(); root.remove();
    },
  };
  // For the browser tests: what is on the screen, and a way to choose it.
  root.look = () => ({ state, level, page: page && page.id, world: scene && scene.id, share: sheet.share(), ops: sheet.ops.length, blank: sheet.blank(), color, at, friends: friends.length, rubbed: !!scene && scene.rubbed, bright: !!scene && scene.bright, wish: wish && { color: wish.color, part: wish.part }, act: act ? { kind: root.dataset.act, ...act.look() } : null, party: party ? party.look() : null, floor: world.L.floor });
  root.play = ({ page: id, world: w, act: kind, level: hard, party: feast } = {}) => { Object.assign(asked, { act: kind, level: hard, party: feast }); drop(cut); cut = null; open(PAGES.find(p => p.id === id) || page, { id: w || null }); };
  // Colors every part that is still white and wakes the picture.
  root.skip = () => { sheet.blank().forEach((n, i) => sheet.fill(n, PALETTE[[4, 3, 8, 2, 9, 1, 0, 6][i % 8]].color, 0, 0, true)); keep(); wake(); };
  return self;
}
