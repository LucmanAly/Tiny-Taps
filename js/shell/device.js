// Browser and device chores: storage size, keeping the screen awake, audio
// unlocking, zoom gestures, and the offline service worker.

import * as audio from '../engine/audio.js';
import { whenGameEnds } from './screens.js';

const OFFLINE_KEY = 'tinytaps-offline-ready';

function formatBytes(n) {
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

// How much room Tiny Taps takes up on this device. Prefers the browser's own
// storage estimate, which covers the offline cache plus saved drawings and
// voice recordings. Falls back to adding up the cached files by hand where
// that API is missing (older iOS), and stays quiet if neither works — this is
// a nice-to-know line, never something worth showing an error for.
export async function appSize() {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const { usage } = await navigator.storage.estimate();
      const s = formatBytes(usage);
      if (s) return s;
    }
  } catch (e) { /* fall through to counting the cache */ }
  try {
    if (!window.caches) return null;
    let total = 0;
    for (const name of await caches.keys()) {
      const c = await caches.open(name);
      for (const req of await c.keys()) {
        const res = await c.match(req);
        if (!res) continue;
        const len = res.headers.get('content-length');
        total += len ? Number(len) : (await res.clone().blob()).size;
      }
    }
    return formatBytes(total);
  } catch (e) { return null; }
}

export function offlineReady() { return localStorage.getItem(OFFLINE_KEY) === '1'; }

// Keep the screen awake while playing (best-effort; not all browsers). The
// lock is dropped whenever the app is hidden, so ask again on return.
async function keepAwake() {
  try { await navigator.wakeLock.request('screen'); } catch (e) { /* fine without it */ }
}

export function setupDevice() {
  if ('wakeLock' in navigator) {
    document.addEventListener('pointerdown', () => {
      keepAwake();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') keepAwake();
      });
    }, { once: true });
  }

  // Phones (iOS especially) suspend the AudioContext after interruptions —
  // phone calls, backgrounding, silent-switch flips. Re-unlock on every tap so
  // animal sounds always come back.
  document.addEventListener('pointerdown', () => audio.unlock(), true);

  // Block double-tap zoom / gesture zoom inside the app.
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());

  if ('serviceWorker' in navigator && location.protocol === 'https:') registerOffline();
}

function registerOffline() {
  // The offline copy takes over once it is downloaded. The first one belongs to
  // the version already running; an update is loaded when the child leaves the
  // game, never in the middle of it.
  const isUpdate = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    localStorage.setItem(OFFLINE_KEY, '1');
    if (isUpdate) whenGameEnds(() => location.reload());
  });

  navigator.serviceWorker.register('sw.js').then(reg => {
    if (navigator.serviceWorker.controller) {
      localStorage.setItem(OFFLINE_KEY, '1');
      reg.update().catch(() => {});
    }
  }).catch(() => {});
}
