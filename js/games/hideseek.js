// Hide and Seek: animals hide all over a meadow that changes with the seasons.
//
// Level 1 is pure peekaboo: every bush, log and barn has somebody in it, and
// every tap finds them. Level 2 plays an animal's voice and heads look out of
// the hiding places: who was that? Level 3 shows a shadow in the cloud, or, at
// night, shows the animal and turns everybody in the bushes into shadows.
// Peekaboo rounds keep coming back as a treat. Whoever is tapped by mistake
// jumps up, says their own name in their own voice, and ducks down again.

import { crossfade, drawing } from '../engine/storybook.js';
import { createFx } from '../engine/fx.js';
import { quietMotion } from '../engine/calm.js';
import { cycler, pickN, shuffle } from '../engine/rand.js';
import { preloadSounds } from '../data/animals.js';
import { sunFace } from './playhouse/art.js';
import { BASE, PUFF, SEASONS, VB, makePlace, meadow, placesIn, wishCloud } from './hideseek/art.js';
import { EVERYBODY, HEADS, VOICES, alike, lookOf } from './hideseek/cast.js';
import { layout, poses } from './hideseek/layout.js';

// What each level plays, over and over, and how many places it uses.
const PLAN = {
  1: { rounds: ['peek'], places: [3, 4, 4, 5] },
  2: { rounds: ['sound', 'sound', 'peek'], places: [2, 3, 4, 3] },
  3: { rounds: ['shadow', 'sound', 'dark', 'peek'], places: [3, 3, 3, 4] },
};
const TUNE = [523, 659, 784, 1047, 1319];

const EAR = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <path d="M26 78 C26 90 42 92 47 84 C51 77 49 71 55 64 C64 55 69 47 69 35 C69 20 58 10 45 10 C31 10 21 20 21 34"
        fill="#ffd9c2" stroke="#6b4a3a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M34 36 C34 28 39 23 45 23 C53 23 57 30 55 38 C53 46 45 48 43 56" fill="none" stroke="#6b4a3a" stroke-width="5" stroke-linecap="round"/>
  <g fill="none" stroke="#f0884f" stroke-width="6" stroke-linecap="round">
    <path class="hs-wave" d="M79 34 Q85 44 79 54"/><path class="hs-wave" d="M89 26 Q99 44 89 62"/>
  </g>
</svg>`;

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <clipPath id="hsIcon"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath>
  <g clip-path="url(#hsIcon)">
    <rect x="8" y="8" width="84" height="84" fill="#aadcf7"/><path d="M8 62 Q50 50 92 62 V92 H8 Z" fill="#a3d77f"/>
    <image href="assets/animal-art/fox.webp" x="24" y="17" width="54" height="54"/>
    <g fill="#5fa84f" stroke="#3f7a38" stroke-width="3"><circle cx="22" cy="74" r="19"/><circle cx="78" cy="74" r="19"/><circle cx="50" cy="72" r="19"/></g>
    <path d="M8 74 H92 V92 H8 Z" fill="#5fa84f"/><circle cx="30" cy="70" r="4" fill="#ee5f5b"/><circle cx="60" cy="78" r="4" fill="#ee5f5b"/><circle cx="78" cy="66" r="4" fill="#ee5f5b"/>
  </g>
</svg>`;

function start(ctx) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'hs';
  stage.appendChild(root);

  let alive = true;
  const timers = new Set();
  const later = (ms, fn) => {
    const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
    timers.add(id);
    return id;
  };

  const nextHider = cycler(EVERYBODY), nextVoice = cycler(VOICES), nextShape = cycler(HEADS);
  let level = 0, turn = 0;            // where we are in this level's plan
  let total = 0;                      // rounds so far; two to a season
  const firstSeason = Math.floor(Math.random() * SEASONS.length);
  let mode = 'peek', season = SEASONS[firstSeason];
  let spots = [];                     // { a, kind, el, state, at }
  let target = null, wrongs = 0;
  let round = 0;                      // stale timers check this
  let open = false;                   // may somebody be found right now?

  /* ---- the meadow ---- */

  // Home and mute mark the top strip, wherever a notch has pushed them.
  function bar() {
    const btn = document.querySelector('.home-btn'), r = btn && btn.getBoundingClientRect(), top = root.getBoundingClientRect().top;
    return r && r.height ? { top: r.top - top, bottom: r.bottom - top + 4 } : { top: 10, bottom: 66 };
  }
  const asking = () => mode !== 'peek';
  const night = () => mode === 'dark';
  let L = layout(stage.clientWidth, stage.clientHeight, 3, false, bar());
  const view = () => meadow(L.w, L.h, L.horizon, season, night());
  let picture = drawing(view(), L.w, 'hs-scene');
  let painted = `${season}${night()}`;
  const sun = drawing(sunFace(), 100, 'hs-sun');
  const air = document.createElement('div');       // petals, leaves, snow, fireflies
  air.className = 'hs-air';
  if (!quietMotion()) air.innerHTML = '<i></i>'.repeat(9);
  const cloud = document.createElement('div');
  cloud.className = 'hs-cloud';
  cloud.append(drawing(wishCloud(), 220));
  const wish = document.createElement('div');
  wish.className = 'hs-wish';
  cloud.append(wish);
  root.append(picture, sun, air, cloud);
  const fx = createFx(root);

  function showMeadow() {
    root.dataset.season = season;
    root.dataset.night = night() ? 'on' : 'off';
    const look = `${season}${night()}`;
    if (look !== painted) { painted = look; picture = crossfade(picture, view(), L.w, 'hs-scene'); }
  }

  const put = (el, x, y, w, h) => Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });

  function arrange() {
    L = layout(stage.clientWidth, stage.clientHeight, spots.length || 3, asking(), bar());
    const s = Math.max(58, Math.min(110, Math.min(L.w, L.h) * 0.17));
    put(sun, L.w / 2 - s / 2, L.bar.top, s, s);
    put(cloud, L.cloud.x - L.cloud.w / 2, L.cloud.y, L.cloud.w, L.cloud.h);
    spots.forEach((spot, i) => {
      const at = spot.at = L.spots[i];
      put(spot.el, at.x - at.size / 2, at.foot - at.size * BASE / VB[2], at.size, at.size * VB[3] / VB[2]);
      spot.el.style.zIndex = 10 + Math.round(at.foot / L.h * 40);
    });
  }

  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !stage.clientWidth) return;
      arrange();
      fx.resize();
      picture.repaint(L.w, view());
    }, 120);
  }
  window.addEventListener('resize', onResize);

  /* ---- hiding places ---- */

  // Drawn once per kind and season; a place is never used twice in a round.
  const drawn = new Map();
  function pieces(kind, width) {
    const key = `${kind}-${season}`;
    if (!drawn.has(key)) {
      const place = makePlace(kind, season), w = Math.max(width, 200);
      const share = ([x, y, pw, ph]) => ({ left: `${x / VB[2] * 100}%`, top: `${y / VB[3] * 100}%`, width: `${pw / VB[2] * 100}%`, height: `${ph / VB[3] * 100}%` });
      drawn.set(key, {
        place,
        back: place.back && drawing(place.back, w, 'hs-back'),
        front: drawing(place.front, w, 'hs-front'),
        doors: (place.doors || []).map(d => {
          const el = drawing(d.art, w * d.box[2] / VB[2], `hs-door hs-door-${d.side}`);
          Object.assign(el.style, share(d.box));
          return el;
        }),
      });
    }
    return drawn.get(key);
  }

  function build(a, kind, i) {
    const art = pieces(kind, L.spots[i].size);
    const el = document.createElement('div');
    el.className = 'hs-spot';
    el.dataset.animal = a.id;
    el.dataset.kind = kind;
    el.dataset.state = 'hide';
    el.style.setProperty('--wait', `${i * 90}ms`);
    for (const [name, value] of Object.entries(poses(art.place, lookOf(a)))) el.style.setProperty(`--${name}`, value);
    const inside = document.createElement('div');
    inside.className = 'hs-inside';
    inside.innerHTML = `<div class="hs-animal"><div class="hs-body"><img alt="${a.name}" draggable="false" src="${a.art}"></div></div>`;
    const body = inside.querySelector('.hs-body');
    body.addEventListener('animationend', e => { if (e.target === body) react(body, 'nothing'); });
    el.append(...[art.back, inside, art.front, ...art.doors].filter(Boolean));
    root.appendChild(el);
    return { a, kind, el, body, state: 'hide', at: L.spots[i], ready: Promise.all([art.back, art.front, ...art.doors].filter(Boolean).map(c => c.ready)) };
  }

  function react(body, name) {
    body.classList.remove(...[...body.classList].filter(c => c.startsWith('do-')));
    void body.offsetWidth;
    body.classList.add('do-' + name);
  }

  function pose(spot, state) { spot.state = state; spot.el.dataset.state = state; }

  function say(a) {
    if (a.sound && audio.hasBuffer('animal:' + a.id)) return audio.play('animal:' + a.id, { maxDuration: 2.2 });
    if (a.id === 'parrot') audio.chirp();
    else if (a.id === 'fish' || a.id === 'shark') audio.glug();
    else audio.greet();
    return Promise.resolve();
  }

  const middle = spot => ({ x: spot.at.x, y: spot.at.foot - spot.at.size * 0.5 });

  function rustle(spot, count = 12) {
    const [color, sound] = PUFF[spot.kind](season), { x, y } = middle(spot);
    fx.crumbs(x, y, color, count);
    audio[sound]();
    spot.el.classList.remove('shake');
    void spot.el.offsetWidth;
    spot.el.classList.add('shake');
  }

  // Up from behind, then down in front, where all of it can be seen.
  function jumpOut(spot) {
    pose(spot, 'up');
    const mine = round;
    later(230, () => { if (mine === round) { pose(spot, 'out'); react(spot.body, 'land'); } });
  }

  /* ---- a round ---- */

  function newRound() {
    const mine = ++round;
    const now = difficulty();
    if (now !== level) { level = now; turn = 0; }
    const { rounds, places } = PLAN[level];
    mode = rounds[turn % rounds.length];
    const count = places[Math.min(turn, places.length - 1)];
    turn++;
    season = SEASONS[(firstSeason + Math.floor(total++ / 2)) % SEASONS.length];
    wrongs = 0;

    let who;
    if (mode === 'peek') {
      target = null;
      who = Array.from({ length: count }, nextHider);
      if (new Set(who).size < count) who = pickN(EVERYBODY, count);    // where two shuffles meet
    } else {
      target = mode === 'sound' ? nextVoice() : nextShape();
      const others = (mode === 'sound' ? VOICES : HEADS).filter(a => a !== target);
      who = [target];
      for (const a of shuffle(others)) {
        if (who.length < count && (mode === 'sound' || who.every(b => !alike(a, b)))) who.push(a);
      }
      who = shuffle(who);
    }
    preloadSounds(audio, who.map(a => a.id));

    root.dataset.mode = mode;
    root.dataset.target = target ? target.id : '';
    L = layout(stage.clientWidth, stage.clientHeight, count, asking(), bar());
    showMeadow();
    const kinds = pickN(placesIn(season), count);
    spots = who.map((a, i) => build(a, kinds[i], i));
    arrange();
    setWish();
    Promise.race([Promise.all(spots.map(s => s.ready)), new Promise(r => setTimeout(r, 900))]).then(() => {
      if (!alive || mine !== round) return;
      spots.forEach(s => s.el.classList.add('show'));
      later(250 + count * 90, () => { if (mine === round) begin(mine); });
    });
  }

  function begin(mine) {
    setOpen(true);
    if (!asking()) { later(700, () => tease(mine, 0)); return; }
    // Heads come out one after the other, then the question.
    spots.forEach((s, i) => later(i * 170, () => { if (mine === round && s.state === 'hide') { pose(s, 'peek'); if (!i) rustle(s, 6); } }));
    later(spots.length * 170 + 350, () => {
      if (mine !== round || !open) return;
      cloud.classList.add('show');
      ask();
      if (mode === 'sound') later(5200, () => { if (mine === round && open && !wrongs) ask(); });
    });
  }

  /* ---- who are we looking for? ---- */

  function setWish() {
    cloud.classList.remove('show', 'found');
    if (!target) return;
    wish.innerHTML = `${mode === 'sound' ? `<div class="hs-ear">${EAR}</div>` : ''}<img alt="" draggable="false" src="${target.art}">`;
  }

  // Plays the voice again, or makes the picture in the cloud bounce.
  async function ask() {
    cloud.classList.remove('asking');
    void cloud.offsetWidth;
    cloud.classList.add('asking');
    if (mode !== 'sound') { audio.greet(); return; }
    const mine = round, name = 'animal:' + target.id;
    if (!audio.hasBuffer(name)) await audio.load(name, target.sound);
    if (alive && mine === round && open) await audio.play(name, { maxDuration: 2.2 });
    if (mine === round) cloud.classList.remove('asking');
  }

  // In a peekaboo round somebody cannot wait and looks out for a moment.
  function tease(mine, n) {
    if (mine !== round || !open) return;
    const waiting = spots.filter(s => s.state === 'hide');
    if (!waiting.length) return;
    const spot = waiting[Math.floor(Math.random() * waiting.length)];
    pose(spot, 'peek');
    if (n < 2) audio.giggle();
    later(850, () => { if (mine === round && spot.state === 'peek') pose(spot, 'hide'); });
    later(3200, () => tease(mine, n + 1));
  }

  function hint() {
    const spot = spots.find(s => s.a === target);
    if (!spot || spot.state !== 'peek') return;
    react(spot.body, 'hop');
    rustle(spot, 5);
    const { x, y } = middle(spot);
    fx.stars(x, y - spot.at.size * 0.35, 7, spot.at.size * 0.3);
  }

  /* ---- finding ---- */

  function tap(spot) {
    if (spot.state === 'out') {                // found already: always good for a giggle
      react(spot.body, 'hop');
      say(spot.a);
      const { x, y } = middle(spot);
      fx.hearts(x, y - spot.at.size * 0.2, 3);
      return;
    }
    if (!open || spot.state === 'up') { rustle(spot, 5); return; }
    rustle(spot);
    if (!target) foundOne(spot);
    else if (spot.a === target) foundTarget(spot);
    else notThisOne(spot);
  }

  function foundOne(spot) {
    const { x, y } = middle(spot);
    jumpOut(spot);
    celebrate.burst(x, y, { count: 16 });
    say(spot.a);
    if (spots.some(s => s.state !== 'up' && s.state !== 'out')) return;
    // Everybody is out: one round of peekaboo is one win.
    setOpen(false);
    recordOutcome(true, `peek:${spot.a.name}`);
    later(1100, () => {
      celebrate.big({ nextAnimalId: spot.a.id });
      spots.forEach((s, i) => later(i * 190, () => {
        react(s.body, 'dance');
        audio.note(TUNE[i % TUNE.length]);
      }));
    });
    later(3500, leave);
  }

  const setOpen = yes => { open = yes; root.dataset.open = yes ? 'yes' : 'no'; };
  const kindOfRound = () => (mode === 'sound' ? 'sound' : 'shadow');

  function notThisOne(spot) {
    const mine = round;
    wrongs++;
    recordOutcome(false, `${kindOfRound()}:${target.name}`);
    pose(spot, 'up');
    react(spot.body, 'silly');
    audio.boing();
    speech.encourage();
    later(260, () => say(spot.a));
    later(1500, () => {
      if (mine !== round || spot.state !== 'up') return;
      pose(spot, 'peek');
      if (!open) return;
      if (wrongs > 1 || level < 3) later(350, () => { if (mine === round && open) hint(); });
      later(500, () => { if (mine === round && open) ask(); });
    });
  }

  function foundTarget(spot) {
    setOpen(false);
    recordOutcome(true, `${kindOfRound()}:${target.name}`);
    cloud.classList.remove('asking');
    cloud.classList.add('found');
    jumpOut(spot);
    later(420, () => {
      const from = spot.body.getBoundingClientRect(), box = root.getBoundingClientRect();
      const hero = document.createElement('img');
      hero.className = 'hs-hero';
      hero.src = spot.a.art; hero.alt = ''; hero.draggable = false;
      put(hero, from.left - box.left, from.top - box.top, from.width, from.height);
      root.appendChild(hero);
      spot.el.classList.add('empty');
      void hero.offsetWidth;
      const s = L.hero, y = L.tall ? L.h * 0.54 : L.h * 0.52;
      put(hero, L.w / 2 - s / 2, y - s / 2, s, s);
      audio.whoosh();
      later(330, () => {
        celebrate.small(L.w / 2, y, { count: 34, nextAnimalId: spot.a.id });
        fx.stars(L.w / 2, y, 12, s * 0.5);
        hero.classList.add('land');
        if (!L.tall) cloud.classList.remove('show');       // the head needs that room
        say(spot.a);
      });
      // The others are happy too.
      spots.filter(s2 => s2 !== spot).forEach((s2, i) => later(500 + i * 200, () => { if (s2.state === 'peek') react(s2.body, 'dance'); }));
      later(2150, () => { hero.classList.add('gone'); later(400, () => hero.remove()); leave(); });
    });
  }

  function leave() {
    round++;
    cloud.classList.remove('show');
    const old = spots;
    old.forEach(s => s.el.classList.add('leaving'));
    later(460, () => {
      old.forEach(s => s.el.remove());
      spots = [];
      newRound();
    });
  }

  /* ---- touches ---- */

  // The place whose middle is nearest, of all that are under the finger.
  function spotAt(x, y) {
    let best = null, least = 1;
    for (const spot of spots) {
      const { x: sx, foot, size } = spot.at;
      const d = Math.max(Math.abs(x - sx) / (size * 0.54), Math.abs(y - (foot - size * 0.52)) / (size * 0.66));
      if (d < least) { least = d; best = spot; }
    }
    return best;
  }

  root.addEventListener('pointerdown', e => {
    if (e.target.closest('.hs-cloud.show') && open) { audio.pop(); ask(); return; }
    const hero = e.target.closest('.hs-hero');
    if (hero) { fx.hearts(e.clientX, e.clientY, 4); audio.squeak(); return; }
    const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const spot = spotAt(x, y);
    if (spot) { tap(spot); return; }
    if (fx.pop(e.clientX, e.clientY)) { audio.pop(); return; }
    if (y < L.horizon) { fx.bubbles(e.clientX, e.clientY, 3, 18); audio.pop(); }
    else if (season === 'winter') { fx.crumbs(e.clientX, e.clientY, '#ffffff', 12); audio.crunch(); }
    else { fx.flower(e.clientX, e.clientY); audio.sprout(); }
  });

  setReprompt(() => {
    if (!open) return;
    if (target) { ask(); later(900, () => { if (open) hint(); }); return; }
    const spot = spots.find(s => s.state === 'hide');
    if (spot) { rustle(spot, 8); audio.giggle(); }
  });

  newRound();

  return () => {
    alive = false;
    timers.forEach(clearTimeout);
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
    fx.stop();
  };
}

export default {
  id: 'hideseek',
  title: 'Hide and Seek',
  icon: ICON,
  start,
};
