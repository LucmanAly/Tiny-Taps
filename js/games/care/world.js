// The Animal Care garden: the scene, where everything stands on this screen,
// the animal itself, its thought bubble, and what a tap on the scenery does.

import { cloud, sunFace } from '../playhouse/art.js';
import { createFx } from '../../engine/fx.js';
import { drawing } from '../../engine/storybook.js';
import { displayArt } from '../../data/animals.js';
import { HORIZON, garden, tubBack, tubFront } from './art.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const TOP = 66;   // clear of Home and mute

// Every position in one place, in stage pixels. `x` and `foot` are where the
// animal's middle and feet go; its art is a square `size` wide.
export function measure(w, h) {
  const tall = h > w;
  const wash = {};
  wash.size = tall ? Math.min(w * 0.96, h * 0.5) : Math.min(h * 0.74, w * 0.46);
  wash.tubW = tall ? Math.min(w * 1.02, wash.size * 1.16) : wash.size * 1.3;
  wash.tubH = wash.tubW * (200 / 420);
  wash.x = w / 2;
  wash.tubBottom = h - (tall ? clamp(h * 0.07, 10, 70) : 6);
  wash.foot = wash.tubBottom - wash.tubH * 0.32;

  const feedFor = count => {
    const f = { x: tall ? w / 2 : w * 0.28 };
    let cols, card;
    if (tall) {
      cols = count === 4 ? 2 : count;
      card = count === 4 ? Math.min(w * 0.4, h * 0.165) : Math.min((w * 0.94) / cols, h * 0.23, 250);
      const rows = Math.ceil(count / cols);
      f.matW = Math.min(w * 0.97, cols * card + w * 0.12);
      f.matH = rows * card + 18;
      f.matX = (w - f.matW) / 2;
      f.matY = h - f.matH - clamp(h * 0.025, 8, 30);
      f.foot = f.matY + f.matH * 0.05;
      f.size = Math.min(w * 0.94, f.foot - TOP - 30);
    } else {
      cols = count === 3 ? 3 : 2;
      const roomW = w * 0.5, roomH = h - TOP - 14;
      card = Math.min((roomW - 20) / cols, (roomH - 16) / Math.ceil(count / cols), 270);
      f.matW = cols * card + 24;
      f.matH = Math.ceil(count / cols) * card + 18;
      f.matX = w * 0.74 - f.matW / 2;
      f.matY = TOP + (roomH - f.matH) * 0.6;
      f.foot = h * 0.97;
      f.size = Math.min(h * 0.92, w * 0.46);
    }
    f.card = card;
    f.cols = cols;
    return f;
  };

  const homeFor = count => {
    const at = { x: w / 2 };
    if (tall) {
      at.size = Math.min(w * 0.56, h * 0.3);
      at.foot = h - clamp(h * 0.02, 8, 24);
      const room = at.foot - at.size * 0.92 - TOP + 14;
      const pw = count === 2 ? Math.min(w * 0.66, room * 0.62) : Math.min(w * 0.56, room * 0.46);
      const ph = pw * 0.88;
      // The furthest home stands on the lawn just past the fence, the
      // nearest just behind the animal, and they zigzag down the screen.
      const lowest = TOP + room - ph;
      const highest = clamp(h * HORIZON.portrait + h * 0.05 - ph, TOP - 4, lowest - ph * (count === 2 ? 0.7 : 1.3));
      at.places = Array.from({ length: count }, (_, i) => ({
        x: i % 2 ? w * 0.98 - pw : w * 0.02,
        y: highest + (lowest - highest) * i / (count - 1),
        w: pw,
      }));
    } else {
      at.size = h * 0.46;
      at.foot = h - 6;
      const pw = Math.min((w * 0.9) / count, h * (count === 2 ? 0.86 : 0.72));
      const xs = count === 2 ? [w * 0.26, w * 0.74] : [w * 0.18, w * 0.5, w * 0.82];
      at.places = xs.map((x, i) => ({ x: x - pw / 2, y: count === 3 && i === 1 ? 4 : TOP - 18, w: count === 3 && i === 1 ? pw * 0.82 : pw }))
        .map((p, i) => (count === 3 && i === 1 ? { ...p, x: w / 2 - p.w / 2 } : p));
    }
    return at;
  };
  return { w, h, tall, wash, feedFor, homeFor };
}

export function createWorld(ctx) {
  const { stage, audio } = ctx;
  const root = document.createElement('div');
  root.className = 'care';
  stage.appendChild(root);

  let alive = true;
  const timers = new Set();
  const W = {
    ctx, audio, root,
    m: measure(stage.clientWidth, stage.clientHeight),
    actor: null,
    later(ms, fn) {
      const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
      timers.add(id);
    },
    get alive() { return alive; },
    setStep(name) { root.dataset.step = name; },
    // Each step fills these in: `layout` places its things, `press` sees
    // touches on the scene and returns true when it used one.
    layout: null, press: null, move: null, release: null, actorTap: null,
  };

  /* ---- backdrop ---- */

  const back = drawing(garden(W.m.w, W.m.h), W.m.w, 'care-garden');
  const sun = drawing(sunFace(), 110, 'care-sun');
  const clouds = [0, 1].map(i => drawing(cloud('clear'), 170, `care-cloud care-cloud-${i}`));
  const tubB = drawing(tubBack(), W.m.wash.tubW, 'care-tub care-tub-back');
  const tubF = drawing(tubFront(), W.m.wash.tubW, 'care-tub care-tub-front');
  root.append(back, sun, ...clouds, tubB, tubF);
  const fx = W.fx = createFx(root);

  const place = (el, x, y, w, h) => {
    el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.width = `${w}px`;
    if (h != null) el.style.height = `${h}px`;
  };
  W.place = place;

  function layoutTub() {
    const { x, tubW, tubH, tubBottom } = W.m.wash;
    place(tubF, x - tubW / 2, tubBottom - tubH, tubW);
    place(tubB, x - tubW / 2, tubBottom - tubH - tubW * 0.005, tubW);
  }

  function layoutAll() {
    layoutTub();
    const { w, h } = W.m;
    const s = clamp(Math.min(w, h) * 0.2, 70, 150);
    place(sun, w * 0.5 - s / 2, h * (W.m.tall ? 0.085 : 0.03), s);
    clouds.forEach((c, i) => place(c, w * (W.m.tall ? [0.12, 0.62] : [0.22, 0.63])[i], h * (W.m.tall ? [0.2, 0.145] : [0.2, 0.1])[i], s * [1.35, 1.15][i]));
    if (W.actor) W.actor.settle(false);
    if (W.layout) W.layout();
  }

  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !stage.clientWidth) return;
      W.m = measure(stage.clientWidth, stage.clientHeight);
      fx.resize();
      back.repaint(W.m.w, garden(W.m.w, W.m.h));
      tubB.repaint(W.m.wash.tubW);
      tubF.repaint(W.m.wash.tubW);
      layoutAll();
    }, 120);
  }
  window.addEventListener('resize', onResize);
  layoutAll();

  W.showTub = on => root.classList.toggle('care-no-tub', !on);
  W.tubHit = (x, y) => {
    const r = tubF.getBoundingClientRect();
    return !root.classList.contains('care-no-tub') && x > r.left && x < r.right && y > r.top + r.height * 0.15 && y < r.bottom;
  };

  /* ---- the animal ---- */

  // actor (where it stands) > grab (what a finger drags) > body (reactions)
  W.bringIn = a => {
    const el = document.createElement('div');
    el.className = 'care-actor';
    el.dataset.animal = a.id;
    el.innerHTML = `<div class="care-grab"><div class="care-body"><div class="care-breathe"><img alt="${a.name}" draggable="false" src="${displayArt(a)}"></div></div></div>`;
    root.insertBefore(el, tubF);
    const body = el.querySelector('.care-body');
    let spot = { x: W.m.w * 1.6, foot: W.m.wash.foot, size: W.m.wash.size };
    let where = null;
    const actor = {
      el, body, animal: a,
      img: el.querySelector('img'),
      layers: el.querySelector('.care-breathe'),
      grab: el.querySelector('.care-grab'),
      get size() { return spot.size; },
      // `getSpot` is asked again whenever the screen changes shape.
      moveTo(getSpot, { ms = 700 } = {}) { where = getSpot; actor.settle(true, ms); },
      settle(animate, ms = 700) {
        if (where) spot = where();
        const { x, foot, size } = spot;
        el.style.transition = animate ? `left ${ms}ms ease-in-out, top ${ms}ms ease-in-out, width ${ms}ms ease-in-out, height ${ms}ms ease-in-out` : 'none';
        place(el, x - size / 2, foot - size * 0.95, size, size);
      },
      react(name) {
        body.className = 'care-body';
        void body.offsetWidth;
        body.classList.add(`care-${name}`);
      },
      // A point on the animal (fractions of its square) as client pixels.
      point([px, py]) {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width * px, y: r.top + r.height * py };
      },
      say() {
        if (a.sound && audio.hasBuffer('animal:' + a.id)) audio.play('animal:' + a.id, { maxDuration: 2.2 });
        else audio.greet();
      },
      leave() { el.classList.add('care-gone'); W.later(400, () => el.remove()); },
    };
    body.addEventListener('animationend', e => { if (e.target === body) body.className = 'care-body'; });
    actor.settle(false);
    void el.offsetWidth;
    if (a.sound) audio.load('animal:' + a.id, a.sound);
    W.actor = actor;
    return actor;
  };

  /* ---- what the animal is thinking of ---- */

  const wish = document.createElement('div');
  wish.className = 'care-wish';
  root.appendChild(wish);
  W.think = node => {
    wish.replaceChildren(node);
    wish.classList.add('show');
    layoutWish();
  };
  W.stopThinking = () => wish.classList.remove('show');
  W.thinking = () => wish.classList.contains('show');
  function layoutWish() {
    if (!W.actor) return;
    const { size } = W.actor;
    const at = { left: parseFloat(W.actor.el.style.left), top: parseFloat(W.actor.el.style.top) };
    const s = clamp(size * 0.36, 84, 190);
    place(wish, clamp(at.left + size * 0.6, 4, W.m.w - s - 6), clamp(at.top - s * 0.2, W.m.tall ? TOP : 6, W.m.h), s, s);
  }
  W.layoutWish = layoutWish;

  /* ---- touches ---- */

  function scenery(x, y) {
    if (fx.pop(x, y)) { audio.pop(); return; }
    if (W.tubHit(x, y)) { fx.splash(x, y, 14, 0.7); audio.splash(); return; }
    const horizon = W.m.h * (W.m.tall ? HORIZON.portrait : HORIZON.landscape);
    if (y > horizon + 14) { fx.flower(x, y); audio.sprout(); }
    else { fx.bubbles(x, y, 3, 18); audio.pop(); }
  }

  root.addEventListener('pointerdown', e => {
    if (W.press && W.press(e)) return;
    if (e.target.closest('.care-food, .care-place')) return;
    if (e.target.closest('.care-mat')) { fx.stars(e.clientX, e.clientY, 4, 24); audio.pop(); return; }
    if (e.target.closest('.care-actor')) { if (!W.actorTap || !W.actorTap(e)) petAnimal(e); return; }
    scenery(e.clientX, e.clientY);
  });
  root.addEventListener('pointermove', e => { if (W.move) W.move(e); });
  for (const type of ['pointerup', 'pointercancel']) root.addEventListener(type, e => { if (W.release) W.release(e); });

  // Stroking the animal is always nice, whatever step it is.
  function petAnimal(e) {
    W.actor.react('hop');
    fx.hearts(e.clientX, e.clientY, 3);
    audio.squeak();
  }

  W.stop = () => {
    alive = false;
    timers.forEach(clearTimeout);
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
    fx.stop();
  };
  return W;
}
