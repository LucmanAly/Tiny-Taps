// Silly Faces: a theatre full of rubber faces. Animals throw eyes, noses,
// mouths and hats at a blank head until it comes alive and does something as big
// as the screen: js/games/faces/show.js. The picture button swaps the theatre
// for a quiet dressing room with a mirror and every part there is (mirror.js).
//
// There are no words: only sounds, and children who laugh (recorded).

import { isWindingDown } from '../engine/calm.js';
import { childKey } from '../engine/children.js';
import { pick } from '../engine/rand.js';
import { HEAD } from './faces/heads.js';
import { openMirror } from './faces/mirror.js';
import { PART } from './faces/parts.js';
import { openShow } from './faces/show.js';

const KEY = 'tinytaps-faces';
const MAX_PARTS = 16;

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="fcIc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b3fa6"/><stop offset="1" stop-color="#a77ae6"/></linearGradient><clipPath id="fcCard"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath></defs>
  <g clip-path="url(#fcCard)" stroke="#3a3357" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round">
    <rect x="8" y="8" width="84" height="84" fill="url(#fcIc)" stroke="none"/>
    <path d="M50 56L4 20V36ZM50 56L30 0H44ZM50 56L70 0H56ZM50 56L96 20V36ZM50 56L4 66V84ZM50 56L96 66V84Z" fill="#c3a0f2" opacity=".7" stroke="none"/>
    <path d="M8 6H24Q20 50 8 78ZM92 6H76Q80 50 92 78Z" fill="#d8263f"/>
    <path d="M50 28C76 28 82 44 80 62C79 82 66 92 50 92C34 92 21 82 20 62C18 44 24 28 50 28Z" fill="#7ed67e"/>
    <path d="M30 34C24 30 20 22 23 14C31 18 37 24 39 30ZM70 34C76 30 80 22 77 14C69 18 63 24 61 30Z" fill="#ffd54a"/>
    <circle cx="37" cy="49" r="11.500" fill="#fff"/><circle cx="64" cy="47" r="13.500" fill="#fff"/><circle cx="41" cy="52" r="5" fill="#3a3357"/><circle cx="59" cy="42" r="6" fill="#3a3357"/>
    <path d="M30 69Q50 63 72 68Q71 88 51 88Q32 87 30 69Z" fill="#7a2a3a"/><path d="M34 68.500Q50 64 68 67.500L66 74Q50 70 36 74.500Z" fill="#fff" stroke-width="1.600"/><path d="M42 84Q51 74 61 83Q52 91 42 84Z" fill="#ff8fa3" stroke-width="1.800"/>
    <circle cx="51" cy="61" r="8" fill="#f0453a"/><circle cx="48.500" cy="58.500" r="2.200" fill="#fff" stroke="none"/>
    <path d="M40 28L49 5L63 26Q51 31 40 28Z" fill="#62d9d0"/><circle cx="49" cy="6" r="4" fill="#ff9fce"/>
  </g>
</svg>`;
const MIRROR = `
<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="20" rx="16" ry="17.500" fill="#ffcf4a" stroke="#3a3357" stroke-width="2.600"/><ellipse cx="24" cy="20" rx="11.500" ry="13" fill="#dff3ff" stroke="#3a3357" stroke-width="2"/><path d="M20 37H28V41H34V45H14V41H20Z" fill="#ffcf4a" stroke="#3a3357" stroke-width="2.400" stroke-linejoin="round"/><circle cx="20" cy="17" r="2.300" fill="#3a3357"/><circle cx="28" cy="17" r="2.300" fill="#3a3357"/><path d="M18 23Q24 30 30 23" fill="none" stroke="#3a3357" stroke-width="2.400" stroke-linecap="round"/></svg>`;
const STAGE = `
<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="6" width="40" height="36" rx="5" fill="#8f63d6" stroke="#3a3357" stroke-width="2.600"/><path d="M5 8H16Q14 26 5 36ZM43 8H32Q34 26 43 36Z" fill="#d8263f" stroke="#3a3357" stroke-width="2.200" stroke-linejoin="round"/><circle cx="24" cy="27" r="10" fill="#7ed67e" stroke="#3a3357" stroke-width="2.400"/><circle cx="20.500" cy="25" r="2" fill="#3a3357"/><circle cx="27.500" cy="25" r="2" fill="#3a3357"/><path d="M19.500 30H28.500Q24 35 19.500 30Z" fill="#7a2a3a" stroke="#3a3357" stroke-width="1.600" stroke-linejoin="round"/></svg>`;

// What a child has made: the face from the dressing room, and the last three of
// the show. Older versions kept only { base, parts }, and still can read this.
function openBook() {
  const read = f => {
    if (!f || !HEAD.has(f.base) || !Array.isArray(f.parts)) return null;
    return { base: f.base, parts: f.parts.filter(p => p && PART.has(p.id) && Number.isFinite(p.x) && Number.isFinite(p.y)).slice(-MAX_PARTS).map(({ id, x, y }) => ({ id, x, y })) };
  };
  let own = null, wall = [], fresh = false;
  try {
    const saved = JSON.parse(localStorage.getItem(childKey(KEY)) || 'null');
    own = read(saved);
    if (saved && Array.isArray(saved.wall)) wall = saved.wall.map(read).filter(f => f && f.parts.length > 2).slice(-3);
  } catch (e) { /* a new book */ }
  const write = () => { try { localStorage.setItem(childKey(KEY), JSON.stringify({ ...(own || { base: 'kid', parts: [] }), wall })); } catch (e) { /* optional */ } };
  return {
    own: () => own || { base: 'kid', parts: [] },
    save(face) { own = face; fresh = true; write(); },
    keep(face) { wall = [...wall, face].slice(-3); write(); },
    // Who opens the show: the face just made at the mirror, or an old friend.
    star() {
      const mine = own && own.parts.length ? [own] : [], face = fresh && mine.length ? own : pick([...mine, ...wall]);
      fresh = false;
      return face ? { base: face.base, parts: face.parts.map(p => ({ ...p })) } : null;
    },
  };
}

function start(ctx) {
  const { stage, audio } = ctx, book = openBook();
  let view = null, stop = null, mirror = false;

  const button = document.createElement('button');
  button.className = 'view-switch';
  button.type = 'button';

  function show(quiet) {
    if (stop) stop();
    if (view) view.remove();
    ctx.setReprompt(null);
    mirror = quiet;
    view = document.createElement('div');
    view.className = 'game-view';
    stage.prepend(view);
    button.innerHTML = mirror ? STAGE : MIRROR;
    button.setAttribute('aria-label', mirror ? 'Theatre' : 'Dressing room');
    stop = (mirror ? openMirror : openShow)({ ...ctx, stage: view }, book);
  }
  button.addEventListener('pointerdown', ev => {
    ev.stopPropagation();
    audio.chime();
    show(!mirror);
  });
  stage.append(button);
  show(isWindingDown());
  return () => { if (stop) stop(); };
}

export default { id: 'faces', title: 'Silly Faces', icon: ICON, start };
