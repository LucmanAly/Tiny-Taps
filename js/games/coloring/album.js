// The album: every finished picture of the child who is playing. A touch makes a
// picture dance; a grown-up can hold the arrow to save one as an image.

import { animal } from '../../data/animals.js';
import { PAGES } from './pages.js';
import { renderPng, savedPictures, sharePng } from './store.js';

const SAVE_ICON = `
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M12 4 V14 M7.5 10 L12 14.5 L16.5 10" fill="none" stroke="#3a3357" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M5 16.5 V19 H19 V16.5" fill="none" stroke="#3a3357" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

// Opens it over the game; `closed` is called when it goes away. Returns a way to
// close it.
export function openAlbum(audio, closed) {
  const shown = savedPictures().slice().reverse(), overlay = document.createElement('div');
  overlay.className = 'gallery-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Saved coloring pictures');
  const cells = shown.length
    ? shown.map((picture, n) => `<div class="gallery-cell" data-n="${n}">${picture.svg}<button type="button" class="gallery-save" data-n="${n}" aria-label="Hold to save as an image" title="Hold to save as an image">${SAVE_ICON}</button></div>`).join('')
    : '<div class="gallery-empty">Color a picture and tap the star to keep it here!</div>';
  overlay.innerHTML = `
    <div class="gallery-panel">
      <div class="gallery-grid">${cells}</div>
      <p class="gallery-hint">${shown.length ? 'Grown-ups: hold ⤓ on a picture to save it as an image.' : ''}</p>
      <button type="button" class="big-btn gallery-close" aria-label="Close saved pictures">✕</button>
    </div>`;
  document.body.appendChild(overlay);

  overlay.querySelectorAll('.gallery-cell').forEach(cell => {
    const picture = shown[Number(cell.dataset.n)], page = PAGES.find(p => p.id === picture.id) || PAGES.find(p => p.name === picture.name);
    const sound = page && (page.sound || (animal(page.id) || {}).sound);
    if (sound) audio.load(`coloring:${page.id}`, sound);
    cell.addEventListener('click', ev => {
      if (ev.target.closest('.gallery-save')) return;
      cell.classList.remove('dance'); void cell.offsetWidth; cell.classList.add('dance');
      audio.boing();
      if (sound) audio.playVoice(`coloring:${page.id}`, { channel: 'animal', volume: 0.8 }); else audio.giggle();
    });
  });
  // Saving is a hold (so a toddler's tap never opens a share sheet). The PNG
  // starts rendering on press and is shared on release, which keeps the share
  // call inside a real user gesture as iOS requires.
  overlay.querySelectorAll('.gallery-save').forEach(button => {
    const picture = shown[Number(button.dataset.n)];
    let pressedAt = 0, rendering = null;
    button.addEventListener('pointerdown', () => {
      pressedAt = performance.now();
      button.classList.add('holding');
      rendering = renderPng(picture.svg);
      rendering.catch(() => {});
    });
    button.addEventListener('pointerup', async () => {
      if (!pressedAt) return;
      const held = performance.now() - pressedAt;
      pressedAt = 0;
      button.classList.remove('holding');
      if (held < 650 || !rendering) return;
      try { await sharePng(await rendering, picture.name); } catch (e) { console.warn('Picture could not be saved', e); }
    });
    for (const e of ['pointercancel', 'pointerleave']) button.addEventListener(e, () => { pressedAt = 0; button.classList.remove('holding'); });
  });
  const close = () => { if (!overlay.isConnected) return; overlay.remove(); closed(); };
  const cross = overlay.querySelector('.gallery-close');
  cross.addEventListener('click', close);
  overlay.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
  cross.focus();
  return close;
}
