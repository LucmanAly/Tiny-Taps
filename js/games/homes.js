// Animal Homes: farm, jungle, sea or air? One big picture holds all four. An
// animal waits in the middle; drag it (or tap a place) to take it home, and
// it stays there and lives: birds loop, fish swim, pigs hop. A wrong place is
// a joke, not a mistake: a cow comes back down under a balloon, a lion pops
// out of the water in a bubble. When everybody is home, they all dance, night
// or day falls, and new animals arrive.

import { drawing } from '../engine/storybook.js';
import { createFx } from '../engine/fx.js';
import { makeDraggable, tapPlaceEnabled } from '../engine/drag.js';
import { shuffle } from '../engine/rand.js';
import { cloud, sunFace } from './playhouse/art.js';
import { MOODS, scene } from './homes/art.js';
import { CAST, ZONES } from './homes/cast.js';
import { layout } from './homes/layout.js';

const HOW_MANY = [4, 6, 8];      // animals before everybody dances, by level
const TUNE = [523, 587, 659, 784, 880, 784, 988, 1047];

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <clipPath id="homesIcon"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath>
  <g clip-path="url(#homesIcon)">
    <rect x="8" y="8" width="84" height="32" fill="#aadcf7"/><rect x="8" y="38" width="42" height="32" fill="#bfe398"/>
    <rect x="50" y="38" width="42" height="32" fill="#5fae52"/><rect x="8" y="68" width="84" height="26" fill="#5cb6e2"/>
    <path d="M8 68 q10 -6 21 0 t21 0 t21 0 t21 0" fill="none" stroke="#fff" stroke-width="3"/>
  </g>
  <image href="assets/animal-art/sparrow-flight.webp" x="33" y="5" width="36" height="36"/>
  <image href="assets/animal-art/cow.webp" x="9" y="33" width="38" height="38"/>
  <image href="assets/animal-art/lion.webp" x="53" y="33" width="38" height="38"/>
  <image href="assets/animal-art/fish.webp" x="32" y="63" width="34" height="34"/>
</svg>`;

// A bag per home, so every animal turns up before any comes back.
const bags = {};
function nextFrom(home, level) {
  const able = CAST.filter(a => a.home === home && a.level <= level);
  const bag = (bags[home] || []).filter(a => able.includes(a));
  bags[home] = bag.length ? bag : shuffle(able);
  return bags[home].shift();
}

// One from every home, then a second from some, never more than two.
function pickAnimals(level) {
  const extra = shuffle(ZONES).slice(0, HOW_MANY[level - 1] - ZONES.length);
  return shuffle([...ZONES, ...extra].map(home => nextFrom(home, level)));
}

function start(ctx) {
  const { stage, audio, speech, celebrate, setReprompt, difficulty, recordOutcome } = ctx;
  const root = document.createElement('div');
  root.className = 'homes';
  stage.appendChild(root);

  let alive = true;
  const timers = new Set();
  const later = (ms, fn) => {
    const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
    timers.add(id);
    return id;
  };

  let L = layout(stage.clientWidth, stage.clientHeight);
  let day = 0;                 // counts up; picks the light
  let queue = [];
  let waiting = null;          // { a, el, body, drag } in the middle
  let residents = [];          // { a, el, body, spot } already home
  let party = false;
  let hintTimer = 0;

  /* ---- the picture ---- */

  const mood = () => MOODS[day % MOODS.length];
  let picture = drawing(scene(L.w, L.h, mood()), L.w, 'homes-scene');
  const sun = drawing(sunFace(), 100, 'homes-sun');
  const clouds = [0, 1, 2].map(i => drawing(cloud('clear'), 150, `homes-cloud homes-cloud-${i}`));
  const glow = document.createElement('div');
  glow.className = 'homes-glow';
  // Invisible marks where animals come to rest; they pulse as destinations.
  const marks = {};
  for (const zone of ZONES) {
    marks[zone] = [0, 1].map(() => {
      const el = document.createElement('div');
      el.className = 'homes-mark';
      el.dataset.zone = zone;
      return el;
    });
  }
  root.append(picture, sun, ...clouds, glow, ...Object.values(marks).flat());
  const fx = createFx(root);

  const put = (el, x, y, w, h = w) => {
    Object.assign(el.style, { left: `${x - w / 2}px`, top: `${y - h / 2}px`, width: `${w}px`, height: `${h}px` });
  };

  function arrange() {
    const s = Math.max(58, Math.min(116, Math.min(L.w, L.h) * 0.17));
    Object.assign(sun.style, { left: `${L.w / 2 - s / 2}px`, top: `${Math.max(8, L.horizon * 0.06)}px`, width: `${s}px` });
    (L.tall ? [[0.03, 0.31], [0.4, 0.6], [0.74, 0.27]] : [[0.12, 0.2], [0.44, 0.62], [0.7, 0.14]]).forEach(([x, y], i) => {
      Object.assign(clouds[i].style, { left: `${L.w * x}px`, top: `${L.horizon * y}px`, width: `${s * [1.5, 1.2, 1.4][i]}px` });
    });
    for (const zone of ZONES) L.spots[zone].forEach((spot, i) => put(marks[zone][i], spot.x, spot.y, spot.size));
    for (const r of residents) settle(r);
    if (waiting) put(waiting.el, L.wait.x, L.wait.y, L.wait.size);
  }

  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !stage.clientWidth) return;
      L = layout(stage.clientWidth, stage.clientHeight);
      fx.resize();
      picture.repaint(L.w, scene(L.w, L.h, mood()));
      arrange();
    }, 120);
  }
  window.addEventListener('resize', onResize);

  // The light changes: a new picture fades in over the old one.
  function nextDay() {
    day++;
    const old = picture;
    picture = drawing(scene(L.w, L.h, mood()), L.w, 'homes-scene homes-dawn');
    old.after(picture);
    root.dataset.mood = mood();
    picture.ready.then(() => {
      if (!alive) return;
      picture.classList.add('show');
      later(1300, () => old.remove());
    });
  }

  /* ---- animals ---- */

  function say(a) {
    if (a.sound && audio.hasBuffer('home:' + a.id)) { audio.play('home:' + a.id, { maxDuration: 1.8 }); return; }
    if (a.home === 'air') audio.chirp();
    else if (a.home === 'water') audio.glug();
    else audio.greet();
  }

  function react(body, name) {
    body.classList.remove(...[...body.classList].filter(c => c.startsWith('do-')));
    void body.offsetWidth;
    body.classList.add('do-' + name);
  }

  function arrive() {
    const a = queue.shift();
    if (!a) { everybodyDances(); return; }
    const el = document.createElement('div');
    el.className = 'homes-animal';
    el.dataset.animal = a.id;
    el.innerHTML = `<div class="homes-body"><div class="homes-idle"><img alt="${a.name}" draggable="false" src="${a.art}"></div></div>`;
    const body = el.firstChild;
    body.addEventListener('animationend', e => { if (e.target === body) react(body, 'nothing'); });
    root.appendChild(el);
    put(el, L.wait.x, L.wait.y, L.wait.size);
    react(body, 'arrive');
    audio.boing();
    if (a.sound) audio.load('home:' + a.id, a.sound);
    later(420, () => { if (waiting && waiting.a === a) say(a); });

    const drag = makeDraggable(el, {
      getTargets: () => (waiting && waiting.el === el ? ZONES.map(zone => ({ el: freeMark(zone), data: zone })) : []),
      targetAt: (x, y) => {
        const r = root.getBoundingClientRect();
        const zone = waiting && waiting.el === el ? L.zoneAt(x - r.left, y - r.top) : null;
        return zone && { el: freeMark(zone), data: zone };
      },
      onPickup: () => { audio.pop(); dismissHint(); },
      onDrop: zone => (zone && waiting && waiting.el === el ? decide(zone) : 'reject'),
      wayBack: () => (waiting && waiting.el === el && waiting.joke ? 'transform 1.15s cubic-bezier(0.4, 0, 0.4, 1)' : null),
    });
    waiting = { a, el, body, drag, joke: false };
    if (difficulty() === 1) hintTimer = later(4200, hint);
  }

  const freeMark = zone => marks[zone][Math.min(1, residents.filter(r => r.a.home === zone).length)];

  function decide(zone) {
    const { a, el, body } = waiting;
    const mark = freeMark(zone).getBoundingClientRect();
    const x = mark.left + mark.width / 2, y = mark.top + mark.height / 2;
    recordOutcome(zone === a.home, a.name);
    if (zone !== a.home) { joke(zone); return 'reject'; }

    const me = { a, el, body, spot: residents.filter(r => r.a.home === zone).length };
    waiting.drag.disable();
    waiting = null;
    residents.push(me);
    dismissHint();
    // Shrink to fit while it glides there, then stand there for good.
    body.style.setProperty('--fit', L.spots[zone][me.spot].size / L.wait.size);
    later(340, () => { settle(me); el.classList.add('home', `in-${zone}`); });
    welcome(zone, x, y);
    later(120, () => say(a));
    celebrate.small(x, y, { nextAnimalId: queue[0] && queue[0].id, count: 18 });
    fx.hearts(x, y, 4);
    later(1050, arrive);
    return 'accept';
  }

  function settle(r) {
    const spot = L.spots[r.a.home][r.spot];
    r.el.style.transition = 'none';
    r.el.style.transform = 'none';
    r.el.style.zIndex = '';
    r.body.style.removeProperty('--fit');
    put(r.el, spot.x, spot.y, spot.size);
  }

  // What a place does when something lands in it, or a finger touches it.
  function welcome(zone, x, y) {
    if (zone === 'water') { fx.splash(x, y, 18, 0.9); fx.bubbles(x, y, 4, 12); audio.splash(); }
    if (zone === 'air') { fx.stars(x, y, 7, 50); audio.whoosh(); }
    if (zone === 'farm') { fx.crumbs(x, y, '#f2c14f', 14); audio.rustle(); }
    if (zone === 'wild') { fx.crumbs(x, y, '#5fae52', 14); audio.rustle(); }
  }

  // The wrong place sends the animal back, each in its own silly way.
  function joke(zone) {
    const { a, el, body } = waiting;
    waiting.joke = true;
    const r = body.getBoundingClientRect();
    welcome(zone, r.left + r.width / 2, r.top + r.height / 2);
    react(body, { air: 'balloon', water: 'bubble', farm: 'bounce', wild: 'spin' }[zone]);
    later(140, () => audio.boing());
    speech.encourage();
    later(1250, () => {
      if (!waiting || waiting.el !== el) return;
      waiting.joke = false;
      react(body, 'shake');
      say(a);
      hint();
    });
  }

  /* ---- showing the way, without a word ---- */

  let ghost = null;
  function hint() {
    if (!waiting || party || waiting.el.classList.contains('dragging')) return;
    dismissHint();
    const { a } = waiting, g = L.glow[a.home], to = L.spots[a.home][0];
    Object.assign(glow.style, { left: `${g.x}px`, top: `${g.y}px`, width: `${g.w}px`, height: `${g.h}px` });
    void glow.offsetWidth;
    glow.classList.add('show');
    // A see-through copy goes there first.
    ghost = document.createElement('img');
    ghost.className = 'homes-ghost';
    ghost.src = a.art; ghost.alt = '';
    root.appendChild(ghost);
    put(ghost, L.wait.x, L.wait.y, L.wait.size * 0.8);
    ghost.style.setProperty('--dx', `${to.x - L.wait.x}px`);
    ghost.style.setProperty('--dy', `${to.y - L.wait.y}px`);
    const mine = ghost;
    later(2400, () => { if (ghost === mine) dismissHint(); });
  }

  function dismissHint() {
    clearTimeout(hintTimer);
    glow.classList.remove('show');
    if (ghost) ghost.remove();
    ghost = null;
  }

  /* ---- everybody is home ---- */

  function everybodyDances() {
    party = true;
    root.dataset.party = 'on';
    celebrate.big({ sticker: false });
    residents.forEach((r, i) => later(500 + i * 260, () => {
      react(r.body, 'dance');
      audio.note(TUNE[i % TUNE.length]);
      const box = r.el.getBoundingClientRect();
      fx.stars(box.left + box.width / 2, box.top + box.height / 2, 4, 40);
    }));
    later(4600, () => {
      const old = residents;
      residents = [];
      old.forEach(r => r.el.classList.add('leaving'));
      later(800, () => old.forEach(r => r.el.remove()));
      nextDay();
      later(900, newAnimals);
    });
  }

  function newAnimals() {
    party = false;
    delete root.dataset.party;
    queue = pickAnimals(difficulty());
    for (const a of queue) new Image().src = a.art;
    arrive();
  }

  /* ---- touches ---- */

  const TRICK = { air: 'loop', water: 'dive', farm: 'hop', wild: 'wiggle' };
  root.addEventListener('pointerdown', e => {
    const friend = residents.find(r => r.el.contains(e.target));
    if (friend) {
      react(friend.body, TRICK[friend.a.home]);
      say(friend.a);
      if (friend.a.home === 'water') fx.bubbles(e.clientX, e.clientY, 4, 11);
      else fx.hearts(e.clientX, e.clientY, 3);
      return;
    }
    if (e.target.closest('.homes-animal')) return;         // the drag helper has it
    if (fx.pop(e.clientX, e.clientY)) { audio.pop(); return; }
    const r = root.getBoundingClientRect();
    const zone = L.zoneAt(e.clientX - r.left, e.clientY - r.top);
    if (!zone) { fx.flower(e.clientX, e.clientY); audio.sprout(); return; }
    // Tapping a place takes the animal there, unless a parent wants dragging.
    if (waiting && !waiting.joke && tapPlaceEnabled()) {
      dismissHint();
      fx.stars(e.clientX, e.clientY, 4, 24);
      audio.pop();
      waiting.drag.send({ el: freeMark(zone), data: zone });
    } else welcome(zone, e.clientX, e.clientY);
  });

  setReprompt(() => {
    if (!waiting) return;
    react(waiting.body, 'hop');
    say(waiting.a);
    hint();
  });

  root.dataset.mood = mood();
  arrange();
  newAnimals();

  return () => {
    alive = false;
    timers.forEach(clearTimeout);
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
    fx.stop();
  };
}

export default {
  id: 'homes',
  title: 'Animal Homes',
  icon: ICON,
  start,
};
