// The collection, for a quiet moment: every sticker there is, the ones still to come
// as shadows, and the four pages, any of which can be opened from here.

import { owned, playSticker, sticker, stickerArt, STICKER_SETS, TOTAL } from '../../engine/stickers.js';
import { TINT } from './art.js';
import { PAGES } from './scenes.js';

const FACE = { farm: 'cow', jungle: 'monkey', ocean: 'fish', space: 'toy:rocket' };

export function openCollection(stage, audio, { page, choose, close }) {
  const have = new Set(owned()), box = document.createElement('div'); box.className = 'sb-album'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'All stickers');
  const button = (cls, label, html, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.setAttribute('aria-label', label); b.addEventListener('click', fn); return b; };
  const done = () => { box.remove(); close(); }, head = document.createElement('div'), list = document.createElement('div'); head.className = 'sb-pages'; list.className = 'sb-sets';
  for (const id of PAGES) { const b = button('sb-page', id, stickerArt(sticker(FACE[id]), { cutout: true }), () => { audio.whoosh(); done(); choose(id); }); b.style.background = TINT[id]; b.classList.toggle('on', id === page); head.append(b); }
  for (const set of STICKER_SETS) {
    const grid = document.createElement('div'); grid.className = 'sb-set'; grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', set.label);
    for (const item of set.items) {
      const mine = have.has(item.id), b = button(`sticker-cell${mine ? ' earned' : ''}`, mine ? item.name : 'A sticker still to come', stickerArt(item, { cutout: true }), () => { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); if (mine) playSticker(audio, item); else audio.boing(); }); b.dataset.id = item.id; grid.append(b);
    }
    list.append(grid);
  }
  box.dataset.count = `${[...have].length}/${TOTAL}`; box.append(head, list, button('sb-close', 'Back to the page', '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 14L34 34M34 14L14 34" stroke="#3a3357" stroke-width="6" stroke-linecap="round"/></svg>', () => { audio.pop(); done(); }));
  stage.append(box);
  return () => box.remove();
}
