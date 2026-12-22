// The one #screen element: which view is showing, how it is torn down, the
// idle re-prompt, and moving between views. app.js registers each view, so
// the views never have to import each other.

import * as audio from '../engine/audio.js';
import * as speech from '../engine/speech.js';
import * as calm from '../engine/calm.js';
import { el } from './dom.js';

const screenEl = document.getElementById('screen');
let view = 'splash';   // splash | who | menu | game | goodnight
let cleanup = null;
let repromptFn = null;
let repromptTimer = null;
const REPROMPT_MS = 9000;

export function currentView() { return view; }

/* ---------------- idle re-prompt ----------------
   A game can register something to repeat if the child goes quiet. Rubbing
   and holding is not quiet: nothing is repeated while a finger is down. (Safari
   can lose a lift, so a finger that has not moved for 30 s no longer counts.) */
const HELD_MS = 30000;
const fingers = new Set();
let lastTouch = 0;

function armReprompt(ms = REPROMPT_MS) {
  clearTimeout(repromptTimer);
  if (!repromptFn) return;
  repromptTimer = setTimeout(() => {
    const quiet = performance.now() - lastTouch;
    if (fingers.size && quiet < HELD_MS) { armReprompt(1000); return; }
    if (repromptFn) repromptFn();
    armReprompt();
  }, ms);
}
screenEl.addEventListener('pointerdown', e => {
  if (e.isPrimary) fingers.clear();
  fingers.add(e.pointerId);
  lastTouch = performance.now();
  armReprompt();
}, true);
screenEl.addEventListener('pointermove', () => { lastTouch = performance.now(); }, true);
// On the window: a finger may lift anywhere, also off an element that is gone.
for (const type of ['pointerup', 'pointercancel']) {
  window.addEventListener(type, e => { if (fingers.delete(e.pointerId)) armReprompt(); }, true);
}

export function setReprompt(fn) {
  repromptFn = fn;
  armReprompt();
}

/* ---------------- changing view ---------------- */

function clearScreen() {
  if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } }
  cleanup = null;
  repromptFn = null;
  clearTimeout(repromptTimer);
  speech.stop();
  audio.stopPlayback();
  screenEl.innerHTML = '';
}

// Tears down whatever is showing and returns a fresh full-size screen.
export function openScreen(name, className) {
  clearScreen();
  view = name;
  return el('div', `screen ${className}`, screenEl);
}

// What to run when the current view is left (a game's own cleanup).
export function onLeave(fn) {
  cleanup = fn || null;
}

const views = new Map();
export function registerViews(map) {
  for (const [name, show] of Object.entries(map)) views.set(name, show);
}

// Something that must not interrupt a child: runs in place of the menu the
// next time a game is left.
let afterGame = null;
export function whenGameEnds(fn) { afterGame = fn; }

// Shows a registered view. Once bedtime has come, every way in leads to the
// goodnight screen until a grown-up unlocks it.
export function go(name, ...args) {
  if (calm.goodnightLocked()) name = 'goodnight';
  if (name === 'menu' && view === 'game' && afterGame) return afterGame();
  return views.get(name)(...args);
}
