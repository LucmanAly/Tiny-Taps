// Which games a child has: learning stages, hidden games, a parent's own
// Home / More Games arrangement, and what that puts on the menu.

import { games } from '../games/index.js';
import * as calm from '../engine/calm.js';
import { childKey } from '../engine/children.js';

const LS_HIDDEN = 'tinytaps-hidden';
const LS_PROFILE = 'tinytaps-profile';
const LS_HOME_GAMES = 'tinytaps-home-games';
const LS_MORE_GAMES = 'tinytaps-more-games';

const byId = new Map(games.map(g => [g.id, g]));

export const PROFILES = {
  little: {
    label: 'Little Explorer', age: '18–30 months',
    games: ['boocrew', 'babyboo', 'playhouse', 'peekaboo', 'animals', 'vehicles', 'faces', 'bubbles', 'music', 'care', 'homes', 'coloring', 'counting', 'stickers'],
  },
  early: {
    label: 'Early Learner', age: '2½–3½ years',
    games: ['boocrew', 'babyboo', 'playhouse', 'sounds', 'animals', 'vehicles', 'faces', 'paintpots', 'colors', 'shapes', 'care', 'homes', 'puzzle', 'bigsmall', 'memory', 'stickers'],
  },
  growing: {
    label: 'Growing Thinker', age: '3½–4½ years',
    games: ['boocrew', 'babyboo', 'pattern', 'shadow', 'care', 'homes', 'trace', 'paintpots', 'counting', 'numberbook', 'memory', 'stickers'],
  },
  custom: { label: 'Custom', age: 'your choices', games: [] },
};

export function profileId() { return localStorage.getItem(childKey(LS_PROFILE)) || 'little'; }
export function setProfile(id) { localStorage.setItem(childKey(LS_PROFILE), id); }
export function profile() { return PROFILES[profileId()] || PROFILES.little; }
function profileGames() {
  if (profileId() === 'custom') return reconcileGameGroups().home;
  const { games: list } = profile();
  return list.length ? list : games.map(g => g.id);
}

export function hiddenGames() {
  try { return new Set(JSON.parse(localStorage.getItem(childKey(LS_HIDDEN)) || '[]')); }
  catch (e) { return new Set(); }
}

// Custom profile's home/more grouping and order, kept in localStorage as two
// plain id arrays. Hidden games stay in whichever array they're already in
// (hiding/showing is orthogonal, same as it is for the preset profiles) so a
// parent's arrangement survives toggling a game's visibility.
function idList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(childKey(key)) || 'null');
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}
function homeGames() { return idList(LS_HOME_GAMES); }
function moreGames() { return idList(LS_MORE_GAMES); }

// Reconciles the stored home/more id lists against the live game registry:
// drops ids for games that no longer exist, and appends any game the parent
// has never placed (new install, or a game added after this shipped) to Home.
export function reconcileGameGroups() {
  const knownIds = new Set(games.map(g => g.id));
  const home = homeGames().filter(id => knownIds.has(id));
  const homeSet = new Set(home);
  const more = moreGames().filter(id => knownIds.has(id) && !homeSet.has(id));
  const placed = new Set([...home, ...more]);
  for (const g of games) if (!placed.has(g.id)) home.push(g.id);
  return { home, more };
}

// A parent moved a game: their arrangement becomes the Custom menu.
export function saveGameGroups(home, more) {
  localStorage.setItem(childKey(LS_HOME_GAMES), JSON.stringify(home));
  localStorage.setItem(childKey(LS_MORE_GAMES), JSON.stringify(more));
  setProfile('custom');
}

// Shows or hides one game, and says whether it is visible afterwards: the
// last visible game always stays.
export function setGameShown(id, shown) {
  const hidden = hiddenGames();
  if (shown) hidden.delete(id);
  else hidden.add(id);
  if (games.every(g => hidden.has(g.id))) hidden.delete(id);
  localStorage.setItem(childKey(LS_HIDDEN), JSON.stringify([...hidden]));
  setProfile('custom');
  return !hidden.has(id);
}

// The games on the menu right now, and whether "More Games" has any others.
export function menuGames(showAll) {
  const hidden = hiddenGames();
  const shown = g => !hidden.has(g.id);
  if (calm.isWindingDown()) {
    // Bedtime is near: only the slow, open-ended games stay on the menu.
    const quiet = games.filter(g => calm.CALM_GAMES.includes(g.id));
    const visible = quiet.filter(shown);
    return { visible: visible.length ? visible : quiet, hasMore: false };
  }
  if (profileId() === 'custom') {
    const { home, more } = reconcileGameGroups();
    const pick = ids => ids.map(id => byId.get(id)).filter(shown);
    return { visible: pick(showAll ? [...home, ...more] : home), hasMore: pick(more).length > 0 };
  }
  const featured = new Set(profileGames());
  return {
    visible: games.filter(g => shown(g) && (showAll || featured.has(g.id))),
    hasMore: games.some(g => shown(g) && !featured.has(g.id)),
  };
}

// Mix plays the menu's games (calm ones only while winding down).
export function mixPool(exceptId = null) {
  const featured = profileGames();
  const hidden = hiddenGames();
  return games.filter(g => featured.includes(g.id) && !hidden.has(g.id)
    && g.id !== 'stickers' && g.id !== exceptId
    && (!calm.isWindingDown() || calm.CALM_GAMES.includes(g.id)));
}

// Per-game accent tints so a pre-reader can navigate by color.
export const ACCENTS = {
  babyboo: '#e6daf2', peekaboo: '#f1e6ff', sounds: '#dff5f3', colors: '#ffe7e1', shapes: '#e4efff',
  counting: '#fff1d6', numberbook: '#eee8ff', puzzle: '#e5f6df', care: '#dcf0fa', homes: '#d9f2e0', coloring: '#ffe3f0',
  memory: '#fdf0d0', music: '#fff9d9', bubbles: '#e0f2ff', stickers: '#ffeede',
  shadow: '#ece4fb', bigsmall: '#ffe0ec', pattern: '#e2f7e9',
  trace: '#fff4d6', playhouse: '#dbefff', animals: '#e2f5ee',
  vehicles: '#ffe9d6', paintpots: '#f3e6ff', faces: '#ffeedd',
};
