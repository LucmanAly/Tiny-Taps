// When games are merged, everything saved under the old games follows the
// children to the new one. Runs before the app reads anything, once per child
// and merged game.
//
// Old entries are copied, never removed: an earlier version of the app still
// finds its own games exactly as they were. Lists quietly skip ids of games
// that no longer exist (see shell/library.js).

import { children, keyFor } from './children.js';

const DONE_KEY = 'tinytaps-merged-games';

// new game: { old game: what its progress details are filed under }
// A game that took in another one under its own name lists itself too, with ''
// because its own details already read the way it files them.
export const MERGED = {
  care: { wash: 'wash', feedme: 'feed', sort: 'home' },
  hideseek: { peekaboo: 'peek', sounds: 'sound', shadow: 'shadow' },
  bubblepop: { bubbles: 'pop', colors: 'color', bigsmall: 'size' },
  numbers: { counting: 'count', numberbook: 'book' },
  puzzle: { puzzle: '', shapes: 'shape' },
};

function load(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
}

function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full: try again next time */ }
}

// Puts `id` in front of the first of `olds` found in `list`. A game that is one
// of its own `olds` moves up to that place.
function insertBefore(list, id, olds) {
  const at = list.findIndex(x => olds.includes(x));
  if (at < 0 || list[at] === id || (list.includes(id) && !olds.includes(id))) return list;
  return [...list.slice(0, at), id, ...list.slice(at).filter(x => x !== id)];
}
const without = (list, id) => (list && list.includes(id) ? list.filter(x => x !== id) : list);

export function mergeProgress(data, id, parts) {
  if (!data || !data.games || (data.games[id] && !(id in parts))) return data;
  const played = Object.keys(parts).filter(old => data.games[old]);
  if (!played.length) return data;
  const sum = field => played.reduce((n, old) => n + (data.games[old][field] || 0), 0);
  const details = {};
  for (const old of played) {
    for (const [name, value] of Object.entries(data.games[old].details || {})) details[parts[old] ? `${parts[old]}:${name}` : name] = { ...value };
  }
  const merged = {
    plays: sum('plays'), wins: sum('wins'), misses: sum('misses'),
    // Start at the gentlest level: the new game asks for all the old skills,
    // and an old game a child never opened counts as level 1.
    level: Math.min(...Object.keys(parts).map(old => (data.games[old] || {}).level || 1)),
    momentum: 0,
    lastPlayed: Math.max(...played.map(old => data.games[old].lastPlayed || 0)),
    details,
  };
  return {
    ...data,
    games: { ...data.games, [id]: merged },
    recent: insertBefore(data.recent || [], id, played),
  };
}

// `hidden`, `home` and `more` are arrays of game ids, or null if never saved.
export function mergeMenu({ hidden, home, more }, id, olds) {
  const out = { hidden, home, more };
  const off = new Set(hidden || []);
  // Hidden only if a parent had hidden every one of the old games.
  const allOff = hidden && olds.every(old => off.has(old));
  if (allOff && !off.has(id)) out.hidden = [...hidden, id];
  else if (!allOff && off.has(id) && olds.includes(id)) out.hidden = without(hidden, id);
  if (!home && !more) return out;
  // Otherwise it takes the best spot any still-visible old game had.
  const shown = olds.filter(old => !off.has(old)), wanted = shown.length ? shown : olds;
  const spot = ['home', 'more'].find(name => (out[name] || []).some(x => wanted.includes(x)));
  if (!spot) return out;
  if (olds.includes(id) && !wanted.includes(id)) for (const name of ['home', 'more']) out[name] = without(out[name], id);
  out[spot] = insertBefore(out[spot], id, wanted);
  if (spot === 'home' && olds.includes(id)) out.more = without(out.more, id);
  return out;
}

export function migrateSavedGames() {
  for (const child of children()) {
    const key = base => keyFor(child.id, base);
    const done = load(key(DONE_KEY)) || [];
    const todo = Object.keys(MERGED).filter(id => !done.includes(id));
    if (!todo.length) continue;
    for (const id of todo) {
      const progress = load(key('tinytaps-progress-v1'));
      const merged = mergeProgress(progress, id, MERGED[id]);
      if (merged !== progress) save(key('tinytaps-progress-v1'), merged);

      const lists = { hidden: 'tinytaps-hidden', home: 'tinytaps-home-games', more: 'tinytaps-more-games' };
      const before = {};
      for (const [name, base] of Object.entries(lists)) {
        const list = load(key(base));
        before[name] = Array.isArray(list) ? list : null;
      }
      const after = mergeMenu(before, id, Object.keys(MERGED[id]));
      for (const [name, base] of Object.entries(lists)) if (after[name] !== before[name]) save(key(base), after[name]);
    }
    save(key(DONE_KEY), [...done, ...todo]);
  }
}
