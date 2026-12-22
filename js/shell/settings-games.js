// Settings → Games on the menu: show, hide, reorder and regroup games.

import { games } from '../games/index.js';
import { el } from './dom.js';
import { hiddenGames, reconcileGameGroups, saveGameGroups, setGameShown } from './library.js';

// Drag-and-drop editor for the two "custom" game groups (Home / More Games).
// Built with Pointer Events rather than native HTML5 drag-and-drop, which
// doesn't work reliably for touch on iOS Safari — matching how every other
// gesture in this app is handled (see addTap() in engine/ui.js).
export function setupGameGroups(panel) {
  const homeList = panel.querySelector('#set-home-list');
  const moreList = panel.querySelector('#set-more-list');
  const byId = new Map(games.map(g => [g.id, g]));
  let { home, more } = reconcileGameGroups();
  let dragState = null;

  function renderRow(id, listEl) {
    const g = byId.get(id);
    if (!g) return;
    const hidden = hiddenGames();
    const row = el('div', 'set-game-row', listEl);
    row.dataset.id = id;
    row.innerHTML = `
      <button type="button" class="set-drag-handle" aria-label="Drag ${g.title} to reorder">☰</button>
      <span class="set-game-icon">${g.icon}</span>
      <span class="set-game-title">${g.title}</span>
      <label class="set-game-show"><input type="checkbox" ${hidden.has(id) ? '' : 'checked'}></label>`;
    row.querySelector('.set-game-show input').addEventListener('change', e => {
      e.target.checked = setGameShown(id, e.target.checked);
    });
    row.querySelector('.set-drag-handle').addEventListener('pointerdown', e => startDrag(e, row, id));
  }

  function renderAll() {
    homeList.innerHTML = '';
    moreList.innerHTML = '';
    home.forEach(id => renderRow(id, homeList));
    more.forEach(id => renderRow(id, moreList));
  }

  function positionGhost(x, y) {
    const { ghost, offsetX, offsetY } = dragState;
    ghost.style.left = `${x - offsetX}px`;
    ghost.style.top = `${y - offsetY}px`;
  }

  // Both game groups can be long, and the settings panel scrolls — so a drag
  // needs to be able to carry a row past the edge of the visible panel, not
  // just among currently-visible rows. Auto-scroll the panel while the
  // pointer sits near its top/bottom edge, same idea as any mobile
  // reorderable list.
  const SCROLL_EDGE = 60;
  const SCROLL_SPEED = 12;
  function autoScrollStep() {
    if (!dragState) return;
    if (dragState.scrollDir) panel.scrollTop += dragState.scrollDir * SCROLL_SPEED;
    requestAnimationFrame(autoScrollStep);
  }

  function startDrag(e, row, id) {
    e.preventDefault();
    e.stopPropagation();
    const rect = row.getBoundingClientRect();
    const ghost = row.cloneNode(true);
    ghost.className = 'set-game-row set-game-ghost';
    ghost.style.width = `${rect.width}px`;
    document.body.appendChild(ghost);

    const placeholder = el('div', 'set-game-placeholder');
    placeholder.style.height = `${rect.height}px`;
    row.replaceWith(placeholder);

    dragState = {
      id, ghost, placeholder,
      offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top,
      pointerId: e.pointerId,
      scrollDir: 0,
    };
    positionGhost(e.clientX, e.clientY);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
    requestAnimationFrame(autoScrollStep);
  }

  function onMove(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    positionGhost(e.clientX, e.clientY);

    const panelRect = panel.getBoundingClientRect();
    if (e.clientY < panelRect.top + SCROLL_EDGE) dragState.scrollDir = -1;
    else if (e.clientY > panelRect.bottom - SCROLL_EDGE) dragState.scrollDir = 1;
    else dragState.scrollDir = 0;

    const { placeholder } = dragState;
    const overEl = document.elementFromPoint(e.clientX, e.clientY);
    if (!overEl) return;
    const overRow = overEl.closest('.set-game-row');
    const overListEl = overEl.closest('.set-game-list');
    if (overRow && overRow !== placeholder) {
      const list = overRow.parentElement;
      const before = e.clientY < overRow.getBoundingClientRect().top + overRow.offsetHeight / 2;
      list.insertBefore(placeholder, before ? overRow : overRow.nextSibling);
    } else if (overListEl && !overListEl.contains(placeholder)) {
      overListEl.appendChild(placeholder);
    }
  }

  function endDrag() {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onCancel);
    dragState.ghost.remove();
    dragState = null;
  }

  function onCancel(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    endDrag();
    renderAll(); // restore the original arrangement
  }

  function onUp(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const { id, placeholder } = dragState;
    const targetList = placeholder.parentElement;

    const readList = listEl => [...listEl.children].map(child => (child === placeholder ? id : child.dataset.id));
    let newHome = readList(homeList);
    let newMore = readList(moreList);

    // Never allow the Home group to become empty.
    if (targetList !== homeList && newHome.length === 0) {
      newHome = [id];
      newMore = newMore.filter(x => x !== id);
    }

    endDrag();
    home = newHome;
    more = newMore;
    saveGameGroups(home, more);
    renderAll();
  }

  renderAll();
}
