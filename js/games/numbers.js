// Numbers: a rocket for every number from 1 to 20 (js/games/numbers/trip.js).
// The picture button in the corner opens the quiet number book, with every
// number to 100 and the big ones to a trillion (js/games/numbers/book.js).
// Near bedtime the game opens on the book.

import { isWindingDown } from '../engine/calm.js';
import { openBook } from './numbers/book.js';
import { createTrip } from './numbers/trip.js';

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="nmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2f86"/><stop offset="1" stop-color="#5aa9f0"/></linearGradient>
    <clipPath id="nmCard"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath></defs>
  <g clip-path="url(#nmCard)">
    <rect x="8" y="8" width="84" height="84" fill="url(#nmSky)"/>
    <g fill="#fff6b0"><circle cx="21" cy="25" r="2"/><circle cx="80" cy="20" r="2.4"/><circle cx="76" cy="46" r="1.6"/><circle cx="24" cy="52" r="1.6"/></g>
    <g fill="#fff"><circle cx="30" cy="91" r="13"/><circle cx="50" cy="94" r="15"/><circle cx="70" cy="91" r="13"/></g>
    <path d="M43 76q7 18 14 0z" fill="#ffb72b"/>
    <g stroke="#6b4a3a" stroke-width="2.4" stroke-linejoin="round">
      <path d="M37 54 24 70v10l15-6zM63 54l13 16v10l-15-6z" fill="#3f8fe0"/>
      <path d="M36 76c-6-22-2-46 14-62 16 16 20 40 14 62z" fill="#f0605a"/>
      <path d="M39.5 34c2-8 6-14 10.5-20 4.5 6 8.5 12 10.5 20z" fill="#fff0d6"/>
      <circle cx="50" cy="54" r="15" fill="#fffaf0"/>
    </g>
    <text x="50" y="63" text-anchor="middle" font-size="25" font-weight="900" font-family="Arial Rounded MT Bold, Arial, sans-serif" fill="#f0605a">3</text>
  </g>
</svg>`;

const BOOK = `
<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 11c7-2.5 13-1.5 18 2v26c-5-3.5-11-4.5-18-2z" fill="#ffd45e" stroke="#3a3357" stroke-width="2.6" stroke-linejoin="round"/><path d="M42 11c-7-2.5-13-1.5-18 2v26c5-3.5 11-4.5 18-2z" fill="#fff" stroke="#3a3357" stroke-width="2.6" stroke-linejoin="round"/>
  <g fill="#3a3357" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="900" text-anchor="middle"><text x="15" y="29" font-size="13">1</text><text x="33" y="28.5" font-size="9">100</text></g></svg>`;
const ROCKET = `
<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M19 39q5 10 10 0z" fill="#ffb72b"/><g stroke="#3a3357" stroke-width="2.6" stroke-linejoin="round"><path d="M17 26 9 34v7l9-4zM31 26l8 8v7l-9-4z" fill="#3f8fe0"/><path d="M17 38C13 25 16 13 24 4c8 9 11 21 7 34z" fill="#f0605a"/><circle cx="24" cy="21" r="5" fill="#d5f0ff"/></g></svg>`;

function start(ctx) {
  const { stage, audio } = ctx;
  let view = null, stop = null, book = false;

  const button = document.createElement('button');
  button.className = 'view-switch';
  button.type = 'button';

  function show(asBook) {
    if (stop) stop();
    if (view) view.remove();
    ctx.setReprompt(null);
    book = asBook;
    view = document.createElement('div');
    view.className = 'game-view';
    stage.prepend(view);
    button.innerHTML = book ? ROCKET : BOOK;
    button.setAttribute('aria-label', book ? 'Number rockets' : 'Number book');
    stop = (book ? openBook : createTrip)({ ...ctx, stage: view });
  }
  button.addEventListener('pointerdown', ev => {
    ev.stopPropagation();
    audio.chime();
    show(!book);
  });
  stage.append(button);
  show(isWindingDown());
  return () => { if (stop) stop(); };
}

export default { id: 'numbers', title: 'Numbers', icon: ICON, start };
