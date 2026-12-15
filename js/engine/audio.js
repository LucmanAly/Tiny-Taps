// WebAudio manager: real-recording playback + synthesized cheerful earcons.
// iOS requires a user gesture before audio can play; call unlock() from the
// first pointerdown (the splash screen does this).

let ctx = null;
let master = null;
let muteGain = null; // separate node so a per-game mute toggle never has to
                      // know or restore the user's actual volume setting
let muted = false;
const buffers = new Map();
const pending = new Map();
let currentSource = null;
let currentName = null;
let currentFinish = null; // promise resolving when currentSource's playback ends

function ensureCtx() {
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

// Drop a decoded buffer, e.g. a parent recording that was just deleted.
export function forget(name) {
  buffers.delete(name);
}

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

/* ---------------- synthesized earcons ---------------- */

function tone(freq, start, dur, { type = 'sine', vol = 0.25, glide = 0 } = {}) {
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function pop() {
  ensureCtx();
  tone(520, 0, 0.09, { type: 'triangle', vol: 0.35, glide: 900 });
}

export function boing() {
  ensureCtx();
  tone(300, 0, 0.25, { type: 'sine', vol: 0.3, glide: 150 });
  tone(450, 0.06, 0.22, { type: 'sine', vol: 0.15, glide: 220 });
}

export function chime() {
  ensureCtx();
  [523.25, 659.25, 783.99].forEach((f, i) => tone(f, i * 0.09, 0.5, { vol: 0.22 }));
}

export function sparkle() {
  ensureCtx();
  [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, i * 0.05, 0.25, { vol: 0.12 }));
}

export function tada() {
  ensureCtx();
  const notes = [523.25, 523.25, 523.25, 659.25, 783.99, 1046.5];
  const times = [0, 0.12, 0.24, 0.36, 0.48, 0.66];
  notes.forEach((f, i) => tone(f, times[i], i === notes.length - 1 ? 0.7 : 0.18, { type: 'triangle', vol: 0.22 }));
  sparkleAt(0.66);
}

function sparkleAt(offset) {
  [1568, 2093, 2637].forEach((f, i) => tone(f, offset + i * 0.06, 0.3, { vol: 0.1 }));
}

// Single musical note for the music game.
export function note(freq) {
  ensureCtx();
  tone(freq, 0, 0.55, { type: 'triangle', vol: 0.32 });
  tone(freq * 2, 0, 0.3, { type: 'sine', vol: 0.08 });
}

// A happy "yum!" bite — ascending triangle glide with a soft sparkle tail,
// matching pop()'s positive character (was previously a descending square
// wave, which read as an error buzzer rather than a reward).
export function chomp() {
  ensureCtx();
  tone(240, 0, 0.09, { type: 'triangle', vol: 0.32, glide: 520 });
  tone(600, 0.07, 0.16, { type: 'sine', vol: 0.16, glide: 950 });
}

/* --- opening-sequence earcons ---
   Deliberately quieter than the in-game set: these play under an animation
   rather than as feedback for something the child did, so they should colour
   the scene without demanding attention. */

// A soft, round footfall. Low and short so it reads as a cosy step on carpet
// rather than a thud.
export function footstep() {
  ensureCtx();
  tone(160, 0, 0.10, { type: 'sine', vol: 0.09, glide: 104 });
}

// Friendly two-note "hello" for the wave.
export function greet() {
  ensureCtx();
  tone(523.25, 0, 0.15, { type: 'triangle', vol: 0.17 });
  tone(698.46, 0.12, 0.24, { type: 'triangle', vol: 0.15 });
}

// Airy rising sweep as the wand comes down — the wind-up before the magic.
// The baby, tapped. Three quick rising blips with a little pitch jitter so
// repeated taps are not identical — a happy babble rather than a literal
// giggle, which oscillators cannot honestly manage.
export function babble() {
  ensureCtx();
  const base = 620 + Math.random() * 90;
  [0, 1, 2].forEach(i => {
    const jitter = 0.94 + Math.random() * 0.12;
    tone(base * (1 + i * 0.22) * jitter, i * 0.085, 0.14,
      { type: 'triangle', vol: 0.15 - i * 0.015 });
  });
}

// A proper laugh: five quick blips alternating up and down in pitch (rather
// than babble()'s single upward run), each with its own small upward glide,
// so it reads as a rhythmic chuckle. Used for the baby's biggest delighted
// moments — still an oscillator, so still an approximation, but a busier one.
export function giggle() {
  ensureCtx();
  const base = 700 + Math.random() * 60;
  [0, 1, 2, 3, 4].forEach(i => {
    const jitter = 0.96 + Math.random() * 0.08;
    const f = base * (i % 2 === 0 ? 1 : 1.16) * jitter;
    tone(f, i * 0.09, 0.11,
      { type: 'triangle', vol: 0.16 - i * 0.012, glide: f * 1.12 });
  });
}

// A calm, content sound — two soft rising tones, slower and lower than
// giggle(). Used when the baby is settled but still awake (e.g. back in the
// pen after a cart ride).
export function coo() {
  ensureCtx();
  tone(480, 0, 0.32, { type: 'sine', vol: 0.14, glide: 520 });
  tone(500, 0.22, 0.34, { type: 'sine', vol: 0.12, glide: 560 });
}

// The "drifting off to sleep" cue: two slow, quiet *descending* tones —
// coo()'s mirror image in contour, so it reads as settling down rather than
// perking up.
export function sleepyCoo() {
  ensureCtx();
  tone(450, 0, 0.4, { type: 'sine', vol: 0.10, glide: 340 });
  tone(430, 0.28, 0.42, { type: 'sine', vol: 0.08, glide: 300 });
}

export function whoosh() {
  ensureCtx();
  tone(300, 0, 0.30, { type: 'sine', vol: 0.09, glide: 1250 });
}

// One rainbow band sweeping in. Called on a pentatonic scale so the notes
// still sound sweet together when they overlap.
export function shimmer(freq) {
  ensureCtx();
  tone(freq, 0, 0.45, { type: 'sine', vol: 0.12 });
  tone(freq * 2, 0, 0.20, { type: 'sine', vol: 0.04 });
}

// Warm resolving chord as the logo settles. A gentle finish rather than a
// fanfare, because the menu appears immediately afterwards.
export function softFanfare() {
  ensureCtx();
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
    tone(f, i * 0.055, 0.8, { type: 'triangle', vol: 0.12 }));
}

/* ---------------- weather ambience ----------------
   Everything above is a one-shot earcon. Weather needs the opposite: a quiet
   bed that runs for as long as the weather lasts. It is synthesized from
   looping white noise rather than a recording, so it costs no download and
   works offline like the rest of the app.

   The chain is noise -> filter -> gain -> master, and `master` already feeds
   `muteGain`, so the per-game mute button silences the bed for free. */

const BED_FADE_IN = 0.8;
const BED_FADE_OUT = 0.6;

const BEDS = {
  // Rain is mostly high frequencies; a highpass leaves the hiss of falling
  // water without the rumble that makes small speakers sound broken.
  rain: { filter: 'highpass', freq: 900, q: 0.6, gain: 0.05 },
  // Wind is the opposite: low and hollow, and it has to breathe rather than
  // hiss, so gustAt() below keeps moving the cutoff and the level.
  wind: { filter: 'lowpass', freq: 420, q: 0.9, gain: 0.06 },
};

let noiseBuffer = null;
let bed = null;           // { kind, src, filter, gain, gustTimer }

function ensureNoise() {
  if (noiseBuffer) return noiseBuffer;
  // Two seconds is long enough that the loop point is not audible as a pulse.
  const len = Math.floor(ctx.sampleRate * 2);
  noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuffer.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

// Wind gusts: nudge the cutoff and level every couple of seconds so it swells
// and falls instead of sitting on one note.
function gustAt(b) {
  if (!bed || bed !== b) return;
  const spec = BEDS.wind;
  const now = ctx.currentTime;
  const span = 1.6 + Math.random() * 1.8;
  b.filter.frequency.cancelScheduledValues(now);
  b.filter.frequency.linearRampToValueAtTime(spec.freq * (0.6 + Math.random() * 0.9), now + span);
  b.gain.gain.cancelScheduledValues(now);
  b.gain.gain.linearRampToValueAtTime(spec.gain * (0.45 + Math.random() * 0.75), now + span);
  b.gustTimer = setTimeout(() => gustAt(b), span * 1000);
}

function tearDownBed(b) {
  if (!b) return;
  clearTimeout(b.gustTimer);
  const now = ctx.currentTime;
  b.gain.gain.cancelScheduledValues(now);
  b.gain.gain.setValueAtTime(b.gain.gain.value, now);
  b.gain.gain.linearRampToValueAtTime(0.0001, now + BED_FADE_OUT);
  try { b.src.stop(now + BED_FADE_OUT + 0.05); } catch (e) { /* already stopped */ }
}

// kind: 'rain' | 'wind' | null. Safe to call with the kind already playing —
// it is a no-op rather than a restart, so a redraw can never stack two beds.
export function setWeatherBed(kind) {
  // Never schedule into a context browsers will not run: without a user
  // gesture the nodes would play silently and then be audible later at the
  // wrong moment. Callers re-invoke after the first tap.
  if (!isRunning()) {
    // Stopping still has to work even in a suspended context, so a bed left
    // over from before cannot come back when the context resumes.
    if (!kind) stopWeatherBed();
    return;
  }
  if (bed && bed.kind === kind) return;

  tearDownBed(bed);
  bed = null;
  if (!kind || !BEDS[kind]) return;

  const spec = BEDS[kind];
  const src = ctx.createBufferSource();
  src.buffer = ensureNoise();
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = spec.filter;
  filter.frequency.value = spec.freq;
  filter.Q.value = spec.q;

  const gain = ctx.createGain();
  const t0 = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(spec.gain, t0 + BED_FADE_IN);

  src.connect(filter).connect(gain).connect(master);
  src.start(t0);

  bed = { kind, src, filter, gain, gustTimer: 0 };
  if (kind === 'wind') bed.gustTimer = setTimeout(() => gustAt(bed), BED_FADE_IN * 1000);
}

// Called from a game's teardown so leaving it can never leave audio running.
export function stopWeatherBed() {
  tearDownBed(bed);
  bed = null;
}

export function weatherBed() {
  return bed ? bed.kind : null;
}

/* ---------------- sibling-moment earcons ----------------
   Four more one-shot sounds, alongside the library above, for the "Play
   Together" moments. Two (the rattle and the claps) want a percussive,
   noise-based character that a pure oscillator can't honestly produce, so
   they reuse the same white-noise buffer built for the weather beds
   (`ensureNoise()`), played once through rather than looped. */

// A single short, filtered, fast-decaying burst of noise — the building
// block for both rattleShake() and clapClap() below.
function noiseBurst(start, dur, { type = 'bandpass', freq = 2200, q = 1.2, vol = 0.22 } = {}) {
  const t0 = ctx.currentTime + start;
  const src = ctx.createBufferSource();
  src.buffer = ensureNoise();
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0, Math.random() * 1.5, dur + 0.02);
}

// Offering a toy. Warmer and slower than pop() — two soft rising notes
// rather than one quick one.
export function gentleGift() {
  ensureCtx();
  tone(440, 0, 0.22, { type: 'triangle', vol: 0.18 });
  tone(587.33, 0.12, 0.3, { type: 'triangle', vol: 0.2 });
}

// Three short shaker-like bursts, close together.
export function rattleShake() {
  ensureCtx();
  [0, 0.12, 0.24].forEach(t => noiseBurst(t, 0.09, { freq: 2600 + Math.random() * 600, vol: 0.2 }));
}

// Two sharp, close percussive clicks.
export function clapClap() {
  ensureCtx();
  noiseBurst(0, 0.05, { type: 'highpass', freq: 1800, q: 0.7, vol: 0.28 });
  noiseBurst(0.16, 0.05, { type: 'highpass', freq: 1800, q: 0.7, vol: 0.26 });
}

// A short duck-like blip: a fast down-then-up pitch bend on a square wave.
export function quack() {
  ensureCtx();
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(340, t0);
  osc.frequency.exponentialRampToValueAtTime(180, t0 + 0.07);
  osc.frequency.exponentialRampToValueAtTime(260, t0 + 0.14);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + 0.2);
}

/* ---------------- Play House world earcons ----------------
   Short, soft one-shots for things the child touches in the Play House world.
   Like the sibling-moment set above, the textured ones reuse the shared
   white-noise buffer rather than any recording. */

// Leaves shaking: a short wash of filtered noise that swells and fades.
export function rustle() {
  ensureCtx();
  [0, 0.07, 0.15].forEach((t, i) => noiseBurst(t, 0.16, { freq: 1500 + i * 500, q: 0.8, vol: 0.12 }));
}

// Feet landing in a puddle: a low wet burst with a falling plop under it.
export function splash() {
  ensureCtx();
  noiseBurst(0, 0.22, { type: 'lowpass', freq: 1400, q: 0.7, vol: 0.32 });
  noiseBurst(0.04, 0.16, { freq: 3200, q: 1, vol: 0.12 });
  tone(420, 0, 0.18, { type: 'sine', vol: 0.12, glide: 160 });
}

// A gentle camera shutter for the sibling photos: two dry clicks.
export function shutter() {
  ensureCtx();
  noiseBurst(0, 0.035, { type: 'highpass', freq: 2400, q: 0.8, vol: 0.3 });
  noiseBurst(0.09, 0.05, { type: 'highpass', freq: 1700, q: 0.8, vol: 0.24 });
}

// One music-box note. `step` walks up a pentatonic scale so any sequence of
// taps sounds like a tune.
const BELL_SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
export function bell(step = 0) {
  ensureCtx();
  const f = BELL_SCALE[((step % BELL_SCALE.length) + BELL_SCALE.length) % BELL_SCALE.length];
  tone(f, 0, 0.9, { type: 'sine', vol: 0.16 });
  tone(f * 3, 0, 0.25, { type: 'sine', vol: 0.03 });
}

// Packing snow: a soft, low crunch.
export function crunch() {
  ensureCtx();
  noiseBurst(0, 0.12, { type: 'lowpass', freq: 900, q: 0.6, vol: 0.28 });
  noiseBurst(0.06, 0.1, { type: 'bandpass', freq: 1800, q: 1.4, vol: 0.12 });
}

// Something soft landing on the floor.
export function thud() {
  ensureCtx();
  tone(140, 0, 0.14, { type: 'sine', vol: 0.22, glide: 70 });
  noiseBurst(0, 0.06, { type: 'lowpass', freq: 600, q: 0.7, vol: 0.12 });
}

// A squeaky toy or pram wheel: a quick up-down chirp.
export function squeak() {
  ensureCtx();
  tone(900, 0, 0.08, { type: 'triangle', vol: 0.14, glide: 1500 });
  tone(1400, 0.08, 0.1, { type: 'triangle', vol: 0.11, glide: 900 });
}

// Drinking from a bottle: three little rising gulps.
export function glug() {
  ensureCtx();
  [0, 0.22, 0.44].forEach(t => tone(260, t, 0.12, { type: 'sine', vol: 0.16, glide: 420 }));
}

/* --- Play House vegetable patch --- */

// Water pouring from the watering can: a soft hiss with a bright droplet
// blip. Called repeatedly while it pours, so each call is very short.
export function trickle() {
  ensureCtx();
  noiseBurst(0, 0.16, { type: 'bandpass', freq: 2800 + Math.random() * 900, q: 2.2, vol: 0.06 });
  tone(1300 + Math.random() * 900, 0.02, 0.07, { type: 'sine', vol: 0.035, glide: 2100 });
}

// A plant growing a stage: a little rising "pip-pop".
export function sprout() {
  ensureCtx();
  tone(392, 0, 0.12, { type: 'triangle', vol: 0.16, glide: 587.33 });
  tone(783.99, 0.09, 0.22, { type: 'sine', vol: 0.12 });
}

// Pulling something up out of the soil: a round "thwop" and a sparkle.
export function pluck() {
  ensureCtx();
  noiseBurst(0, 0.07, { type: 'lowpass', freq: 700, q: 0.7, vol: 0.18 });
  tone(170, 0, 0.14, { type: 'triangle', vol: 0.3, glide: 540 });
  sparkleAt(0.12);
}

/* --- Play House garden and house --- */

// A little bird's tweet: two quick upward whistles, pitched a touch
// differently each time so a flock does not sound like one bird.
export function chirp() {
  ensureCtx();
  const f = 2300 + Math.random() * 700;
  tone(f, 0, 0.07, { type: 'sine', vol: 0.09, glide: f * 1.35 });
  tone(f * 1.08, 0.1, 0.09, { type: 'sine', vol: 0.08, glide: f * 1.5 });
}

// A lamp's pull-cord switch.
export function click() {
  ensureCtx();
  noiseBurst(0, 0.025, { type: 'highpass', freq: 3000, q: 0.8, vol: 0.22 });
  tone(1900, 0, 0.03, { type: 'square', vol: 0.04 });
}

/* --- Shape Builder toys coming alive --- */

// A friendly two-beep toy-car horn.
export function honk() {
  ensureCtx();
  [0, 0.2].forEach(t => {
    tone(392, t, 0.14, { type: 'square', vol: 0.06 });
    tone(494, t, 0.14, { type: 'square', vol: 0.05 });
  });
}

// A toy train whistle: two soft chords that each slide up a touch.
export function toot() {
  ensureCtx();
  [0, 0.34].forEach(t => {
    tone(587.33, t, 0.28, { type: 'triangle', vol: 0.14, glide: 622 });
    tone(739.99, t, 0.28, { type: 'triangle', vol: 0.11, glide: 784 });
  });
}

// Rocket lift-off: a low, soft rumble under a slow rising sweep.
export function rumble() {
  ensureCtx();
  noiseBurst(0, 1.1, { type: 'lowpass', freq: 420, q: 0.7, vol: 0.28 });
  tone(110, 0, 1.2, { type: 'sine', vol: 0.12, glide: 440 });
}

/* --- Things That Go: one friendly, distinct sound per vehicle --- */

// Fire engine: a two-tone "nee-naw", twice.
export function siren() {
  ensureCtx();
  [0, 0.5].forEach(t => {
    tone(740, t, 0.24, { type: 'triangle', vol: 0.12 });
    tone(587.33, t + 0.25, 0.24, { type: 'triangle', vol: 0.12 });
  });
}

// School bus: two quick, high "beep beep"s.
export function beepBeep() {
  ensureCtx();
  [0, 0.17].forEach(t => tone(880, t, 0.11, { type: 'square', vol: 0.05 }));
}

// Tractor: a slow, low putt-putt-putt.
export function puttPutt() {
  ensureCtx();
  [0, 0.16, 0.32, 0.48, 0.64].forEach(t => {
    tone(92, t, 0.1, { type: 'square', vol: 0.06 });
    noiseBurst(t, 0.07, { type: 'lowpass', freq: 500, q: 0.8, vol: 0.12 });
  });
}

// Helicopter: rotor chops speeding up a little.
export function chopChop() {
  ensureCtx();
  for (let i = 0, t = 0; i < 9; i++, t += 0.13 - i * 0.004) {
    noiseBurst(t, 0.06, { type: 'lowpass', freq: 900, q: 1, vol: 0.2 });
  }
}

// Boat: a deep, round foghorn.
export function foghorn() {
  ensureCtx();
  tone(130.81, 0, 0.9, { type: 'sawtooth', vol: 0.05 });
  tone(130.81, 0, 0.9, { type: 'sine', vol: 0.12 });
}

// Aeroplane: a soft rising jet whoosh.
export function jet() {
  ensureCtx();
  noiseBurst(0, 1.2, { type: 'bandpass', freq: 900, q: 0.6, vol: 0.18 });
  tone(220, 0, 1.2, { type: 'sine', vol: 0.06, glide: 520 });
}

// Bicycle: a bright ring-ring bell.
export function ringRing() {
  ensureCtx();
  [0, 0.16].forEach(t => {
    tone(2093, t, 0.3, { type: 'sine', vol: 0.09 });
    tone(2637, t, 0.22, { type: 'sine', vol: 0.05 });
  });
}
