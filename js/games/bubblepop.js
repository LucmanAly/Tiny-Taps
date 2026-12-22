// Bubble Pop: a reef full of bubbles and one very hungry shark.
//
// Every bubble a finger pops shoots a pearl into the shark's snapping jaws.
// The shark swells up like a balloon until it lets go: a long raspberry and a
// wild flight around the screen that pops everything in its way. Four sharks
// later the whole family parades through a storm of bubbles, and the light in
// the sea changes.
//
// Level 1: every bubble is delicious and names its color. Level 2: the shark
// only likes its own color (it *is* the color it wants) or one size, and
// spits anything else back out with a "pthh". Level 3: more colors, and two
// sharks at once. Touching open water blows a bubble; holding on makes it
// grow until it goes boom. Fingers can swipe, and all of them count.

import { crossfade, drawing } from '../engine/storybook.js';
import { createFx } from '../engine/fx.js';
import { quietMotion } from '../engine/calm.js';
import { cycler, pick, pickN, randFloat, shuffle } from '../engine/rand.js';
import { animal } from '../data/animals.js';
import { FLOOR, MOODS, reef } from './bubblepop/art.js';
import { bubbleAt, drawBubble, makeBubble, moveBubbles, sprite } from './bubblepop/bubbles.js';
import { COLORS, COLOR_IDS, EATERS, FAMILY, FRIENDS, eater as eaterNamed } from './bubblepop/cast.js';
import { createEater } from './bubblepop/eater.js';
import { makePuppet } from './bubblepop/puppet.js';
import { createSealife, picture } from './bubblepop/sealife.js';

const PLAN = {
  1: ['feast'],
  2: ['color', 'size', 'color', 'feast'],
  3: ['color', 'two', 'size', 'color'],
};
const NEED = { feast: 8, color: 7, size: 6, two: 5 };
const OTHERS = { 1: 6, 2: 2, 3: 4 };      // how many other colors float about
const SHARKS_TO_A_PARTY = 4;
const PLENTY = 9;                          // bubbles on screen
// The parade's own little tune, in steps of the music-box scale, and its beat.
const TUNE = [0, 2, 4, 2, 5, 4, 2, null, 1, 3, 5, 3, 6, 5, 3, null, 2, 4, 7, 4, 6, 5, 4, 2, 3, 1, 2, 4, 0, null, 0, null];

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="bpIcon"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath>
    <linearGradient id="bpSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fe5ee"/><stop offset="1" stop-color="#2a9fcb"/></linearGradient></defs>
  <g clip-path="url(#bpIcon)">
    <rect x="8" y="8" width="84" height="84" fill="url(#bpSea)"/>
    <image href="assets/animal-art/baby-shark.webp" x="25" y="26" width="72" height="72"/>
    <g stroke="#fff" stroke-width="2.4"><circle cx="26" cy="31" r="13" fill="#ff6fae"/><circle cx="53" cy="22" r="9" fill="#ffd21f"/><circle cx="20" cy="66" r="8" fill="#2f6bf0"/><circle cx="76" cy="24" r="6" fill="#38b148"/></g>
    <g fill="#fff"><ellipse cx="21" cy="25" rx="4" ry="2.5" transform="rotate(-35 21 25)"/><ellipse cx="50" cy="18" rx="3" ry="1.8" transform="rotate(-35 50 18)"/><ellipse cx="17" cy="62" rx="2.4" ry="1.5" transform="rotate(-35 17 62)"/></g>
  </g>
</svg>`;

function start(ctx) {
  const { stage, audio, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'bp';
  stage.appendChild(root);

  let alive = true;
  const timers = new Set();
  const later = (ms, fn) => {
    const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
    timers.add(id);
  };

  let w = stage.clientWidth, h = stage.clientHeight;
  let moodAt = Math.floor(Math.random() * MOODS.length);
  let scene = drawing(reef(w, h, MOODS[moodAt]), w, 'bp-scene');
  const canvas = document.createElement('canvas');
  canvas.className = 'bp-play';
  root.append(scene, canvas);
  const g = canvas.getContext('2d');
  const fx = createFx(root);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Everything the sharks and the sea life need to know.
  const sea = {
    w, h, floor: h * FLOOR, R: 40, mood: MOODS[moodAt], quiet: quietMotion(), time: 0, idle: 0,
    bubbles: [], pearls: [], eaters: [], audio, fx, later,
    shake(n) { if (!sea.quiet) jolt = Math.max(jolt, n); },
    nearestWanted(e) {
      let best = null, least = Infinity;
      for (const b of sea.bubbles) {
        const d = Math.hypot(b.x - e.x, b.y - e.y);
        if (d < least && b.y > b.r && b.y < sea.h && likes(e, b)) { least = d; best = b; }
      }
      return best;
    },
    // A bubble thrown into the sea by somebody (the chest, the crab, a whale).
    launch(x, y, vx, vy) { if (sea.bubbles.length < 40) sea.bubbles.push(newBubble({ x, y, vx, vy })); },
    onEat, onSpit, onFull, onWhizz, onGone,
    whizzPop: b => pop(b, 'whizz'),
  };
  const life = createSealife(sea);

  function measure() {
    w = sea.w = stage.clientWidth;
    h = sea.h = stage.clientHeight;
    sea.floor = h * FLOOR;
    sea.R = Math.sqrt(w * h) * 0.086;
    sea.S = Math.min(w * 0.68, h * 0.76, 600);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    life.place();
  }
  measure();

  /* ---- sounds and words ---- */

  for (const word of [...COLOR_IDS, 'big', 'little']) audio.load(`word:${word}`, `assets/audio/animals/${word}.mp3`);
  for (const { id } of FRIENDS) { const a = animal(id); if (a && a.sound) audio.load(`animal:${id}`, a.sound); }
  let lastWord = -9;
  // One recorded word: a color, "big" or "little". Never a sentence.
  function say(word, gap = 1.5) {
    if (sea.time - lastWord < gap) return;
    lastWord = sea.time;
    audio.playVoice(`word:${word}`, { channel: 'word' });
  }
  let combo = 0, lastPop = -9;
  function popSound() {
    combo = sea.time - lastPop < 1.1 ? combo + 1 : 0;
    lastPop = sea.time;
    audio.pop();
    audio.bell(combo);
    if (combo === 7) { audio.sparkle(); fx.stars(w / 2, h * 0.4, 14, w * 0.4); }
  }

  /* ---- who wants what ---- */

  let mode = 'feast', others = [], level = 1;
  let party = null;
  const word = e => e.want.size || e.color;
  const likes = (e, b) => b.kind === 'plain'
    && (!e.want.color || e.want.color === b.color) && (!e.want.size || e.want.size === sizeOf(b));
  const sizeOf = b => b.r > sea.R * 1.06 ? 'big' : 'little';
  const hungryOnes = () => sea.eaters.filter(e => e.state === 'hungry' && e.promised < e.need);

  /* ---- making bubbles ---- */

  const nextFriend = cycler(FRIENDS);
  const friendPictures = new Map(FRIENDS.map(f => [f.id, picture(f.art)]));
  let sinceFriend = 2, sinceRainbow = 0;       // pops since the last special one

  function newBubble(o = {}) {
    const R = sea.R, want = hungryOnes(), b = { r: R * randFloat(0.86, 1.2), rise: h * randFloat(0.05, 0.08) * (1 + level * 0.12), color: pick(COLOR_IDS), ...o };
    if (o.color || o.kind) return makeBubble(b);
    const e = want.length ? pick(want) : null;
    if (party) b.r *= 0.82;
    if (party || !e) return makeBubble(b);
    const ready = sea.bubbles.filter(x => likes(e, x)).length;
    const good = ready < 3 || Math.random() < 0.46;
    if (e.want.size) {
      b.color = e.color;
      const size = good ? e.want.size : e.want.size === 'big' ? 'little' : 'big';
      b.r = R * (size === 'big' ? randFloat(1.38, 1.52) : randFloat(0.64, 0.7));
    } else {
      b.color = good ? e.color : pick(others.length ? others : COLOR_IDS);
    }
    return makeBubble(b);
  }

  function rise() {
    const R = sea.R, has = kind => sea.bubbles.some(b => b.kind === kind);
    let o = {};
    if (sinceFriend > 6 && !has('friend')) {
      const f = nextFriend();
      sinceFriend = 0;
      o = { kind: 'friend', friend: f.id, img: friendPictures.get(f.id), r: R * 1.35 };
    } else if (sinceRainbow > 9 && !has('rainbow')) {
      sinceRainbow = 0;
      o = { kind: 'rainbow', r: R * 1.3 };
    }
    const b = newBubble(o);
    b.x = randFloat(b.r, w - b.r);
    b.y = h + b.r;
    b.vy = -h * (sea.bubbles.length < 4 || party ? 0.9 : 0.25);
    b.born = 1;
    sea.bubbles.push(b);
  }

  /* ---- popping ---- */

  function pop(b, how) {
    const at = sea.bubbles.indexOf(b);
    if (at < 0) return;
    sea.bubbles.splice(at, 1);
    popSound();
    const shade = b.kind === 'plain' ? COLORS[b.color][1] : '#dff6ff';
    fx.burst(b.x, b.y, shade, b.r, how === 'whizz' ? 6 : 10);
    sinceFriend++; sinceRainbow++;
    if (b.kind === 'friend') { life.free(b, () => cry(b.friend)); fx.stars(b.x, b.y, 8, b.r); return; }
    if (b.kind === 'rainbow') { chain(b); return; }   // even when a shark hits it
    root.dataset.pops = Number(root.dataset.pops || 0) + 1;
    if (how === 'whizz') return;
    feed(b, how);
  }

  // The pearl goes to whoever likes it. If nobody does, a tapped one is tried
  // anyway (and comes flying back); a swipe never bothers the shark with it.
  function feed(b, how) {
    const open = hungryOnes(), sure = how === 'chain';
    const near = list => list.sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
    const to = near(open.filter(e => sure || likes(e, b)));
    const spitter = !to && how === 'tap' ? near(open) : null;
    if (to || spitter) {
      if (to) to.promised++;
      sea.pearls.push({ x: b.x, y: b.y, r: Math.min(sea.R * 0.62, b.r * 0.6), color: b.color, size: sizeOf(b), ok: !!to, to: to || spitter, age: 0, vx: randFloat(-90, 90), vy: randFloat(-150, -30) });
    } else {
      fx.stars(b.x, b.y, 4, b.r * 0.8);
    }
    say(open.some(e => e.want.size) ? sizeOf(b) : b.color, how === 'tap' ? 1.3 : 2.2);
  }

  // A rainbow bubble sets off every other bubble, one after the other.
  function chain(from) {
    audio.shimmer(880);
    sea.shake(5);
    fx.stars(from.x, from.y, 16, sea.R * 3);
    const all = sea.bubbles.filter(b => !b.held && b.y < h + b.r * 0.4).sort((p, q) => Math.hypot(p.x - from.x, p.y - from.y) - Math.hypot(q.x - from.x, q.y - from.y));
    all.forEach((b, i) => { b.doomed = true; b.wobble = 1; later(90 + i * 75, () => pop(b, 'chain')); });
  }

  function cry(id) {
    if (audio.hasBuffer(`animal:${id}`)) audio.play(`animal:${id}`, { maxDuration: 1.6 });
    else pick([audio.giggle, audio.squeak, audio.greet])();
  }

  /* ---- what the shark does ---- */

  function onEat(e, p) {
    audio.chomp();
    const m = e.mouth();
    fx.crumbs(m.x, m.y, COLORS[p.color][1], 9);
    if (e.fed % 3 === 0) fx.hearts(e.x, e.y - e.size * 0.25, 2);
    root.dataset.fed = Number(root.dataset.fed || 0) + 1;
  }

  function onSpit(e, p) {
    audio.raspberry(0.38, 0.17);
    const m = e.mouth(), away = -e.faceTo;
    fx.splash(m.x, m.y, 9, 0.5);
    sea.bubbles.push(makeBubble({ x: m.x + away * 20, y: m.y, r: p.size === 'big' ? sea.R * 1.5 : sea.R * 0.8, color: p.color, vx: away * w * 1.1, vy: -h * 0.45, rise: h * 0.07, wobble: 1 }));
    root.dataset.spat = Number(root.dataset.spat || 0) + 1;
  }

  function onFull() { audio.thud(); root.dataset.state = 'full'; }

  function onWhizz(e) {
    root.dataset.state = 'whizz';
    root.dataset.whizz = Number(root.dataset.whizz || 0) + 1;
    audio.raspberry(sea.quiet ? 1.2 : 2.7, 0.17);
    sea.shake(9);
    const box = canvas.getBoundingClientRect();
    celebrate.small(box.left + e.x, box.top + e.y, { count: 34 });
    recordOutcome(e.misses * 2 < e.need, e.want.size ? `size:${e.want.size}` : `${e.want.color ? 'color' : 'pop'}:${e.color}`);
  }

  function onGone(e) {
    fx.hearts(e.x, e.y, 5);
    if (sea.eaters.some(o => o !== e && !['leave', 'gone'].includes(o.state))) { root.dataset.state = 'hungry'; return; }
    eaten++;
    later(500, eaten % SHARKS_TO_A_PARTY ? nextRound : startParty);
  }

  /* ---- rounds ---- */

  const puppets = new Map();
  const puppet = def => {
    if (!puppets.has(def.id)) puppets.set(def.id, makePuppet(def, sea.S * dpr * 1.1));
    return puppets.get(def.id);
  };
  const nextGuest = cycler(EATERS);
  let turn = 0, eaten = 0;

  async function nextRound() {
    const now = difficulty();
    if (now !== level) { level = now; turn = 0; }
    mode = PLAN[level][turn++ % PLAN[level].length];
    let guests;
    if (mode === 'size') guests = [Math.random() < 0.5 ? { def: eaterNamed('daddy-shark'), want: { size: 'big' }, scale: 1.12 } : { def: eaterNamed('baby-shark'), want: { size: 'little' }, scale: 0.72 }];
    else if (mode === 'two') {
      const a = nextGuest(); let b = nextGuest();
      while (b.color === a.color) b = nextGuest();
      guests = [a, b].map(def => ({ def, want: { color: def.color }, scale: 0.78 }));
    } else {
      const def = nextGuest();
      guests = [{ def, want: mode === 'color' ? { color: def.color } : {}, scale: 1 }];
    }
    const taken = guests.map(x => x.def.color);
    others = pickN(shuffle(COLOR_IDS.filter(c => !taken.includes(c))), OTHERS[level]);
    const ready = await Promise.all(guests.map(x => puppet(x.def)));
    if (!alive) return;
    if (ready.some(p => !p)) { later(400, nextRound); return; }
    sea.pearls = [];
    sea.eaters = guests.map((x, i) => createEater(sea, ready[i], {
      size: sea.S * x.def.size * x.scale, want: x.want, need: NEED[mode], side: i ? -1 : pick([1, -1]) * (guests.length > 1 ? 1 : 1), lane: guests.length > 1 ? (i ? 0.58 : 0.3) : 0.42,
    }));
    if (guests.length > 1) sea.eaters[0].x = w + sea.S;
    // Bubbles left from the last round join in: a new color needs its food.
    // For a size round they all puff up or shrink, so big and little are clear.
    for (const b of sea.bubbles) {
      if (b.kind !== 'plain' || b.held || mode === 'feast') continue;
      if (mode === 'size') { b.color = guests[0].def.color; b.size = sea.R * (Math.random() < 0.4 ? 1.45 : 0.67); b.wobble = 1; }
      else if (Math.random() < 0.4) { b.color = pick(taken); b.wobble = 1; }
    }
    root.dataset.round = mode;
    root.dataset.level = level;
    root.dataset.state = 'hungry';
    audio.whoosh();
    guests.forEach((x, i) => later(450 + i * 900, () => { lastWord = -9; say(x.want.size || x.def.color); }));
    if (eaten % 2 === 0) later(eaten % SHARKS_TO_A_PARTY ? 2500 : 6500, life.callWhale);
  }

  /* ---- the party ---- */

  async function startParty() {
    const ready = await Promise.all(FAMILY.map(puppet));
    if (!alive) return;
    const size = Math.min(sea.S * 0.86, h * 0.5), gap = size * 0.86;
    sea.pearls = [];
    sea.eaters = ready.filter(Boolean).map((p, i) => {
      const e = createEater(sea, p, { size: size * p.def.size });
      e.state = 'parade';
      e.at = i * gap;
      return e;
    });
    party = { t: 0, beat: -1, gap, speed: (w + gap * 5.4) / 9.5 };
    root.dataset.state = 'party';
    root.dataset.party = Number(root.dataset.party || 0) + 1;
    celebrate.big();
  }

  function dance(dt) {
    party.t += dt;
    const beat = Math.floor(party.t / 0.27), hop = Math.abs(Math.sin(party.t / 0.27 * Math.PI / 2));
    if (beat !== party.beat) {
      party.beat = beat;
      const step = TUNE[beat % TUNE.length];
      if (step !== null && party.t > 0.9) audio.bell(step);
      if (!(beat % 2)) audio.footstep();
    }
    sea.eaters.forEach((e, i) => {
      e.x = w + party.gap * 0.6 + e.at - party.t * party.speed;
      e.y = h * 0.42 + Math.sin(party.t * 2.3 - i * 0.8) * h * 0.13 - hop * h * 0.025;
      e.rot = Math.cos(party.t * 2.3 - i * 0.8) * 0.16;
      e.open = (beat + i) % 2 ? 0.9 : 0.1;
      // The parade eats its way through the storm.
      const m = e.mouth();
      for (const b of [...sea.bubbles]) if (!b.held && b.born > 0.4 && Math.hypot(b.x - m.x, b.y - m.y) < b.r + e.size * 0.07) { pop(b, 'whizz'); audio.chomp(); e.squash = 1; }
    });
    if (sea.eaters.length && sea.eaters[sea.eaters.length - 1].x > -party.gap) return;
    party = null;
    sea.eaters = [];
    moodAt = (moodAt + 1) % MOODS.length;
    sea.mood = MOODS[moodAt];
    root.dataset.mood = sea.mood;
    scene = crossfade(scene, reef(w, h, sea.mood), w, 'bp-scene');
    nextRound();
  }

  /* ---- fingers ---- */

  const fingers = new Map();

  function blow(x, y) {
    if (sea.bubbles.length > 44) { fx.bubbles(x, y, 4, 14); audio.puff(4); return null; }
    const e = pick(hungryOnes()) || null;
    const b = makeBubble({ x, y, r: sea.R * 0.34, color: e ? e.color : pick(COLOR_IDS), held: true, rise: h * 0.07 });
    b.puff = 0;
    b.step = 0;
    sea.bubbles.push(b);
    audio.puff(0);
    fx.bubbles(x, y, 2, 8);
    return b;
  }

  function letFloat(b) {
    if (!b || !b.held) return;
    b.held = false;
    b.born = 1;
    b.r = Math.max(b.r, sea.R * 0.62);
    b.vy = -h * 0.1;
    b.wobble = 1;
  }

  // Held for so long that it cannot take any more.
  function boom(b) {
    const at = sea.bubbles.indexOf(b);
    if (at >= 0) sea.bubbles.splice(at, 1);
    audio.boom();
    sea.shake(14);
    fx.burst(b.x, b.y, COLORS[b.color][1], b.r, 18);
    fx.stars(b.x, b.y, 10, b.r);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, v = Math.max(w, h) * 0.65;
      sea.bubbles.push(makeBubble({ x: b.x + Math.cos(a) * b.r * 0.6, y: b.y + Math.sin(a) * b.r * 0.6, r: sea.R * randFloat(0.68, 0.8), color: b.color, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rise: h * 0.07, born: 1, wobble: 1 }));
    }
    root.dataset.booms = Number(root.dataset.booms || 0) + 1;
  }

  const spot = ev => { const box = canvas.getBoundingClientRect(); return [ev.clientX - box.left, ev.clientY - box.top]; };

  function touchShark(x, y) {
    const e = sea.eaters.find(o => o.state !== 'gone' && o.hit(x, y, o.state === 'full' ? 1.5 : 1));
    if (!e) return false;
    if (e.state === 'full') { e.letGo(); return true; }
    e.tickle();
    audio.giggle();
    fx.hearts(x, y, 4);
    return true;
  }

  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev), f = { x, y, x0: x, y0: y, held: null, swiping: false };
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    fingers.set(ev.pointerId, f);
    sea.idle = 0;
    life.brush(x, y);
    if (party && touchShark(x, y)) return;
    const b = bubbleAt(sea.bubbles, x, y);
    if (b) { pop(b, 'tap'); return; }
    if (touchShark(x, y) || life.touch(x, y)) return;
    f.held = blow(x, y);
  }

  function move(ev) {
    const f = fingers.get(ev.pointerId);
    if (!f) return;
    const [x, y] = spot(ev);
    sea.idle = 0;
    life.brush(x, y);
    if (!f.swiping && Math.hypot(x - f.x0, y - f.y0) > 26) { f.swiping = true; letFloat(f.held); f.held = null; }
    if (f.swiping) {
      const n = Math.max(1, Math.ceil(Math.hypot(x - f.x, y - f.y) / 24));
      for (let i = 1; i <= n; i++) {
        const px = f.x + (x - f.x) * i / n, py = f.y + (y - f.y) * i / n;
        const b = bubbleAt(sea.bubbles.filter(o => o.born > 0.25), px, py, 0);
        if (b) pop(b, 'swipe');
      }
      if (Math.hypot(x - f.x, y - f.y) > 14) { fx.bubbles(x, y, 1, 9); f.x = x; f.y = y; }
      return;
    }
    f.x = x; f.y = y;
  }

  function up(ev) {
    const f = fingers.get(ev.pointerId);
    fingers.delete(ev.pointerId);
    if (f) letFloat(f.held);
  }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  function grow(b, dt) {
    const most = Math.min(sea.R * 2.9, Math.min(w, h) * 0.3);
    b.r = Math.min(most, b.r + sea.R * (b.r < sea.R * 0.62 ? 3.4 : 1.35) * dt);
    b.puff -= dt;
    if (b.puff < 0) { b.puff = 0.15; audio.puff(++b.step); }
    if (b.r > most * 0.85) b.wobble = 0.6;
    if (b.r >= most) boom(b);
  }

  /* ---- the clock ---- */

  let last = performance.now(), frame = 0, spawnIn = 0, jolt = 0, glow = 0;

  function update(dt) {
    sea.time += dt;
    sea.idle += dt;
    glow = Math.max(0, glow - dt);
    jolt *= Math.exp(-7 * dt);
    spawnIn -= dt;
    const plenty = party ? 20 : mode === 'size' ? 7 : PLENTY;
    if (spawnIn < 0 && sea.bubbles.length < plenty) { spawnIn = party ? 0.09 : sea.bubbles.length < 4 ? 0.12 : 0.4; rise(); }
    for (const b of [...sea.bubbles]) if (b.held) grow(b, dt);
    moveBubbles(sea.bubbles, dt, w);
    // Bubbles drift off a shark's face, so nobody misses the big bite.
    for (const e of sea.eaters) {
      if (e.state !== 'hungry' && e.state !== 'full') continue;
      const hx = e.x - e.face * e.size * 0.2, reach = e.size * 0.24 * (1 + e.fat * 0.5);
      for (const b of sea.bubbles) {
        const dx = b.x - hx, dy = b.y - e.y, d = Math.hypot(dx, dy) || 1, room = reach + b.r * 0.8;
        if (!b.held && d < room) { b.x += dx / d * (room - d) * Math.min(1, dt * 5); b.y += dy / d * (room - d) * Math.min(1, dt * 5); }
      }
    }
    sea.bubbles = sea.bubbles.filter(b => b.held || b.doomed || b.y > -b.r * 1.2);
    if (party) dance(dt);
    for (const e of [...sea.eaters]) e.update(dt);
    if (!party) sea.eaters = sea.eaters.filter(e => e.state !== 'gone');
    for (const p of sea.pearls) {
      p.age += dt;
      const m = p.to.mouth(), k = 1 - Math.exp(-(1 + p.age * 24) * dt);
      p.x += p.vx * dt * Math.max(0, 1 - p.age * 3) + (m.x - p.x) * k;
      p.y += p.vy * dt * Math.max(0, 1 - p.age * 3) + (m.y - p.y) * k;
    }
    sea.pearls = sea.pearls.filter(p => p.age < 2 && sea.eaters.includes(p.to));
    life.update(dt);
  }

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (jolt > 0.4) g.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
    life.drawBack(g);
    const above = e => e.state === 'whizz' || e.state === 'parade';
    for (const e of sea.eaters) if (!above(e)) e.draw(g);
    const eager = glow > 0 ? hungryOnes() : [];
    for (const b of sea.bubbles) drawBubble(g, b, eager.some(e => likes(e, b)) ? Math.min(1, glow) : 0);
    for (const p of sea.pearls) {
      g.globalAlpha = 0.35;
      g.fillStyle = COLORS[p.color][0];
      g.beginPath(); g.arc(p.x - (p.x - (p.px ?? p.x)) * 0.8, p.y - (p.y - (p.py ?? p.y)) * 0.8, p.r * 0.75, 0, 7); g.fill();
      g.globalAlpha = 1;
      g.drawImage(sprite(p.color), p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      p.px = p.x; p.py = p.y;
    }
    life.drawFront(g);
    for (const e of sea.eaters) if (above(e)) e.draw(g);
  }

  function tick(now) {
    if (!alive) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt);
    draw();
    frame = requestAnimationFrame(tick);
  }

  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !stage.clientWidth) return;
      const kx = stage.clientWidth / w, ky = stage.clientHeight / h, was = sea.S;
      measure();
      for (const o of [...sea.bubbles, ...sea.pearls, ...sea.eaters]) { o.x *= kx; o.y *= ky; }
      for (const e of sea.eaters) e.size *= sea.S / was;
      fx.resize();
      scene.repaint(w, reef(w, h, sea.mood));
    }, 120);
  }
  window.addEventListener('resize', onResize);

  // Nobody has touched anything for a while: the word again, and the right
  // bubbles light up. (The shark itself goes begging next to one.)
  setReprompt(() => {
    glow = 2.6;
    const e = hungryOnes()[0];
    if (e) { say(word(e), 0); e.squash = 1; }
  });

  /* ---- begin ---- */

  level = difficulty();
  root.dataset.mood = sea.mood;
  root.dataset.state = 'start';
  for (let i = 0; i < PLENTY; i++) { rise(); sea.bubbles[i].y = randFloat(h * 0.12, h * 0.9); sea.bubbles[i].vy = 0; }
  nextRound().then(async () => { for (const def of EATERS) { if (!alive) return; await puppet(def); } });
  frame = requestAnimationFrame(tick);
  // For the browser tests: what is where.
  root.look = () => ({
    round: mode, level, bubbles: sea.bubbles.map(b => ({ x: b.x, y: b.y, r: b.r, kind: b.kind, color: b.color, good: hungryOnes().some(e => likes(e, b)) })),
    eaters: sea.eaters.map(e => ({ x: e.x, y: e.y, size: e.size, state: e.state, fed: e.fed, need: e.need })),
  });

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    clearTimeout(resizeTimer);
    timers.forEach(clearTimeout);
    window.removeEventListener('resize', onResize);
    fx.stop();
  };
}

export default { id: 'bubblepop', title: 'Bubble Pop', icon: ICON, start };
