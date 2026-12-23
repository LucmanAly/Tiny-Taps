// The four pages of the book and what a child has stuck on them. Everything is
// kept on this device, for each child: { farm: [{ id, x, y }, ...], ... }.

import { childKey } from '../../engine/children.js';
import { sticker } from '../../engine/stickers.js';

const SCENES_KEY = 'tinytaps-sticker-scenes', VIEW_KEY = 'tinytaps-sticker-view', SEEN_KEY = 'tinytaps-sticker-seen';
export const PAGES = ['farm', 'jungle', 'ocean', 'space'];
export const MOST = 40;       // stickers on one page

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(childKey(key))) ?? fallback; } catch (e) { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(childKey(key), JSON.stringify(value)); } catch (e) { /* storage full */ } };

export function readScenes() {
  const raw = read(SCENES_KEY, {}) || {};
  return Object.fromEntries(PAGES.map(id => [id, (Array.isArray(raw[id]) ? raw[id] : []).filter(p => p && sticker(p.id) && Number.isFinite(p.x) && Number.isFinite(p.y))]));
}
export const writeScenes = scenes => write(SCENES_KEY, scenes);

// The page that was open last. Older versions could also say 'book' here.
export function lastPage() { try { const id = localStorage.getItem(childKey(VIEW_KEY)); return PAGES.includes(id) ? id : null; } catch (e) { return null; } }
export function rememberPage(id) { try { localStorage.setItem(childKey(VIEW_KEY), id); } catch (e) { /* optional */ } }

// Which stickers have already come out of a packet. A child who had a book before
// there were packets finds everything on the sheet but the last few, which are
// wrapped up.
export function seenStickers(earned) {
  const list = read(SEEN_KEY, null);
  if (Array.isArray(list)) return new Set(list);
  const seen = earned.slice(0, -3); write(SEEN_KEY, seen); return new Set(seen);
}
export function markSeen(ids) { const list = read(SEEN_KEY, []); write(SEEN_KEY, [...new Set([...(Array.isArray(list) ? list : []), ...ids])]); }
