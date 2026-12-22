// The Web Audio graph and everything that plays a real recording.
// iOS requires a user gesture before audio can play; call unlock() from the
// first pointerdown (the splash screen does this).

export let ctx = null;
export let master = null;
let muteGain = null; // separate node so a per-game mute toggle never has to
                      // know or restore the user's actual volume setting
let muted = false;
const buffers = new Map();
const pending = new Map();
let currentSource = null;
let currentName = null;
let currentFinish = null; // promise resolving when currentSource's playback ends

export function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    muteGain = ctx.createGain();
    muteGain.gain.value = muted ? 0 : 1;
    master.connect(muteGain);
    muteGain.connect(ctx.destination);
  }
  return ctx;
}

// Per-game mute toggle (independent of the persisted volume setting in
// Parent Settings) — silences all WebAudio playback until unmuted.
export function setMuted(b) {
  muted = !!b;
  if (muteGain) muteGain.gain.value = muted ? 0 : 1;
}

export function isMuted() {
  return muted;
}

// True only when the context exists and is actually producing sound. Callers
// that fire on a timer rather than a tap (the opening sequence) check this so
// they stay silent instead of scheduling notes into a suspended context that
// browsers will never play.
export function isRunning() {
  return !!ctx && ctx.state === 'running';
}

// Creates the context and asks it to start, for code that runs without a user
// gesture behind it. Browsers are free to refuse — the rejection is swallowed
// and the context simply stays suspended, so the caller falls back to silence
// rather than surfacing an error. Unlike unlock(), this makes no sound of its
// own and is safe to call before any interaction.
export function tryResume() {
  ensureCtx();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx.state === 'running';
}

export function unlock() {
  ensureCtx();
  if (ctx.state === 'suspended') ctx.resume();
  // Play a silent buffer to fully unlock playback on iOS.
  const buf = ctx.createBuffer(1, 1, 22050);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(master);
  src.start(0);
}

// decodeAudioData with a callback-form fallback (older iOS Safari rejects
// the promise form).
function decode(data) {
  return new Promise((resolve, reject) => {
    const p = ctx.decodeAudioData(data, resolve, reject);
    if (p && p.then) p.then(resolve, reject);
  });
}

async function loadOnce(name, url) {
  const p = fetch(url)
    .then(r => {
      if (!r.ok) throw new Error(`audio ${url}: HTTP ${r.status}`);
      return r.arrayBuffer();
    })
    .then(data => decode(data))
    .then(buf => { buffers.set(name, buf); pending.delete(name); return buf; })
    .catch(err => { pending.delete(name); console.warn(err); return null; });
  pending.set(name, p);
  return p;
}

// Loads (and caches) an audio file. Retries once on failure — a flaky
// network blip shouldn't permanently silence an animal for the rest of the
// session.
export async function load(name, url) {
  ensureCtx();
  if (buffers.has(name)) return buffers.get(name);
  if (pending.has(name)) return pending.get(name);
  let buf = await loadOnce(name, url);
  if (!buf) buf = await loadOnce(name, url);
  return buf;
}

// Resolves ctx.resume() or gives up after a short timeout — some mobile
// browsers can leave resume() hanging indefinitely, which would otherwise
// silently block all playback forever.
function resumeWithTimeout(ms = 400) {
  return Promise.race([
    ctx.resume().catch(() => {}),
    new Promise(r => setTimeout(r, ms)),
  ]);
}

// Plays a loaded (or still-loading) buffer. Stops any other recording already
// playing so animal sounds never talk over each other. Always resolves — even
// if the context is suspended or onended never fires — so games can't hang.
// `maxDuration` (seconds), when given, plays only the clip's opening and
// fades out just before the cutoff instead of an abrupt stop.
export async function play(name, { volume = 1, rate = 1, maxDuration = null } = {}) {
  ensureCtx();
  if (ctx.state === 'suspended') await resumeWithTimeout();
  let buf = buffers.get(name);
  if (!buf && pending.has(name)) buf = await pending.get(name);
  if (!buf) return;
  // Never cut off a parent's own recorded voice with an incidental sound
  // (an animal-hello at the start of the next round, etc). Let it finish
  // first, then play. Two recordings back-to-back still interrupt normally.
  if (currentName && currentName.startsWith('rec:') && !name.startsWith('rec:') && currentFinish) {
    await currentFinish;
  } else {
    stopPlayback();
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const g = ctx.createGain();
  const playLen = maxDuration ? Math.min(buf.duration, maxDuration) : buf.duration;
  const truncated = maxDuration && buf.duration > maxDuration;
  const t0 = ctx.currentTime;
  if (truncated) {
    const fade = Math.min(0.15, playLen * 0.3);
    g.gain.setValueAtTime(volume, t0);
    g.gain.setValueAtTime(volume, t0 + playLen - fade);
    g.gain.linearRampToValueAtTime(0.0001, t0 + playLen);
  } else {
    g.gain.value = volume;
  }
  src.connect(g).connect(master);
  currentSource = src;
  currentName = name;
  currentFinish = new Promise(resolve => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (currentSource === src) { currentSource = null; currentName = null; currentFinish = null; }
      resolve();
    };
    src.onended = finish;
    setTimeout(finish, (playLen / rate) * 1000 + 400);
    if (truncated) src.start(0, 0, playLen);
    else src.start(0);
  });
  await currentFinish;
}

// Decode an in-memory blob (e.g. a parent voice recording) into a named
// buffer. Retries the decode once — some browsers intermittently fail
// decodeAudioData on the first attempt right after a MediaRecorder stop.
export async function loadBlob(name, blob) {
  ensureCtx();
  if (!blob || blob.size < 200) { console.warn('loadBlob', name, 'empty/near-empty blob:', blob && blob.size); return null; }
  const data = await blob.arrayBuffer();
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const buf = await decode(data);
      buffers.set(name, buf);
      return buf;
    } catch (e) {
      if (attempt === 1) { console.warn('loadBlob', name, e); return null; }
    }
  }
}

export function hasBuffer(name) {
  return buffers.has(name);
}

// Forgets a clip, such as a recording that a parent deletes.
export function dropBuffer(name) {
  buffers.delete(name);
}

// The recording itself, for the band (band.js), which plays pieces of it in tune.
export const bufferOf = name => buffers.get(name) || null;

// A character's recorded vocalisation (a giggle, a coo) played over whatever
// else is sounding, rather than taking turns with it as play() does: one at a
// time per `channel` (a new giggle replaces her last one), and softer while a
// parent's own recording is speaking. Returns false, playing nothing, when the
// clip is not loaded yet or audio is not running, so the caller can fall back
// to a synthesized sound.
const voices = new Map();
export function playVoice(name, { channel = 'voice', volume = 1, rate = 1 } = {}) {
  ensureCtx();
  const buf = buffers.get(name);
  if (!buf) return false;
  if (ctx.state !== 'running') { ctx.resume().catch(() => {}); return false; }
  const t0 = ctx.currentTime;
  const prev = voices.get(channel);
  if (prev) {
    prev.gain.gain.setTargetAtTime(0, t0, 0.02);
    try { prev.src.stop(t0 + 0.1); } catch (e) { /* already stopped */ }
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const gain = ctx.createGain();
  const parentSpeaking = currentName && currentName.startsWith('rec:');
  gain.gain.value = volume * (parentSpeaking ? 0.45 : 1);
  src.connect(gain).connect(master);
  const entry = { src, gain };
  voices.set(channel, entry);
  src.onended = () => { if (voices.get(channel) === entry) voices.delete(channel); };
  src.start(t0);
  return true;
}

export function setVolume(v) {
  ensureCtx();
  master.gain.value = Math.max(0, Math.min(1, v));
}

export function stopPlayback() {
  if (currentSource) {
    try { currentSource.stop(); } catch (e) { /* already stopped */ }
    currentSource = null;
  }
  currentName = null;
  currentFinish = null;
}

export function duration(name) {
  const buf = buffers.get(name);
  return buf ? buf.duration : 0;
}

// Two seconds of white noise, shared by the weather beds and the textured
// one-shot effects.
let noiseBuffer = null;
export function ensureNoise() {
  if (noiseBuffer) return noiseBuffer;
  // Two seconds is long enough that the loop point is not audible as a pulse.
  const len = Math.floor(ctx.sampleRate * 2);
  noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuffer.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}
