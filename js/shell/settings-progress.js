// Settings → View on-device progress.

import { games } from '../games/index.js';
import * as progress from '../engine/progress.js';
import { children, activeChild, displayName } from '../engine/children.js';
import { el, esc } from './dom.js';

export function showProgress(parentPanel) {
  const old = parentPanel.querySelector('.progress-box');
  if (old) { old.remove(); return; }
  const data = progress.read();
  const box = el('div', 'progress-box', parentPanel);
  const ranked = games.map(g => ({ ...g, ...(data.games[g.id] || {}) }))
    .filter(g => g.plays).sort((a, b) => b.plays - a.plays);
  const favorites = ranked.slice(0, 3).map(g => g.title).join(', ') || 'No games played yet';
  const needs = [
    ...progress.hardestDetails('bubblepop', 'color').map(x => `${x} color`),
    ...progress.hardestDetails('numbers', 'count').map(x => `the number ${x}`),
    ...progress.hardestDetails('puzzle', 'shape').map(x => `${x} shape`),
    ...progress.hardestDetails('animals').map(x => `the word “${x}”`),
  ].slice(0, 5);
  const whose = children().length > 1 ? ` · ${esc(displayName(activeChild()))}` : '';
  box.innerHTML = `<h3>Play observations${whose}</h3>
    <p><strong>Favorite games:</strong> ${favorites}</p>
    <p><strong>Completed activities:</strong> ${data.totalWins || 0}</p>
    <p><strong>Currently practicing:</strong> ${needs.join(', ') || 'The app is still learning'}</p>
    <div class="progress-list">${ranked.map(g => `<div><span>${g.title}</span><span>${g.plays} plays · level ${g.level || 1}</span></div>`).join('')}</div>
    <p class="privacy-note">Stored only on this device. No scores, comparisons, accounts or uploads.</p>
    <button class="big-btn progress-reset">Reset progress</button>`;
  box.querySelector('.progress-reset').addEventListener('pointerdown', () => {
    if (window.confirm(`Reset ${children().length > 1 ? `${displayName(activeChild())}’s` : 'all local'} play observations and difficulty levels?`)) {
      progress.reset();
      box.remove();
      showProgress(parentPanel);
    }
  });
}
