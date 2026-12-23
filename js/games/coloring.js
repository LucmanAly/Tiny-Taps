// Coloring: a doodle world, a box of crayons with faces, and pictures that jump off
// the paper once they have color: js/games/coloring/room.js. The picture button
// opens all pages (picker.js), the frame the album of finished ones (album.js).
//
// No words at all: animal recordings and sounds worked out in code.

import { openAlbum } from './coloring/album.js';
import { createPicker } from './coloring/picker.js';
import { openRoom } from './coloring/room.js';

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="coCard"><rect x="8" y="8" width="84" height="84" rx="20"/></clipPath></defs>
  <g clip-path="url(#coCard)">
    <rect x="8" y="8" width="84" height="84" fill="#fffdf8"/>
    <path d="M8 8H60Q52 24 56 40Q44 52 48 66Q36 78 38 92H8Z" fill="#8fdcff"/><path d="M8 70Q28 58 47 66Q36 78 38 92H8Z" fill="#8fd86a"/>
    <path d="M60 8Q52 24 56 40Q44 52 48 66Q36 78 38 92" fill="none" stroke="#ff8a3c" stroke-width="4"/><path d="M65 8Q57 24 61 41Q49 54 53 67Q41 79 43 92" fill="none" stroke="#ffd93a" stroke-width="4"/><path d="M70 8Q62 25 66 42Q54 55 58 68Q46 80 48 92" fill="none" stroke="#ff5a8a" stroke-width="4"/>
    <circle cx="22" cy="24" r="9" fill="#ffd93a" stroke="#3a3357" stroke-width="2.6"/>
    <g fill="none" stroke="#b4aecb" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M74 26Q70 18 78 18Q82 12 88 18Q96 18 92 26Z"/><path d="M60 88Q76 76 94 84"/></g>
  </g>
  <g transform="rotate(38 58 54)" stroke="#3a3357" stroke-width="3.4" stroke-linejoin="round"><path d="M50 30L54 15Q58 9 62 15L66 30Z" fill="#ff3b74"/><rect x="43" y="30" width="30" height="58" rx="8" fill="#ff3b74"/><g fill="#fff" stroke-width="2.4"><circle cx="52" cy="50" r="6"/><circle cx="64" cy="50" r="6"/></g><path d="M52 61Q58 68 64 61" fill="none" stroke-linecap="round"/></g>
  <g fill="#3a3357"><circle cx="58" cy="50" r="2.600"/><circle cx="66" cy="57" r="2.600"/></g>
</svg>`;

const PAGES_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#3a3357" stroke-width="2.6" stroke-linejoin="round"><rect x="16" y="5" width="25" height="30" rx="4" fill="#ffd93a"/><rect x="7" y="12" width="26" height="31" rx="4" fill="#fff"/><path d="M12 36L18 27L22 32L26 25L30 36Z" fill="#7fd062"/><circle cx="17" cy="20" r="3" fill="#ff5a5a"/></g></svg>';
const FRAME_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5L14 14M24 5L34 14" fill="none" stroke="#3a3357" stroke-width="2.6"/><rect x="6" y="13" width="36" height="30" rx="4" fill="#ffb03a" stroke="#3a3357" stroke-width="2.6"/><rect x="12" y="19" width="24" height="18" rx="2" fill="#dff5ff" stroke="#3a3357" stroke-width="2.2"/><path d="M24 34C17 29 18 23 24 26C30 23 31 29 24 34Z" fill="#ff3b74"/></svg>';

function start(ctx) {
  const { stage, audio } = ctx;
  let closeAlbum = null;
  const tools = document.createElement('div');
  tools.className = 'cz-tools';
  const button = (cls, label, icon, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `cz-tool ${cls}`; b.innerHTML = icon; b.setAttribute('aria-label', label);
    b.addEventListener('click', () => { audio.pop(); fn(); });
    tools.append(b);
    return b;
  };
  const room = openRoom(ctx, { onPage: () => {} });
  const picker = createPicker(stage, { audio, choose: page => room.go(page), category: () => room.category, changed: id => room.setCategory(id) });
  picker.onclose = () => room.pause(false);
  button('gallery-btn', 'View saved pictures', FRAME_ICON, () => { if (closeAlbum) return; room.pause(true); closeAlbum = openAlbum(audio, () => { closeAlbum = null; room.pause(false); }); });
  button('coloring-pictures-toggle', 'Choose a picture', PAGES_ICON, () => { room.pause(true); picker.open(room.page, room.drafts); });
  stage.append(tools);
  return () => { if (closeAlbum) closeAlbum(); room.stop(); };
}

export default { id: 'coloring', title: 'Coloring', icon: ICON, start };
