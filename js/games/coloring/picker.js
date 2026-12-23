// Which picture to color: all pages as big thumbnails over the game. It starts
// closed, and every choice closes it.

import { CATEGORIES, pagesFor } from './pages.js';

export function createPicker(host, { audio, choose, category, changed }) {
  const panel = document.createElement('div'), filters = document.createElement('div'), list = document.createElement('div'), cross = document.createElement('button');
  panel.className = 'coloring-sidebar'; panel.id = 'coloring-picture-sidebar'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Choose a coloring picture');
  filters.className = 'coloring-filters'; list.className = 'coloring-picture-list';
  cross.className = 'coloring-sidebar-close'; cross.type = 'button'; cross.textContent = '×'; cross.setAttribute('aria-label', 'Close pictures');
  const tabs = CATEGORIES.map(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'coloring-filter'; b.textContent = c.label;
    b.addEventListener('click', () => { if (category() === c.id) return; audio.pop(); changed(c.id); fill(); });
    filters.append(b);
    return [c.id, b];
  });
  filters.append(cross);
  panel.append(filters, list);
  host.append(panel);
  let now = null, unfinished = {}, back = null;

  function fill() {
    tabs.forEach(([id, b]) => { b.classList.toggle('selected', id === category()); b.setAttribute('aria-pressed', String(id === category())); });
    list.replaceChildren(...pagesFor(category()).map(page => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'coloring-picture-button'; b.dataset.page = page.id;
      b.setAttribute('aria-label', `Color ${page.name}`);
      b.classList.toggle('selected', page === now); b.classList.toggle('has-draft', !!unfinished[page.id]);
      const thumb = document.createElement('span');
      thumb.className = 'coloring-thumbnail'; thumb.setAttribute('aria-hidden', 'true');
      if (page.src) { const img = document.createElement('img'); img.src = page.src; img.alt = ''; img.loading = 'lazy'; img.draggable = false; thumb.append(img); } else thumb.innerHTML = page.svg;
      b.append(thumb);
      b.addEventListener('click', () => { self.close(); audio.pop(); choose(page); });
      return b;
    }));
  }
  panel.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') self.close();
    if (ev.key !== 'Tab') return;
    const all = [...panel.querySelectorAll('button')], first = all[0], last = all[all.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); } else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  });
  const self = {
    get opened() { return !panel.hidden; },
    onclose: null,
    // `page` is on the table and `drafts` says which others were begun.
    open(page, drafts) { now = page; unfinished = drafts; back = document.activeElement; fill(); panel.hidden = false; cross.focus({ preventScroll: true }); const b = list.querySelector('.selected'); if (b) b.scrollIntoView({ block: 'center' }); },
    close() { if (panel.hidden) return; panel.hidden = true; list.replaceChildren(); if (back && back.isConnected) back.focus({ preventScroll: true }); if (self.onclose) self.onclose(); },
  };
  cross.addEventListener('click', () => { audio.pop(); self.close(); });
  return self;
}
