// The game menu and the "Who's playing?" screen in front of it.

import * as audio from '../engine/audio.js';
import * as calm from '../engine/calm.js';
import { children, activeChild, setActive, avatarArt, displayName } from '../engine/children.js';
import { pick } from '../engine/rand.js';
import { addTap } from '../engine/ui.js';
import { makeCreditsButton } from './credits.js';
import { el, esc } from './dom.js';
import { ACCENTS, menuGames, mixPool, profile } from './library.js';
import { go, openScreen } from './screens.js';
import { mixEnabled, showSettings } from './settings.js';

/* ---------------- who's playing ---------------- */

export function showWhoIsPlaying() {
  const s = openScreen('who', 'menu who-screen');
  el('div', 'menu-title', s).textContent = 'Who’s playing?';
  const grid = el('div', 'who-grid', s);
  const playing = activeChild().id;
  children().forEach(child => {
    const card = el('button', 'who-card' + (child.id === playing ? ' current' : ''), grid);
    card.innerHTML = `<span class="who-avatar"><img src="${avatarArt(child)}" alt=""></span><span class="who-name">${esc(displayName(child))}</span>`;
    addTap(card, () => {
      setActive(child.id);
      audio.chime();
      go('menu');
    });
  });
  makeSettingsButton(s);
}

/* ---------------- menu ---------------- */

export function showMenu(showAll = false) {
  const s = openScreen('menu', 'menu');
  const windingDown = calm.isWindingDown();
  if (windingDown) showAll = false;
  el('div', 'menu-title', s).textContent = windingDown ? '🌙 Wind-down time' : showAll ? 'All games' : profile().label;
  const grid = el('div', 'menu-grid', s);
  const { visible, hasMore } = menuGames(showAll);

  for (const game of visible) {
    const card = el('button', 'menu-card', grid);
    card.dataset.game = game.id;
    card.style.backgroundColor = ACCENTS[game.id] || '#ffffff';
    card.innerHTML = `<div class="card-icon">${game.icon}</div><div class="card-label">${game.title}</div>`;
    addTap(card, () => {
      audio.pop();
      go('game', game);
    });
  }
  if (!showAll && hasMore) {
    const more = el('button', 'menu-card more-card', grid);
    more.innerHTML = '<div class="card-icon more-dots">•••</div><div class="card-label">More Games</div>';
    addTap(more, () => go('menu', true));
  }
  if (showAll) {
    const back = el('button', 'menu-card more-card', grid);
    back.innerHTML = '<div class="card-icon more-dots">⌂</div><div class="card-label">My Games</div>';
    addTap(back, () => go('menu'));
  }
  if (mixEnabled()) makeMixButton(s);
  if (children().length > 1) makeChildChip(s);
  makeCreditsButton(s);
  makeSettingsButton(s);
}

// Who is playing, top-left of the menu; a tap goes back to choosing.
function makeChildChip(parent) {
  const child = activeChild();
  const chip = el('button', 'child-chip', parent);
  chip.setAttribute('aria-label', `${displayName(child)} is playing. Change child`);
  chip.innerHTML = `<img src="${avatarArt(child)}" alt=""><span>${esc(displayName(child))}</span>`;
  addTap(chip, () => {
    audio.pop();
    go('who');
  });
}

const GEAR_ICON = `
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 8.5 A3.5 3.5 0 1 0 12 15.5 A3.5 3.5 0 1 0 12 8.5 Z M12 2.8 L13 5.6 A6.6 6.6 0 0 1 15.4 6.6 L18.2 5.5 L20.5 8.4 L18.4 10.5 A6.8 6.8 0 0 1 18.4 13.5 L20.5 15.6 L18.2 18.5 L15.4 17.4 A6.6 6.6 0 0 1 13 18.4 L12 21.2 L11 18.4 A6.6 6.6 0 0 1 8.6 17.4 L5.8 18.5 L3.5 15.6 L5.6 13.5 A6.8 6.8 0 0 1 5.6 10.5 L3.5 8.4 L5.8 5.5 L8.6 6.6 A6.6 6.6 0 0 1 11 5.6 Z"
        fill="none" stroke="#3a3357" stroke-width="1.8" stroke-linejoin="round"/>
</svg>`;

function makeSettingsButton(parent) {
  const btn = el('button', 'settings-btn', parent);
  btn.innerHTML = GEAR_ICON;
  btn.title = 'Parent settings';
  btn.addEventListener('pointerdown', e => {
    e.stopPropagation();
    showSettings();
  });
}

function makeMixButton(parent) {
  const btn = el('button', 'mix-btn', parent);
  btn.textContent = '▶ Mix';
  btn.addEventListener('pointerdown', e => {
    e.stopPropagation();
    const pool = mixPool();
    if (pool.length) go('game', pick(pool), true);
  });
}
