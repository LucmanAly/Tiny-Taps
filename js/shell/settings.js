// The parent settings panel. Its bigger sections live in settings-*.js.

import * as audio from '../engine/audio.js';
import * as calm from '../engine/calm.js';
import * as celebrate from '../engine/celebrate.js';
import * as speech from '../engine/speech.js';
import { children, activeChild, displayName, MAX_CHILDREN } from '../engine/children.js';
import { tapPlaceEnabled, setTapPlace } from '../engine/drag.js';
import { traceWidth, setTraceWidth } from '../games/trace.js';
import { VERSION } from '../data/version.js';
import { appSize, offlineReady } from './device.js';
import { el, esc } from './dom.js';
import { PROFILES, profileId, setProfile } from './library.js';
import { go } from './screens.js';
import { setupChildren } from './settings-children.js';
import { setupGameGroups } from './settings-games.js';
import { showProgress } from './settings-progress.js';
import { canRecord, setupRecordings, setupVoicePicker, stopRecording } from './settings-voice.js';

const LS_VOLUME = 'tinytaps-volume';
const LS_MIX = 'tinytaps-mix';

export function baseVolume() { return Number(localStorage.getItem(LS_VOLUME) || 0.9); }
export function mixEnabled() { return localStorage.getItem(LS_MIX) === '1'; }

export function showSettings(focusChildId = null) {
  const overlay = el('div', 'credits-overlay', document.body);
  const panel = el('div', 'credits-panel settings-panel', overlay);

  const child = activeChild();
  const whose = children().length > 1 ? ` for ${esc(displayName(child))}` : '';

  panel.innerHTML = `
    <button class="settings-close" aria-label="Close settings">✕ Close</button>
    <h2>Parent settings</h2>
    <h3>Children</h3>
    <p class="set-note">Each child keeps their own stickers, pictures, progress, learning stage and game choices on this device. The highlighted child is playing now; settings marked “for” a name are theirs. Trace It’s Name tab traces the playing child’s name.</p>
    <div class="kid-rows" id="kid-rows"></div>
    ${children().length < MAX_CHILDREN ? '<button type="button" class="big-btn kid-add">+ Add a child</button>' : ''}
    <label class="set-row">Learning stage${whose}
      <select id="set-profile">
        ${Object.entries(PROFILES).map(([id, p]) => `<option value="${id}"${id === profileId() ? ' selected' : ''}>${p.label} · ${p.age}</option>`).join('')}
      </select>
    </label>
    <label class="set-row">Volume
      <input type="range" id="set-vol" min="0" max="1" step="0.05" value="${baseVolume()}">
    </label>
    <label class="set-row">Voice speed
      <input type="range" id="set-rate" min="0.7" max="1.3" step="0.05" value="${speech.getUserRate()}">
    </label>
    <label class="set-row">Voice
      <select id="set-voice"></select>
    </label>
    <label class="set-check"><input type="checkbox" id="set-mix" ${mixEnabled() ? 'checked' : ''}> Show Play Mix (automatically changes games)</label>
    <label class="set-check"><input type="checkbox" id="set-tap-place" ${tapPlaceEnabled() ? 'checked' : ''}> Tap to move pieces (tap a piece, then where it goes — easier than dragging)</label>
    <button class="big-btn progress-open">View on-device progress</button>
    <div class="offline-status">${offlineReady() ? '✓ Ready to play offline' : 'Offline files finish saving after the first online visit'}</div>
    <details class="install-help"><summary>Install on iPhone or iPad</summary><p>Open Tiny Taps in Safari, tap Share, choose <strong>Add to Home Screen</strong>, then tap Add. Open it once while online before taking it offline.</p></details>
    <h3>Trace It</h3>
    <label class="set-row">Path width${whose}
      <select id="set-trace-width">
        ${[['narrow', 'Narrow (more practice)'], ['normal', 'Normal'], ['wide', 'Wide (easier)']].map(([id, label]) => `<option value="${id}"${id === traceWidth() ? ' selected' : ''}>${label}</option>`).join('')}
      </select>
    </label>
    <h3>Calm &amp; bedtime</h3>
    <label class="set-row">Celebrations
      <select id="set-celebrate">
        ${[['full', 'Full (confetti and fanfare)'], ['gentle', 'Gentle'], ['calm', 'Calm (no confetti)']].map(([id, label]) => `<option value="${id}"${id === calm.celebrationLevel() ? ' selected' : ''}>${label}</option>`).join('')}
      </select>
    </label>
    <label class="set-check"><input type="checkbox" id="set-keep-mute" ${calm.keepMute() ? 'checked' : ''}> Keep sound muted between games</label>
    <label class="set-row">Bedtime timer
      <select id="set-bedtime">
        ${calm.BEDTIME_CHOICES.map(n => `<option value="${n}"${n === calm.bedtimeMinutes() ? ' selected' : ''}>${n ? `${n} minutes` : 'Off'}</option>`).join('')}
      </select>
    </label>
    <p class="set-note">The timer starts when Tiny Taps is opened (or when you choose a time). Near the end, only calm games stay on the menu and the sound softens; then a goodnight screen appears. Hold the moon for two seconds to unlock it.</p>
    <h3>Your voice</h3>
    <p>Record yourself for praise and encouragement, and say each child’s name: Trace It plays it
    when the whole name has been traced (without a recording it chimes). These recordings remain
    active even though general computer narration is off.${canRecord ? '' : ' (Not supported on this browser.)'}</p>
    <div id="rec-rows"></div>
    <h3>Games on the menu${whose}</h3>
    <p class="set-games-hint">Drag ☰ to reorder a game, or move it between the two groups.</p>
    <div class="set-group-label">On Home Screen</div>
    <div class="set-game-list" id="set-home-list"></div>
    <div class="set-group-label">More Games</div>
    <div class="set-game-list" id="set-more-list"></div>
    <div class="settings-version">Tiny Taps v${VERSION} · <span id="set-size">measuring…</span></div>`;

  // Filled in asynchronously; the panel is usable either way.
  appSize().then(size => {
    const el2 = panel.querySelector('#set-size');
    if (el2) el2.textContent = size ? `${size} on this device` : 'size unavailable';
  });

  panel.querySelector('#set-vol').addEventListener('input', e => {
    const v = Number(e.target.value);
    localStorage.setItem(LS_VOLUME, String(v));
    audio.setVolume(v);
  });
  panel.querySelector('#set-profile').addEventListener('change', e => {
    setProfile(e.target.value);
  });
  panel.querySelector('#set-mix').addEventListener('change', e =>
    localStorage.setItem(LS_MIX, e.target.checked ? '1' : '0'));
  panel.querySelector('#set-tap-place').addEventListener('change', e => setTapPlace(e.target.checked));
  setupChildren(panel, focusId => {
    overlay.remove();
    showSettings(focusId);
  });
  panel.querySelector('#set-trace-width').addEventListener('change', e => setTraceWidth(e.target.value));
  panel.querySelector('#set-celebrate').addEventListener('change', e => {
    calm.setCelebrationLevel(e.target.value);
    const r = e.target.getBoundingClientRect();
    celebrate.burst(r.left + r.width / 2, r.top, { count: 18 });
  });
  panel.querySelector('#set-keep-mute').addEventListener('change', e => calm.setKeepMute(e.target.checked));
  panel.querySelector('#set-bedtime').addEventListener('change', e => calm.setBedtimeMinutes(Number(e.target.value)));
  panel.querySelector('.progress-open').addEventListener('pointerdown', () => showProgress(panel));
  panel.querySelector('#set-vol').addEventListener('change', () => audio.chime());

  setupVoicePicker(panel);
  setupRecordings(panel);
  setupGameGroups(panel);
  if (focusChildId) {
    const input = panel.querySelector(`.kid-row[data-id="${focusChildId}"] .kid-name`);
    if (input) input.focus();
  }

  panel.querySelector('.settings-close').addEventListener('pointerdown', () => {
    stopRecording();
    overlay.remove();
    go('menu');
  });
}
