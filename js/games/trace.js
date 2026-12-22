// Trace It: a water park where every letter, number, shape and animal is a
// slide. A finger pulls an animal in a swim ring along it, the way it is
// written, and the water comes in behind them: js/games/trace/park.js. The
// picture button lets a child choose what to trace: the own name, letters,
// numbers, shapes or animals (sets.js).
//
// Every name is a bundled recording. A child's own name is only ever said by a
// parent's recording (Settings, Voice recordings).

import { childKey } from '../engine/children.js';
import { animalArt } from '../data/animal-art.js';
import { openPark } from './trace/park.js';
import { openBook } from './trace/sets.js';

// Parent-chosen path width: how far a finger may stray from the line.
const WIDTH_KEY = 'tinytaps-trace-width';
export const TRACE_WIDTHS = { narrow: 0.75, normal: 1, wide: 1.4 };
export function traceWidth() {
  try {
    const saved = localStorage.getItem(childKey(WIDTH_KEY));
    return TRACE_WIDTHS[saved] ? saved : 'normal';
  } catch (e) { return 'normal'; }
}
export function setTraceWidth(width) {
  try { localStorage.setItem(childKey(WIDTH_KEY), TRACE_WIDTHS[width] ? width : 'normal'); } catch (e) { /* optional */ }
}

const INK = '#3a3357';
const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="tzIc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fe0ff"/><stop offset="1" stop-color="#fdf6d8"/></linearGradient><clipPath id="tzCard"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath></defs>
  <g clip-path="url(#tzCard)" stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">
    <rect x="8" y="8" width="84" height="84" fill="url(#tzIc)" stroke="none"/>
    <circle cx="81" cy="21" r="8" fill="#ffe05a" stroke="none"/>
    <path d="M8 74Q20 68 32 74T56 74T80 74T104 74V94H8Z" fill="#38a8ee" stroke="none"/>
    <path d="M66 28C48 12 27 24 34 38C40 50 68 46 68 62C68 78 42 82 30 68" fill="none" stroke-width="23"/>
    <path d="M66 28C48 12 27 24 34 38C40 50 68 46 68 62C68 78 42 82 30 68" fill="none" stroke="#ff5f8a" stroke-width="18"/>
    <path d="M66 28C48 12 27 24 34 38C40 50 68 46 68 62C68 78 42 82 30 68" fill="none" stroke="#7fd4ff" stroke-width="9.500"/>
    <path d="M66 28C48 12 27 24 34 38C40 50 68 46 68 62C68 78 42 82 30 68" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="6 9"/>
    <g stroke-width="2.600"><path d="M51 47Q49 38 56 39Q61 40 63 40Q59 37 60 32Q62 26 69 27Q76 28 76 35Q75 38 73 40Q79 44 76 50Q73 56 63 56Q53 56 51 47Z" fill="#ffd93a"/><path d="M75 32L83 34L76 38Z" fill="#ff8a3c"/><circle cx="69.500" cy="33" r="1.900" fill="${INK}" stroke="none"/></g>
    <path d="M8 84Q20 78 32 84T56 84T80 84T104 84V96H8Z" fill="#7fd4ff" stroke="#fff" stroke-width="3"/>
  </g>
</svg>`;

const text = (t, size, fill) => `<text x="50" y="54" text-anchor="middle" dominant-baseline="central" font-family="inherit" font-weight="900" font-size="${size}" fill="${fill}" stroke="${INK}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${t}</text>`;
// The picture on the button of each set.
const FACES = {
  name: name => [...name].map((c, i, all) => { const n = all.length, x = 50 + (i - (n - 1) / 2) * Math.min(22, 84 / n), y = 52 + (i % 2 ? 5 : -5); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="inherit" font-weight="900" font-size="${Math.min(36, 116 / n)}" fill="${['#ff5f7a', '#ffc93a', '#5fc86a', '#4fa8f5', '#a875ec'][i % 5]}" stroke="${INK}" stroke-width="4.500" paint-order="stroke" stroke-linejoin="round">${c}</text>`; }).join(''),
  alphabet: () => text('ABC', 40, '#ff5f7a'),
  numbers: () => text('123', 44, '#4fa8f5'),
  shapes: () => `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><circle cx="30" cy="34" r="17" fill="#ff5f7a"/><path d="M72 16L90 50H54Z" fill="#ffc93a"/><rect x="33" y="56" width="32" height="30" rx="3" fill="#5fc86a"/></g>`,
  animals: () => `<image href="${animalArt('giraffe')}" x="8" y="6" width="88" height="88"/>`,
};
const ORDER = ['name', 'alphabet', 'numbers', 'shapes', 'animals'];

function start(ctx) {
  const { stage, audio } = ctx, book = openBook(), ids = ORDER.filter(id => book.sets[id]);
  let view = null, stop = null, menu = null;
  const picture = id => `<svg viewBox="0 0 100 100" aria-hidden="true">${FACES[id](book.name)}</svg>`;

  const button = document.createElement('button');
  button.className = 'view-switch tz-switch';
  button.type = 'button';
  button.setAttribute('aria-label', 'Choose what to trace');

  function show() {
    if (stop) stop();
    if (view) view.remove();
    ctx.setReprompt(null);
    view = document.createElement('div');
    view.className = 'game-view';
    stage.prepend(view);
    button.innerHTML = picture(book.id);
    stop = openPark({ ...ctx, stage: view }, book, TRACE_WIDTHS[traceWidth()]);
  }
  function close() { if (menu) menu.remove(); menu = null; }
  function open() {
    menu = document.createElement('div');
    menu.className = 'tz-sets';
    menu.innerHTML = ids.map((id, i) => `<button type="button" class="tz-set${id === book.id ? ' chosen' : ''}" data-set="${id}" style="--i:${i}" aria-label="${id === 'name' ? book.name : book.sets[id].label}">${picture(id)}</button>`).join('');
    menu.addEventListener('pointerdown', ev => {
      ev.stopPropagation(); ev.preventDefault();
      const card = ev.target.closest('.tz-set');
      close();
      if (!card) { audio.pop(); return; }
      audio.chime();
      if (card.dataset.set !== book.id) { book.choose(card.dataset.set); show(); }
    });
    stage.append(menu);
  }
  button.addEventListener('pointerdown', ev => { ev.stopPropagation(); audio.pop(); if (menu) close(); else open(); });
  stage.append(button);
  show();
  return () => { close(); if (stop) stop(); };
}

// The rule itself, for the release check: js/games/trace/follow.js.
export { nextPathPoint } from './trace/follow.js';
export default { id: 'trace', title: 'Trace It', icon: ICON, start };
