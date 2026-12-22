// The shell around a running game: Home, mute, and the context it is given.

import * as audio from '../engine/audio.js';
import * as calm from '../engine/calm.js';
import * as celebrate from '../engine/celebrate.js';
import * as progress from '../engine/progress.js';
import * as speech from '../engine/speech.js';
import { pick } from '../engine/rand.js';
import { el } from './dom.js';
import { mixPool } from './library.js';
import { go, onLeave, openScreen, setReprompt } from './screens.js';

const HOME_ICON = `
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M3 11.5 12 4l9 7.5" fill="none" stroke="#3a3357" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M5.5 10.5V20h13v-9.5" fill="none" stroke="#3a3357" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

function makeHomeButton(parent) {
  const btn = el('button', 'home-btn', parent);
  btn.innerHTML = HOME_ICON;
  btn.addEventListener('pointerdown', e => {
    e.stopPropagation();
    audio.chime();
    go('menu');
  });
  return btn;
}

const SOUND_ON_ICON = `
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="#3a3357"/>
  <path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="#3a3357" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M19 6a9 9 0 0 1 0 12" fill="none" stroke="#3a3357" stroke-width="2.2" stroke-linecap="round" opacity="0.6"/>
</svg>`;
const SOUND_OFF_ICON = `
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="#3a3357"/>
  <path d="M16 9l5 6M21 9l-5 6" stroke="#c0392b" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;

// Per-game mute toggle — a parent can silence just the game in progress
// without leaving it to open Parent Settings. Always resets to unmuted for
// the next game so it never accidentally leaves the whole app silent.
function makeMuteButton(parent) {
  const btn = el('button', 'mute-btn', parent);
  const render = () => { btn.innerHTML = audio.isMuted() ? SOUND_OFF_ICON : SOUND_ON_ICON; };
  render();
  btn.addEventListener('pointerdown', e => {
    e.stopPropagation();
    const next = !audio.isMuted();
    if (next) speech.stop();
    audio.setMuted(next);
    calm.rememberMute(next);
    if (!next) audio.chime();
    render();
  });
  return btn;
}

let lastStart = 0;

export function startGame(game, mix = false) {
  // Toddlers tap with several fingers at once — don't start a game twice.
  const now = performance.now();
  if (now - lastStart < 600) return;
  lastStart = now;

  // Unmuted for every new game, unless a parent asked to keep a mute.
  audio.setMuted(calm.savedMute());
  const s = openScreen('game', 'game-screen');
  const stage = el('div', 'game-stage', s);
  makeHomeButton(s);
  makeMuteButton(s);
  progress.start(game.id);

  const ctx = {
    stage,
    audio,
    speech,
    celebrate,
    setReprompt,
    exitToMenu: () => go('menu'),
    difficulty: () => progress.level(game.id),
    recordOutcome: (correct, detail) => progress.outcome(game.id, correct, detail),
  };
  const cleanup = game.start(ctx) || null;
  if (!mix) { onLeave(cleanup); return; }
  const mixTimer = setTimeout(() => {
    const pool = mixPool(game.id);
    if (pool.length) go('game', pick(pool), true);
  }, 90000);
  onLeave(() => { clearTimeout(mixTimer); if (cleanup) cleanup(); });
}
