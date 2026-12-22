// The quiet side of My First Words: one picture card at a time. Tapping the
// picture says its name; swiping left or right turns the cards, around and
// around. A corner panel picks the deck, which the fair then uses too.

import { FIRST_WORD_CATEGORIES, WORDS } from '../../data/words.js';
import { childKey } from '../../engine/children.js';
import { preloadImages } from '../../engine/intro.js';
import { shuffle } from '../../engine/rand.js';
import { fadeSwap } from '../../engine/ui.js';

// The deck picker adds a mixed "All" on top of the three decks.
const CATEGORIES = { ...FIRST_WORD_CATEGORIES, all: WORDS };
const CATEGORY_OPTIONS = [
  { id: 'animals', label: 'Animals', icon: '🐾' },
  { id: 'shark-family', label: 'Shark Family', icon: '🦈' },
  { id: 'objects', label: 'Objects', icon: '🧸' },
  { id: 'all', label: 'All', icon: '🔀' },
];
export const DECK_KEY = 'tiny-taps:first-words-category';

function savedCategory() {
  try {
    const saved = localStorage.getItem(childKey(DECK_KEY));
    if (CATEGORIES[saved]) return saved;
  } catch (_) { /* storage can be unavailable in private browsing */ }
  return 'animals';
}

// Opens the cards on a stage of their own. Returns its cleanup.
export function openCards(ctx) {
  const { stage, audio, speech } = ctx;
  let alive = true;

  let category = savedCategory();
  let order = shuffle(CATEGORIES[category]);
  let i = 0;
  let pointerStart = null;
  const objectMask = document.createElement('canvas');
  const objectMaskCtx = objectMask.getContext('2d', { willReadFrequently: true });
  let objectMaskSrc = '';

  const card = document.createElement('div');
  card.className = 'animals-card';
  // 'none', not 'pan-y': the stage never scrolls (every other tappable game
  // element uses 'none' too — see addTap()'s comment in engine/ui.js). With
  // any panning left to the browser, iOS can hand a real finger's natural
  // jitter off to native gesture handling before a matching pointerup ever
  // reaches us, silently swallowing the tap that's supposed to speak the
  // animal's name — invisible with a mouse or a synthetic, jitter-free tap,
  // but reproducible on an actual touchscreen.
  stage.style.touchAction = 'none';
  const img = document.createElement('img');
  img.className = 'animals-photo';
  img.alt = '';
  img.draggable = false;
  const label = document.createElement('div');
  label.className = 'animals-label';
  card.appendChild(img);
  card.appendChild(label);

  const wrap = document.createElement('div');
  wrap.className = 'animals-wrap';
  wrap.appendChild(card);
  stage.appendChild(wrap);

  const config = document.createElement('div');
  config.className = 'words-config';
  const configButton = document.createElement('button');
  configButton.className = 'words-config-button';
  configButton.type = 'button';
  configButton.textContent = '⚙';
  configButton.setAttribute('aria-label', 'Choose flashcard category');
  configButton.setAttribute('aria-expanded', 'false');
  const categoryPanel = document.createElement('div');
  categoryPanel.className = 'words-category-panel';
  categoryPanel.hidden = true;
  const categoryButtons = new Map();
  for (const option of CATEGORY_OPTIONS) {
    const button = document.createElement('button');
    button.className = 'words-category-button';
    button.type = 'button';
    button.dataset.category = option.id;
    button.innerHTML = `<span aria-hidden="true">${option.icon}</span><span>${option.label}</span>`;
    categoryPanel.appendChild(button);
    categoryButtons.set(option.id, button);
  }
  config.appendChild(categoryPanel);
  config.appendChild(configButton);
  stage.appendChild(config);

  function setConfigOpen(open) {
    categoryPanel.hidden = !open;
    configButton.setAttribute('aria-expanded', String(open));
    config.classList.toggle('open', open);
  }

  function renderCategoryButtons() {
    for (const [id, button] of categoryButtons) {
      const selected = id === category;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
  }

  function selectCategory(nextCategory) {
    if (!CATEGORIES[nextCategory] || nextCategory === category) {
      setConfigOpen(false);
      return;
    }
    category = nextCategory;
    try { localStorage.setItem(childKey(DECK_KEY), category); } catch (_) { /* optional */ }
    order = shuffle(CATEGORIES[category]);
    i = 0;
    speech.stop();
    audio.stopPlayback();
    renderCategoryButtons();
    setConfigOpen(false);
    fadeSwap(card, render);
  }

  // The category controls sit inside the full-screen swipe surface. Keep their
  // pointer sequence local so choosing a deck can never turn into a card swipe.
  for (const eventName of ['pointerdown', 'pointerup', 'pointercancel']) {
    config.addEventListener(eventName, e => e.stopPropagation());
  }
  configButton.addEventListener('click', () => setConfigOpen(categoryPanel.hidden));
  for (const [id, button] of categoryButtons) {
    button.addEventListener('click', () => selectCategory(id));
  }
  renderCategoryButtons();

  function render() {
    const a = order[i];
    objectMaskSrc = '';
    img.src = a.photo;
    img.alt = a.name;
    label.textContent = a.name;
    if (a.voice) audio.load(a.voiceKey, a.voice);
  }

  function prepareObjectMask() {
    if (!objectMaskCtx || !img.complete || !img.naturalWidth || !img.naturalHeight) return false;
    if (objectMaskSrc === img.currentSrc) return true;
    objectMask.width = img.naturalWidth;
    objectMask.height = img.naturalHeight;
    objectMaskCtx.clearRect(0, 0, objectMask.width, objectMask.height);
    objectMaskCtx.drawImage(img, 0, 0);
    objectMaskSrc = img.currentSrc;
    return true;
  }

  // PNG cards can have a large transparent square around the pictured object.
  // Map the touch through object-fit: contain and check the source pixel so
  // only the visible object speaks; opaque JPG photos naturally count across
  // their whole displayed image.
  function touchesObject(clientX, clientY) {
    const rect = img.getBoundingClientRect();
    if (
      clientX < rect.left || clientX > rect.right ||
      clientY < rect.top || clientY > rect.bottom
    ) return false;
    if (!prepareObjectMask()) return true;

    const scale = Math.min(rect.width / img.naturalWidth, rect.height / img.naturalHeight);
    const drawnWidth = img.naturalWidth * scale;
    const drawnHeight = img.naturalHeight * scale;
    const x = clientX - rect.left - (rect.width - drawnWidth) / 2;
    const y = clientY - rect.top - (rect.height - drawnHeight) / 2;
    if (x < 0 || y < 0 || x >= drawnWidth || y >= drawnHeight) return false;

    try {
      const sourceX = Math.min(img.naturalWidth - 1, Math.floor(x / scale));
      const sourceY = Math.min(img.naturalHeight - 1, Math.floor(y / scale));
      return objectMaskCtx.getImageData(sourceX, sourceY, 1, 1).data[3] >= 24;
    } catch (_) {
      // Same-origin bundled images should always be readable. If a future
      // source is not, keep the image rectangle usable rather than going mute.
      return true;
    }
  }

  function go(delta) {
    if (!alive) return;
    i = (i + delta + order.length) % order.length;
    speech.stop();
    audio.stopPlayback();
    fadeSwap(card, render);
  }

  async function speakCurrent() {
    if (!alive) return;
    const a = order[i];
    card.classList.remove('wiggle');
    void card.offsetWidth;
    card.classList.add('wiggle');
    speech.stop();
    audio.unlock();
    audio.pop();
    const loaded = await audio.load(a.voiceKey, a.voice);
    if (!alive || order[i] !== a || !loaded) return;
    await audio.play(a.voiceKey, { rate: speech.getUserRate() });
  }

  stage.addEventListener('pointerdown', e => {
    if (!alive || !e.isPrimary) return;
    if (!categoryPanel.hidden) {
      pointerStart = null;
      setConfigOpen(false);
      return;
    }
    pointerStart = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      onObject: touchesObject(e.clientX, e.clientY),
    };
    try { stage.setPointerCapture(e.pointerId); } catch (_) { /* optional */ }
  });

  stage.addEventListener('pointerup', e => {
    if (!alive || !pointerStart || pointerStart.id !== e.pointerId) return;
    const dx = e.clientX - pointerStart.x;
    const dy = e.clientY - pointerStart.y;
    const startedOnObject = pointerStart.onObject;
    pointerStart = null;
    try { stage.releasePointerCapture(e.pointerId); } catch (_) { /* optional */ }

    const horizontalSwipe = Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.25;
    if (horizontalSwipe) {
      // Swipe left = next; swipe right = previous. The modulo in go() means
      // swiping right from the first card opens the last card, and vice versa.
      go(dx < 0 ? 1 : -1);
    } else if (
      startedOnObject &&
      Math.abs(dx) < 18 && Math.abs(dy) < 18 &&
      touchesObject(e.clientX, e.clientY)
    ) {
      speakCurrent();
    }
  });

  stage.addEventListener('pointercancel', () => { pointerStart = null; });

  preloadImages(Object.fromEntries(WORDS.map(a => [a.id, a.photo])), 0)
    .then(() => { if (alive) render(); });
  render();

  return () => { alive = false; pointerStart = null; };
}
