// Paint Pots: a snow-white studio and a lot of paint. Two paints jump into the
// big pot, a finger stirs them until they explode in a new color, and with that
// color a huge plaster animal is painted and comes alive:
// js/games/paintpots/studio.js. The picture button swaps the studio for a quiet
// sheet of paper to paint on with a finger (paper.js).
//
// The only words are the recorded names of the colors.

import { isWindingDown } from '../engine/calm.js';
import { openPaper } from './paintpots/paper.js';
import { openStudio } from './paintpots/studio.js';

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="ppWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#eaf6ff"/></linearGradient>
    <clipPath id="ppCard"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath></defs>
  <g clip-path="url(#ppCard)">
    <rect x="8" y="8" width="84" height="84" fill="url(#ppWall)"/>
    <path d="M50 52C38 44 30 30 14 28C22 22 30 22 36 26C32 16 34 10 40 6C42 16 46 20 50 22C54 14 62 8 72 10C66 16 64 22 65 27C74 22 84 24 90 32C74 32 62 44 50 52Z" fill="#ff8c1a" stroke="#cf5f06" stroke-width="2.2" stroke-linejoin="round"/>
    <g fill="#ff8c1a" stroke="#cf5f06" stroke-width="2"><circle cx="20" cy="44" r="5"/><circle cx="82" cy="46" r="4.500"/><circle cx="24" cy="14" r="3.500"/><circle cx="84" cy="18" r="3.500"/></g>
    <g stroke="#6b4a3a" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M20 60Q8 60 11 68Q13 74 22 73M80 60Q92 60 89 68Q87 74 78 73" fill="none" stroke-width="5"/>
      <path d="M18 54Q15 84 30 90Q50 98 70 90Q85 84 82 54Z" fill="#fbf9ff"/>
      <ellipse cx="50" cy="54" rx="33" ry="9.500" fill="#fff"/>
    </g>
    <ellipse cx="50" cy="54.500" rx="27.500" ry="6.500" fill="#ff8c1a" stroke="#cf5f06" stroke-width="1.8"/>
    <path d="M27 58V69a3 3 0 0 0 6 0V60M62 61V74a3.200 3.200 0 0 0 6.400 0V60" fill="#ff8c1a" stroke="#cf5f06" stroke-width="1.6"/>
    <g fill="#fff" stroke="#3a3357" stroke-width="1.8"><circle cx="42" cy="72" r="6"/><circle cx="58" cy="72" r="6"/></g><circle cx="43" cy="71" r="3.200" fill="#3a3357"/><circle cx="59" cy="71" r="3.200" fill="#3a3357"/>
    <path d="M42 81H58A8 8 0 0 1 42 81Z" fill="#8c3047" stroke="#3a3357" stroke-width="1.8" stroke-linejoin="round"/>
  </g>
</svg>`;

const PAPER = `
<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="5" width="36" height="38" rx="5" fill="#fff" stroke="#3a3357" stroke-width="2.6"/><g fill="none" stroke-width="7" stroke-linecap="round"><path d="M14 17Q22 9 33 16" stroke="#f0453a"/><path d="M15 34Q28 38 34 28" stroke="#2f7cf0"/><path d="M14 26Q22 20 33 24" stroke="#ffd23f"/></g></svg>`;
const POT = `
<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 24C17 20 15 12 7 11C14 6 19 8 21 11C21 6 24 4 27 3C27 8 29 10 31 11C35 7 40 8 42 11C34 13 31 20 24 24Z" fill="#ff8c1a" stroke="#3a3357" stroke-width="2" stroke-linejoin="round"/><path d="M8 24Q6 41 15 43Q24 46 33 43Q42 41 40 24Z" fill="#fff" stroke="#3a3357" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="24" cy="24" rx="16" ry="4.600" fill="#ff8c1a" stroke="#3a3357" stroke-width="2.4"/><circle cx="19" cy="34" r="2.400" fill="#3a3357"/><circle cx="29" cy="34" r="2.400" fill="#3a3357"/><path d="M20 38Q24 41 28 38" fill="none" stroke="#3a3357" stroke-width="2.200" stroke-linecap="round"/></svg>`;

function start(ctx) {
  const { stage, audio } = ctx;
  let view = null, stop = null, paper = false;

  const button = document.createElement('button');
  button.className = 'view-switch';
  button.type = 'button';

  function show(asPaper) {
    if (stop) stop();
    if (view) view.remove();
    ctx.setReprompt(null);
    paper = asPaper;
    view = document.createElement('div');
    view.className = 'game-view';
    stage.prepend(view);
    button.innerHTML = paper ? POT : PAPER;
    button.setAttribute('aria-label', paper ? 'Paint studio' : 'Finger painting');
    stop = (paper ? openPaper : openStudio)({ ...ctx, stage: view });
  }
  button.addEventListener('pointerdown', ev => {
    ev.stopPropagation();
    audio.chime();
    show(!paper);
  });
  stage.append(button);
  show(isWindingDown());
  return () => { if (stop) stop(); };
}

export default { id: 'paintpots', title: 'Paint Pots', icon: ICON, start };
