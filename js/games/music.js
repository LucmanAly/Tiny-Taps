// Music: a festival of animals (music/concert.js). Whoever is touched leaps onto
// the stage and plays, until the whole screen dances. The picture button opens
// the quiet rainbow xylophone with the tunes a child has kept
// (music/xylophone.js), which comes first near bedtime.

import { isWindingDown } from '../engine/calm.js';
import { openConcert } from './music/concert.js';
import { BARS_ICON, openXylophone } from './music/xylophone.js';

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <path d="M30 4L4 62H46ZM70 4L96 62H54Z" fill="#ffd84a" opacity=".55"/>
  <circle cx="30" cy="7" r="6" fill="#ff5fa8" stroke="#3a3357" stroke-width="3"/><circle cx="70" cy="7" r="6" fill="#5fb8f0" stroke="#3a3357" stroke-width="3"/>
  <g stroke="#3a3357" stroke-width="3.400" stroke-linejoin="round" stroke-linecap="round">
    <path d="M14 45L24 92M86 45L76 92" fill="none"/>
    <ellipse cx="15" cy="44" rx="13" ry="4" fill="#ffc93a" transform="rotate(-10 15 44)"/><ellipse cx="85" cy="44" rx="13" ry="4" fill="#ffc93a" transform="rotate(10 85 44)"/>
    <path d="M22 50V62Q34 68 46 62V50ZM54 50V62Q66 68 78 62V50Z" fill="#ff5f7a"/>
    <ellipse cx="34" cy="50" rx="12" ry="4.500" fill="#fff6e8"/><ellipse cx="66" cy="50" rx="12" ry="4.500" fill="#fff6e8"/>
    <circle cx="50" cy="73" r="22" fill="#d8324f"/><circle cx="50" cy="73" r="16.500" fill="#fff6e8"/>
    <path d="M50 62L53.400 69.500L61.500 70.300L55.400 75.700L57.200 83.700L50 79.500L42.800 83.700L44.600 75.700L38.500 70.300L46.600 69.500Z" fill="#ffc93a" stroke-width="2.200"/>
  </g>
  <path d="M46 34V19L60 15V30" fill="none" stroke="#3a3357" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="42.500" cy="34" rx="5" ry="4" fill="#3a3357"/><ellipse cx="56.500" cy="30" rx="5" ry="4" fill="#3a3357"/>
</svg>`;

function start(ctx) {
  const { stage, audio } = ctx;
  let view = null, stop = null, calm = false;

  const button = document.createElement('button');
  button.className = 'view-switch';
  button.type = 'button';

  function show(quiet) {
    if (stop) stop();
    if (view) view.remove();
    ctx.setReprompt(null);
    calm = quiet;
    view = document.createElement('div');
    view.className = 'game-view';
    stage.prepend(view);
    button.innerHTML = calm ? ICON : BARS_ICON;
    button.setAttribute('aria-label', calm ? 'Concert' : 'Xylophone');
    stop = (calm ? openXylophone : openConcert)({ ...ctx, stage: view });
  }
  button.addEventListener('pointerdown', ev => {
    ev.stopPropagation();
    audio.chime();
    show(!calm);
  });
  stage.append(button);
  show(isWindingDown());
  return () => { if (stop) stop(); };
}

export default { id: 'music', title: 'Music', icon: ICON, start };
