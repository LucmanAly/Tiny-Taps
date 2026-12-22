// The animated opening, with a plain tap-to-start splash as its safety net.

import * as audio from '../engine/audio.js';
import * as speech from '../engine/speech.js';
import { children } from '../engine/children.js';
import { IntroScene, preloadMascots } from '../engine/intro.js';
import { go, openScreen } from './screens.js';

const LOGO_SVG = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="star-g" cx="40%" cy="32%" r="75%">
      <stop offset="0%" stop-color="#fff3b0"/>
      <stop offset="55%" stop-color="#ffd54a"/>
      <stop offset="100%" stop-color="#ffb627"/>
    </radialGradient>
    <linearGradient id="rb-1" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#ff9fce"/><stop offset="100%" stop-color="#ffb8d9"/></linearGradient>
    <linearGradient id="rb-2" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#ffcf6f"/><stop offset="100%" stop-color="#ffe08a"/></linearGradient>
    <linearGradient id="rb-3" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#8ad4f0"/><stop offset="100%" stop-color="#aee2f7"/></linearGradient>
  </defs>
  <path d="M6 92 A44 44 0 0 1 94 92" fill="none" stroke="url(#rb-1)" stroke-width="9" stroke-linecap="round"/>
  <path d="M16 92 A34 34 0 0 1 84 92" fill="none" stroke="url(#rb-2)" stroke-width="9" stroke-linecap="round"/>
  <path d="M26 92 A24 24 0 0 1 74 92" fill="none" stroke="url(#rb-3)" stroke-width="9" stroke-linecap="round"/>
  <circle cx="18" cy="24" r="3.6" fill="#fff" opacity="0.9"/>
  <circle cx="84" cy="30" r="2.6" fill="#fff" opacity="0.85"/>
  <circle cx="80" cy="14" r="2" fill="#fff" opacity="0.8"/>
  <path d="M50 8 L58.5 34 L86 34 L64 50 L72.5 76 L50 60 L27.5 76 L36 50 L14 34 L41.5 34 Z"
        fill="url(#star-g)" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="42" cy="46" r="3.2" fill="#3a3357"/>
  <circle cx="58" cy="46" r="3.2" fill="#3a3357"/>
  <circle cx="43.1" cy="44.9" r="1.05" fill="#fff"/>
  <circle cx="59.1" cy="44.9" r="1.05" fill="#fff"/>
  <path d="M43 55 Q50 61.5 57 55" fill="none" stroke="#3a3357" stroke-width="2.8" stroke-linecap="round"/>
  <circle cx="35" cy="52" r="4" fill="#ffb0a0" opacity="0.75"/>
  <circle cx="65" cy="52" r="4" fill="#ffb0a0" opacity="0.75"/>
</svg>`;

const HAND_SVG = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle cx="50" cy="50" r="20" fill="none" stroke="#fff" stroke-width="5" opacity="0.9"/>
  <circle cx="50" cy="50" r="34" fill="none" stroke="#fff" stroke-width="4" opacity="0.45"/>
  <circle cx="50" cy="50" r="10" fill="#fff" opacity="0.95"/>
</svg>`;

// Animated opening: the mascot walks in and conjures the logo, then hands off
// to the menu. Falls back to the old tap-to-start splash if anything about the
// intro fails, so the app can never be left with no way in.
export function showSplash() {
  const s = openScreen('splash', 'splash intro-screen');

  let handedOver = false;
  const toMenu = () => {
    if (handedOver) return;   // one hand-off only, however it was triggered
    handedOver = true;
    speech.init();
    // Several children on this device: ask who is playing first.
    go(children().length > 1 ? 'who' : 'menu');
  };

  // Any touch during the intro is also the audio-unlock gesture iOS needs.
  const unlockOnce = () => audio.unlock();
  s.addEventListener('pointerdown', unlockOnce, { once: true });

  try {
    // Mount immediately so the intro's own background is the first thing
    // painted; the sequence itself begins once the mascot art is ready.
    const scene = new IntroScene({ mount: s, onDone: toMenu });
    scene.start(preloadMascots());
  } catch (err) {
    console.warn('intro failed, falling back to splash', err);
    showStaticSplash(s, toMenu);
  }
}

// The pre-existing static splash, kept as the safety net.
function showStaticSplash(s, done) {
  s.innerHTML = `
    <div class="logo">${LOGO_SVG}</div>
    <h1>Tiny Taps</h1>
    <div class="start-hint">${HAND_SVG}</div>`;
  s.addEventListener('pointerdown', () => {
    audio.unlock();
    audio.chime();
    done();
  }, { once: true });
}
