// My First Words: a fair where words come to life (js/games/words/fair.js) and
// ride a dragon that is a roller coaster. The picture button in the corner
// opens the quiet picture cards (js/games/words/cards.js). Near bedtime the
// game opens on the cards.

import { isWindingDown } from '../engine/calm.js';
import { openCards } from './words/cards.js';
import { openFair } from './words/fair.js';

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="wfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc0f5"/><stop offset="1" stop-color="#d8f3ff"/></linearGradient>
    <clipPath id="wfCard"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath></defs>
  <g clip-path="url(#wfCard)">
    <rect x="8" y="8" width="84" height="84" fill="url(#wfSky)"/>
    <path d="M4 78C22 78 24 52 44 56S66 86 96 66V96H4Z" fill="#93d47f"/>
    <path d="M4 74C22 74 24 48 44 52S66 82 96 62" fill="none" stroke="#6b4a3a" stroke-width="7"/><path d="M4 74C22 74 24 48 44 52S66 82 96 62" fill="none" stroke="#ff6b8a" stroke-width="4"/>
    <g stroke="#6b4a3a" stroke-width="2.2" stroke-linejoin="round">
      <path d="M58 20Q55 11 60 8Q65 13 64 21ZM69 20Q68 11 73 9Q77 15 74 22Z" fill="#fff3d6"/>
      <path d="M46 62C44 48 50 46 50 38C46 24 58 17 68 20C76 20 92 22 92 32C92 41 82 41 72 42C74 52 74 58 72 66Z" fill="#62c97a"/>
      <path d="M62 65C67 56 66 49 65 42L72 42C75 52 74 58 72 66Z" fill="#fff1bd"/>
      <path d="M12 44H38L35 62H15Z" fill="#ffb83d"/>
      <circle cx="19" cy="65" r="4.5" fill="#5a4a6b"/><circle cx="32" cy="62" r="4.5" fill="#5a4a6b"/><circle cx="53" cy="66" r="4.5" fill="#5a4a6b"/><circle cx="68" cy="72" r="4.5" fill="#5a4a6b"/>
    </g>
    <image href="assets/animal-art/lion.webp" x="10" y="18" width="30" height="30"/>
    <circle cx="65" cy="28" r="5.5" fill="#fff" stroke="#3a3357" stroke-width="1.8"/><circle cx="77" cy="28" r="5" fill="#fff" stroke="#3a3357" stroke-width="1.8"/><circle cx="66.5" cy="28.5" r="2.8" fill="#3a3357"/><circle cx="78.5" cy="28.5" r="2.6" fill="#3a3357"/>
    <path d="M72 38Q82 41 90 34" fill="none" stroke="#6b4a3a" stroke-width="2.2" stroke-linecap="round"/><circle cx="62" cy="38" r="3" fill="#ffb0a8"/>
    <path d="M12 44Q25 49 38 44" fill="none" stroke="#6b4a3a" stroke-width="5"/><path d="M12 44Q25 49 38 44" fill="none" stroke="#ffd45e" stroke-width="3"/>
  </g>
</svg>`;

const CARDS = `
<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#3a3357" stroke-width="2.6" stroke-linejoin="round"><rect x="17" y="6" width="23" height="30" rx="5" fill="#ffd45e" transform="rotate(10 28 21)"/><rect x="8" y="10" width="24" height="31" rx="5" fill="#fff"/></g>
  <path d="M20 19c4-3 9 0 8 6-1 6-5 8-8 7-3 1-7-1-8-7-1-6 4-9 8-6z" fill="#f0605a"/><path d="M20 19q0-4 3-5" fill="none" stroke="#3a3357" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const DRAGON = `
<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#3a3357" stroke-width="2.6" stroke-linejoin="round"><path d="M15 13Q12 5 17 3Q22 7 21 13ZM27 12Q27 5 32 4Q35 9 33 14Z" fill="#fff3d6"/><path d="M8 43C5 26 6 12 22 11C34 10 45 14 45 23C45 31 35 30 27 31C29 36 29 40 28 43Z" fill="#62c97a"/></g>
  <circle cx="22" cy="20" r="4.8" fill="#fff" stroke="#3a3357" stroke-width="2"/><circle cx="32" cy="20" r="4.4" fill="#fff" stroke="#3a3357" stroke-width="2"/><circle cx="23" cy="20.5" r="2.2" fill="#3a3357"/><circle cx="33" cy="20.5" r="2" fill="#3a3357"/></svg>`;

function start(ctx) {
  const { stage, audio } = ctx;
  let view = null, stop = null, cards = false;

  const button = document.createElement('button');
  button.className = 'view-switch';
  button.type = 'button';

  function show(asCards) {
    if (stop) stop();
    if (view) view.remove();
    ctx.setReprompt(null);
    cards = asCards;
    view = document.createElement('div');
    view.className = 'game-view';
    stage.prepend(view);
    button.innerHTML = cards ? DRAGON : CARDS;
    button.setAttribute('aria-label', cards ? 'Word fair' : 'Picture cards');
    stop = (cards ? openCards : openFair)({ ...ctx, stage: view });
  }
  button.addEventListener('pointerdown', ev => {
    ev.stopPropagation();
    audio.chime();
    show(!cards);
  });
  stage.append(button);
  show(isWindingDown());
  return () => { if (stop) stop(); };
}

export default { id: 'animals', title: 'My First Words', icon: ICON, start };
