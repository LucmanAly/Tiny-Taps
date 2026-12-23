// Sticker Book: a pop-up book whose stickers come alive (js/games/stickers/book.js).
// The picture button opens the collection (album.js): every sticker there is, and the
// four pages to choose from.
//
// No words at all: animal recordings and sounds worked out in code.

import { openCollection } from './stickers/album.js';
import { openBook } from './stickers/book.js';

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="st-i" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0%" stop-color="#ffd54a"/><stop offset="100%" stop-color="#f0a416"/>
    </linearGradient>
  </defs>
  <rect x="14" y="12" width="72" height="76" rx="10" fill="#fff"/>
  <rect x="14" y="12" width="18" height="76" rx="9" fill="url(#st-i)"/>
  <path d="M60 28 L65 41 L79 41 L68 50 L72 63 L60 55 L48 63 L52 50 L41 41 L55 41 Z" fill="url(#st-i)"/>
  <circle cx="46" cy="74" r="7" fill="#7ed67e"/>
  <circle cx="66" cy="76" r="5" fill="#ff9fce"/>
</svg>`;

const ALBUM_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#3a3357" stroke-width="2.6" stroke-linejoin="round"><rect x="6" y="6" width="16" height="16" rx="4" fill="#ff8fc0"/><rect x="26" y="6" width="16" height="16" rx="4" fill="#ffd93a"/><rect x="6" y="26" width="16" height="16" rx="4" fill="#8fe0ff"/><path d="M34 25L37 31L43 32L38.500 36L40 42L34 39L28 42L29.500 36L25 32L31 31Z" fill="#7fd062"/></g></svg>';

function start(ctx) {
  const { stage, audio } = ctx;
  let closeAlbum = null;
  const book = openBook(ctx), b = document.createElement('button');
  b.type = 'button'; b.className = 'sb-album-btn'; b.innerHTML = ALBUM_ICON; b.setAttribute('aria-label', 'All stickers');
  b.addEventListener('click', () => { if (closeAlbum) return; audio.pop(); book.pause(true); closeAlbum = openCollection(stage, audio, { page: book.page, choose: id => book.go(id), close: () => { closeAlbum = null; book.pause(false); } }); });
  stage.append(b);
  return () => { if (closeAlbum) closeAlbum(); book.stop(); };
}

export default { id: 'stickers', title: 'Stickers', icon: ICON, start };
