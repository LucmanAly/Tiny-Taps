// What there is to trace: the child's own name, letters, numbers, shapes and
// animals. Which of them was chosen is remembered, and how far each has come,
// so tomorrow goes on where today stopped. A name always starts at its front.

import { childKey } from '../../engine/children.js';
import { childName, nameItems, TRACE_CATEGORIES } from '../../data/trace-items.js';

const SET = 'tinytaps-trace-category', PLACE = 'tinytaps-trace-place';
const read = key => { try { return localStorage.getItem(childKey(key)); } catch (e) { return null; } };
const write = (key, value) => { try { localStorage.setItem(childKey(key), value); } catch (e) { /* optional */ } };

export function openBook() {
  const name = childName();
  const sets = { ...(name ? { name: { label: name, items: nameItems(name) } } : {}), ...TRACE_CATEGORIES };
  let place = {}, id = read(SET), letter = 0;
  try { place = JSON.parse(read(PLACE)) || {}; } catch (e) { /* from the start */ }
  if (!Object.hasOwn(sets, id)) id = 'alphabet';
  return {
    sets, name,
    get id() { return id; },
    get items() { return sets[id].items; },
    choose(next) { id = next; letter = 0; write(SET, id); },
    // The next thing to trace. It stays the same until it is done.
    item() { const { items } = sets[id], k = id === 'name' ? letter : Number(place[id]) || 0; return items[k % items.length]; },
    done() {
      const n = sets[id].items.length;
      if (id === 'name') letter = (letter + 1) % n; else { place[id] = ((Number(place[id]) || 0) + 1) % n; write(PLACE, JSON.stringify(place)); }
    },
    restart() { letter = 0; },
  };
}
