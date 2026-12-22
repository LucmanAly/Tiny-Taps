// Settings → Children: names, pictures, who is playing, add and remove.

import * as audio from '../engine/audio.js';
import {
  children, activeChild, setActive, addChild, updateChild, removeChild,
  avatarArt, displayName, isFirst, AVATARS,
} from '../engine/children.js';
import { forgetName, setupRecordings } from './settings-voice.js';
import { el, esc } from './dom.js';

// The Children rows: picture (tap to change), name, who is playing, remove.
// Switching child or adding/removing one reopens Settings, because the
// child settings further down belong to whoever is playing.
export function setupChildren(panel, reopen) {
  const rows = panel.querySelector('#kid-rows');
  const playing = activeChild().id;
  children().forEach(child => {
    const row = el('div', 'kid-row' + (child.id === playing ? ' playing' : ''), rows);
    row.dataset.id = child.id;
    row.innerHTML = `
      <button type="button" class="kid-avatar" aria-label="Change picture"><img src="${avatarArt(child)}" alt=""></button>
      <input type="text" class="kid-name" maxlength="16" autocomplete="off" spellcheck="false" aria-label="Child’s name" placeholder="${esc(displayName({ ...child, name: '' }))}" value="${esc(child.name)}">
      <button type="button" class="kid-play">${child.id === playing ? '★ Playing' : 'Play'}</button>
      ${isFirst(child.id) ? '' : '<button type="button" class="kid-remove" aria-label="Remove this child">✕</button>'}`;
    const img = row.querySelector('.kid-avatar img');
    row.querySelector('.kid-avatar').addEventListener('click', () => {
      const current = children().find(c => c.id === child.id);
      const next = AVATARS[(AVATARS.indexOf(current.avatar) + 1) % AVATARS.length];
      updateChild(child.id, { avatar: next });
      img.src = avatarArt({ avatar: next });
      audio.pop();
    });
    row.querySelector('.kid-name').addEventListener('input', e => updateChild(child.id, { name: e.target.value }));
    row.querySelector('.kid-name').addEventListener('change', () => setupRecordings(panel));
    row.querySelector('.kid-play').addEventListener('click', () => {
      if (child.id === playing) return;
      setActive(child.id);
      audio.chime();
      reopen();
    });
    const remove = row.querySelector('.kid-remove');
    if (remove) remove.addEventListener('click', () => {
      const name = displayName(children().find(c => c.id === child.id));
      if (!window.confirm(`Remove ${name} and all of their stickers, pictures and progress from this device?`)) return;
      removeChild(child.id);
      forgetName(child.id);
      reopen();
    });
  });
  const add = panel.querySelector('.kid-add');
  if (add) add.addEventListener('click', () => {
    const child = addChild();
    if (child) reopen(child.id);
  });
}
