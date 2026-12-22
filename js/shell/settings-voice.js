// Settings → the spoken voice, and a parent's own praise and encouragement.

import * as audio from '../engine/audio.js';
import * as recordings from '../engine/recordings.js';
import * as speech from '../engine/speech.js';
import { children, displayName } from '../engine/children.js';
import { el, esc } from './dom.js';

export function setupVoicePicker(panel) {
  panel.querySelector('#set-rate').addEventListener('change', e => {
    speech.setUserRate(Number(e.target.value));
    speech.speakWord('Hello! This is how I talk now!');
  });

  // Voice picker: which installed voice sounds least robotic varies a lot by
  // device, so let the parent audition and choose rather than guessing.
  const voiceSelect = panel.querySelector('#set-voice');
  function fillVoices() {
    const voices = speech.listVoices();
    if (!voices.length) return;
    const current = speech.getVoiceName();
    voiceSelect.innerHTML = voices.map(v =>
      `<option value="${v.name}"${v.name === current ? ' selected' : ''}>${v.name}</option>`).join('');
  }
  fillVoices();
  if (window.speechSynthesis) window.speechSynthesis.addEventListener('voiceschanged', fillVoices, { once: true });
  voiceSelect.addEventListener('change', e => {
    speech.setVoiceOverride(e.target.value);
    speech.speakWord('Hello! This is how I sound now!');
  });
}

// One category per row: what the recording replaces + example phrase. Every child
// also has a row for the name itself, which Trace It plays when the name is
// whole (js/games/trace/party.js); no computer ever says a child's name.
const REC_ITEMS = [
  { key: 'praise', label: 'Praise', hint: 'e.g. “Great job!”' },
  { key: 'encourage', label: 'Encourage', hint: 'e.g. “Try again!”' },
];

export const canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

const nameKey = id => `name:${id}`;
// Praise and encouragement belong to the parent voice; a name does not.
const speak = (key, clip) => { if (!key.startsWith('name:')) speech.setRecordedCategory(key, clip); };
const rows = () => [...REC_ITEMS, ...children().map(c => ({ key: nameKey(c.id), label: esc(displayName(c)), hint: 'the name, for Trace It' }))];

// A child who is removed takes the recording of their name along.
export async function forgetName(id) {
  audio.dropBuffer('rec:' + nameKey(id));
  try { await recordings.remove(nameKey(id)); } catch (e) { /* recordings are optional */ }
}

let activeRecorder = null;

// Closing Settings mid-recording keeps what was said so far.
export function stopRecording() {
  if (activeRecorder) { try { activeRecorder.stop(); } catch (e) { /* already stopped */ } }
}

// Brings back the parent's saved clips at start-up.
export async function loadRecordings() {
  try {
    for (const [key, blob] of await recordings.loadAll()) {
      const buf = await audio.loadBlob('rec:' + key, blob);
      if (buf) speak(key, 'rec:' + key);
    }
  } catch (e) { /* recordings are optional */ }
}

export function setupRecordings(panel) {
  const recRows = panel.querySelector('#rec-rows');
  recRows.innerHTML = '';
  rows().forEach(item => {
    const row = el('div', 'rec-row', recRows);
    row.dataset.key = item.key;
    row.innerHTML = `
      <div class="rec-label">${item.label}<span>${item.hint}</span></div>
      <button class="big-btn rec-btn rec-record">● Record</button>
      <button class="big-btn rec-btn rec-play">▶</button>
      <button class="big-btn rec-btn rec-del">✕</button>
      <div class="rec-status">${audio.hasBuffer('rec:' + item.key) ? 'Saved' : ''}</div>`;
    const [recBtn, playBtn, delBtn] = row.querySelectorAll('button');
    const status = row.querySelector('.rec-status');
    if (!canRecord) recBtn.disabled = true;

    recBtn.addEventListener('pointerdown', async () => {
      if (activeRecorder) { activeRecorder.stop(); return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const rec = new MediaRecorder(stream);
        const chunks = [];
        rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
        rec.onstop = async () => {
          stream.getTracks().forEach(t => t.stop());
          activeRecorder = null;
          recBtn.classList.remove('recording');
          recBtn.textContent = '● Record';
          const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
          const buf = await audio.loadBlob('rec:' + item.key, blob);
          if (buf) {
            await recordings.save(item.key, blob);
            speak(item.key, 'rec:' + item.key);
            status.textContent = 'Saved! Playing it back…';
            // Immediate audible proof it actually works on this device —
            // if this can't be heard, the recording won't work in games
            // either, and the parent finds out right now instead of later.
            await audio.play('rec:' + item.key);
            if (status.isConnected) status.textContent = 'Saved!';
          } else {
            status.textContent = 'Recording failed — try again (make sure your mic isn’t muted)';
          }
        };
        rec.start();
        activeRecorder = rec;
        recBtn.classList.add('recording');
        recBtn.textContent = '■ Stop';
        status.textContent = 'Recording… tap Stop when done';
      } catch (e) {
        status.textContent = 'Microphone not available';
      }
    });

    playBtn.addEventListener('pointerdown', () => {
      if (audio.hasBuffer('rec:' + item.key)) audio.play('rec:' + item.key);
      else status.textContent = 'Nothing recorded yet';
    });

    delBtn.addEventListener('pointerdown', async () => {
      await recordings.remove(item.key);
      audio.dropBuffer('rec:' + item.key);
      speak(item.key, null);
      status.textContent = 'Cleared';
    });
  });
}
