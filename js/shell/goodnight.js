// The bedtime timer's goodnight screen; holding the moon unlocks it.

import * as audio from '../engine/audio.js';
import * as calm from '../engine/calm.js';
import { currentView, go, openScreen } from './screens.js';
import { baseVolume } from './settings.js';

const MOON_SVG = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M64 10 A40 40 0 1 0 90 66 A32 32 0 1 1 64 10 Z" fill="#fff3b0" stroke="#ffd54a" stroke-width="3"/>
  <circle cx="44" cy="62" r="5" fill="#f5df8a"/><circle cx="32" cy="42" r="3.5" fill="#f5df8a"/>
</svg>`;

// Twinkle, twinkle on the music-box bell — once, softly.
const LULLABY = [0, 0, 3, 3, 4, 4, 3];

export function showGoodnight() {
  const s = openScreen('goodnight', 'goodnight');
  const stars = Array.from({ length: 26 }, () =>
    `<span class="gn-star" style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 62).toFixed(1)}%;animation-delay:${(Math.random() * 3).toFixed(2)}s"></span>`).join('');
  s.innerHTML = `
    <div class="gn-sky">${stars}</div>
    <button class="gn-moon" aria-label="Grown-ups: hold the moon for two seconds to keep playing">${MOON_SVG}</button>
    <img class="gn-sleeper" src="assets/mascot_winter_sleep.PNG" alt="">
    <div class="gn-title">Goodnight!</div>
    <div class="gn-hint">Grown-ups: hold the moon to keep playing</div>`;
  if (audio.isRunning()) {
    LULLABY.forEach((step, i) => setTimeout(() => {
      if (currentView() === 'goodnight') audio.bell(step);
    }, 400 + i * 650));
  }
  const moon = s.querySelector('.gn-moon');
  let hold = null;
  const cancel = () => { clearTimeout(hold); hold = null; moon.classList.remove('holding'); };
  moon.addEventListener('pointerdown', e => {
    e.preventDefault();
    cancel();
    moon.classList.add('holding');
    hold = setTimeout(() => {
      hold = null;
      calm.unlockGoodnight();
      audio.setVolume(baseVolume());
      audio.chime();
      go('menu');
    }, 2000);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => moon.addEventListener(ev, cancel));
}
