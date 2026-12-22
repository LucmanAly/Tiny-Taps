// Every synthesized one-shot sound, from pop() to ringRing(). No downloads.

import { ctx, master, ensureCtx, ensureNoise } from './core.js';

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

// Airy rising sweep as the wand comes down — the wind-up before the magic.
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

// A friendly robot: five quick bleeps and a boop.
export function robot() {
  ensureCtx();
  [523.25, 783.99, 659.25, 1046.5, 880, 392].forEach((freq, i) => tone(freq, i * 0.085, i === 5 ? 0.2 : 0.07, { type: 'square', vol: 0.045 }));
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

/* --- Bubble Pop --- */

// A balloon let go: a fluttering, sagging buzz. Short it is a cheeky "pthh",
// long it is the whole trip around the room.
export function raspberry(len = 0.4, vol = 0.15) {
  ensureCtx();
  const t0 = ctx.currentTime, end = t0 + len;
  const osc = ctx.createOscillator(), flutter = ctx.createOscillator();
  const lips = ctx.createGain(), depth = ctx.createGain(), low = ctx.createBiquadFilter(), g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(250, t0);
  for (let t = 0.07; t < len; t += 0.07) {
    osc.frequency.linearRampToValueAtTime((250 - 140 * t / len) * (0.82 + Math.random() * 0.4), t0 + t);
  }
  flutter.type = 'square';
  flutter.frequency.setValueAtTime(38, t0);
  flutter.frequency.linearRampToValueAtTime(15, end);
  lips.gain.value = 0.55;
  depth.gain.value = 0.45;
  low.type = 'lowpass';
  low.frequency.setValueAtTime(1500, t0);
  low.frequency.linearRampToValueAtTime(620, end);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.setValueAtTime(vol, t0 + len * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  flutter.connect(depth).connect(lips.gain);
  osc.connect(low).connect(lips).connect(g).connect(master);
  osc.start(t0); flutter.start(t0);
  osc.stop(end + 0.05); flutter.stop(end + 0.05);
}

// One puff into a growing bubble: each step is a little higher.
export function puff(step = 0) {
  ensureCtx();
  const f = 260 * 2 ** (step / 12);
  tone(f, 0, 0.13, { type: 'sine', vol: 0.16, glide: f * 1.18 });
}

// A giant bubble bursting: a deep boom with a wet splash on top.
export function boom() {
  ensureCtx();
  tone(150, 0, 0.42, { type: 'sine', vol: 0.42, glide: 46 });
  noiseBurst(0, 0.3, { type: 'lowpass', freq: 900, q: 0.7, vol: 0.4 });
  noiseBurst(0.05, 0.25, { freq: 2600, q: 0.9, vol: 0.14 });
}

/* --- Numbers --- */

// The countdown button: a deep clunk, an alarm that climbs with `near` (0 to
// 1) and engines that growl a little louder each time.
export function ignite(near = 0) {
  ensureCtx();
  const f = 330 * 2 ** near;
  tone(120, 0, 0.16, { type: 'sine', vol: 0.32, glide: 58 });
  tone(f, 0.04, 0.24, { type: 'triangle', vol: 0.16 });
  tone(f * 1.5, 0.04, 0.2, { type: 'triangle', vol: 0.08 });
  noiseBurst(0.02, 0.4 + near * 0.35, { type: 'lowpass', freq: 260 + near * 260, q: 0.8, vol: 0.18 + near * 0.2 });
}

// Lift-off: one big boom, then a roar that climbs away.
export function blast() {
  ensureCtx();
  tone(130, 0, 0.7, { type: 'sine', vol: 0.5, glide: 34 });
  const t0 = ctx.currentTime, end = t0 + 3.4;
  const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = ensureNoise();
  src.loop = true;
  low.type = 'lowpass';
  low.Q.value = 0.8;
  low.frequency.setValueAtTime(700, t0);
  low.frequency.exponentialRampToValueAtTime(320, t0 + 0.5);
  low.frequency.exponentialRampToValueAtTime(1500, end);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.55, t0 + 0.04);
  g.gain.exponentialRampToValueAtTime(0.34, t0 + 1.6);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  src.connect(low).connect(g).connect(master);
  src.start(t0);
  src.stop(end + 0.05);
  tone(70, 0.45, 2.6, { type: 'triangle', vol: 0.13, glide: 520 });
}

// A push of the engines in flight.
export function turbo() {
  ensureCtx();
  noiseBurst(0, 0.45, { type: 'bandpass', freq: 700, q: 0.7, vol: 0.26 });
  tone(240, 0, 0.4, { type: 'triangle', vol: 0.13, glide: 760 });
}

// A firework on its way up, and going off.
export function whistle() {
  ensureCtx();
  tone(720, 0, 0.4, { type: 'sine', vol: 0.08, glide: 2300 });
}
export function crackle() {
  ensureCtx();
  tone(190, 0, 0.22, { type: 'sine', vol: 0.28, glide: 60 });
  noiseBurst(0, 0.16, { type: 'lowpass', freq: 1300, q: 0.7, vol: 0.26 });
  [0.12, 0.2, 0.26, 0.35, 0.41].forEach(at => noiseBurst(at, 0.035, { type: 'highpass', freq: 3200, q: 0.8, vol: 0.1 }));
}

/* --- Matching --- */

// A jack-in-the-box let out: the spring wobbles up.
export function spring(step = 0) {
  ensureCtx();
  const base = 210 * 2 ** (step / 12);
  for (let i = 0; i < 6; i++) tone(base * (i % 2 ? 1.5 : 1) * (1 + i * 0.13), i * 0.05, 0.1, { type: 'triangle', vol: 0.24 - i * 0.028, glide: base * (i % 2 ? 1.1 : 1.7) * (1 + i * 0.13) });
}

// Off a trampoline: a deep stretch, then up, higher with every step.
export function trampoline(step = 0) {
  ensureCtx();
  const f = 110 * 2 ** (step / 6);
  tone(f, 0, 0.16, { type: 'sine', vol: 0.4, glide: f * 0.62 });
  tone(f * 0.8, 0.12, 0.5, { type: 'triangle', vol: 0.3, glide: f * 4.6 });
}

// Falling a very long way.
export function plummet(len = 1.3) {
  ensureCtx();
  tone(1700, 0, len, { type: 'sine', vol: 0.13, glide: 230 });
}

// Cream, right in the face.
export function splat() {
  ensureCtx();
  tone(210, 0, 0.2, { type: 'sine', vol: 0.4, glide: 58 });
  noiseBurst(0, 0.16, { type: 'lowpass', freq: 1500, q: 0.8, vol: 0.42 });
  noiseBurst(0.07, 0.2, { type: 'bandpass', freq: 620, q: 1.4, vol: 0.24 });
}

// One long lick.
export function slurp(len = 0.32) {
  ensureCtx();
  tone(170, 0, len, { type: 'sawtooth', vol: 0.05, glide: 620 });
  tone(260, 0, len, { type: 'sine', vol: 0.16, glide: 980 });
  noiseBurst(0, len, { type: 'bandpass', freq: 1500, q: 1.6, vol: 0.13 });
}

// Excuse me!
export function burp() {
  ensureCtx();
  for (let i = 0; i < 9; i++) tone(92 + (i % 3) * 12 - i * 2, i * 0.048, 0.075, { type: 'sawtooth', vol: 0.2 - i * 0.012, glide: 66 });
}

/* --- My First Words --- */

// A big friendly roar: a growl that swells, shakes and rolls away.
export function roar(len = 1.1) {
  ensureCtx();
  const t0 = ctx.currentTime, end = t0 + len;
  const osc = ctx.createOscillator(), under = ctx.createOscillator(), shake = ctx.createOscillator();
  const throat = ctx.createGain(), depth = ctx.createGain(), low = ctx.createBiquadFilter(), g = ctx.createGain();
  osc.type = under.type = 'sawtooth';
  osc.frequency.setValueAtTime(105, t0);
  osc.frequency.linearRampToValueAtTime(190, t0 + len * 0.28);
  osc.frequency.linearRampToValueAtTime(70, end);
  under.frequency.setValueAtTime(52, t0);
  under.frequency.linearRampToValueAtTime(92, t0 + len * 0.3);
  under.frequency.linearRampToValueAtTime(38, end);
  shake.type = 'triangle';
  shake.frequency.value = 27;
  throat.gain.value = 0.6;
  depth.gain.value = 0.4;
  low.type = 'lowpass';
  low.frequency.setValueAtTime(380, t0);
  low.frequency.linearRampToValueAtTime(1500, t0 + len * 0.3);
  low.frequency.linearRampToValueAtTime(300, end);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.3, t0 + len * 0.22);
  g.gain.setValueAtTime(0.3, t0 + len * 0.55);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  shake.connect(depth).connect(throat.gain);
  osc.connect(low);
  under.connect(low);
  low.connect(throat).connect(g).connect(master);
  for (const o of [osc, under, shake]) { o.start(t0); o.stop(end + 0.05); }
  noiseBurst(len * 0.12, len * 0.7, { type: 'bandpass', freq: 700, q: 0.6, vol: 0.2 });
}

// The chain that pulls the cars up the first hill, higher step by step.
export function clack(step = 0) {
  ensureCtx();
  tone(150 + step * 7, 0, 0.05, { type: 'square', vol: 0.09, glide: 90 });
  tone(820 + step * 22, 0.012, 0.04, { type: 'triangle', vol: 0.1 });
}

/* --- Things That Go: the rescue town --- */

// Somebody calls for help: a cheerful old telephone.
export function phone() {
  ensureCtx();
  [0, 0.42].forEach(t => { for (let i = 0; i < 6; i++) tone(i % 2 ? 1568 : 1244.5, t + i * 0.045, 0.06, { type: 'triangle', vol: 0.13 }); });
}

// A big door on rollers, up or down, that ends with a clang.
export function rollDoor(down = false) {
  ensureCtx();
  for (let i = 0; i < 9; i++) {
    const t = i * 0.042;
    noiseBurst(t, 0.035, { type: 'bandpass', freq: down ? 1500 - i * 90 : 700 + i * 110, q: 1.4, vol: 0.2 });
    tone(down ? 240 - i * 12 : 130 + i * 14, t, 0.035, { type: 'square', vol: 0.05 });
  }
  if (down) { tone(120, 0.4, 0.3, { type: 'sine', vol: 0.4, glide: 48 }); noiseBurst(0.4, 0.16, { type: 'lowpass', freq: 1100, q: 0.8, vol: 0.34 }); tone(523, 0.4, 0.26, { type: 'triangle', vol: 0.06 }); }
}

// An engine that cannot wait to go.
export function rev(step = 0) {
  ensureCtx();
  const f = 62 * 2 ** (step / 12);
  tone(f, 0, 0.5, { type: 'sawtooth', vol: 0.15, glide: f * 3.1 });
  tone(f * 1.5, 0.03, 0.46, { type: 'square', vol: 0.06, glide: f * 4.4 });
  noiseBurst(0, 0.46, { type: 'lowpass', freq: 620, q: 0.9, vol: 0.24 });
}

// Tyres on the road.
export function skid() {
  ensureCtx();
  tone(1150, 0, 0.34, { type: 'sawtooth', vol: 0.045, glide: 720 });
  tone(1410, 0, 0.3, { type: 'triangle', vol: 0.07, glide: 880 });
  noiseBurst(0, 0.32, { type: 'bandpass', freq: 1900, q: 1.8, vol: 0.13 });
}

// Water from a fire hose. Called again and again while it runs.
export function hose() {
  ensureCtx();
  noiseBurst(0, 0.2, { type: 'bandpass', freq: 1500 + Math.random() * 500, q: 0.8, vol: 0.17 });
  noiseBurst(0, 0.18, { type: 'highpass', freq: 4200, q: 0.7, vol: 0.05 });
}
export function sizzle() {
  ensureCtx();
  noiseBurst(0, 0.55, { type: 'highpass', freq: 3600, q: 0.7, vol: 0.13 });
  tone(620, 0, 0.3, { type: 'sine', vol: 0.12, glide: 170 });
}

// A shovel full of earth.
export function scoop() {
  ensureCtx();
  noiseBurst(0, 0.13, { type: 'lowpass', freq: 700 + Math.random() * 600, q: 0.9, vol: 0.3 });
  noiseBurst(0.05, 0.1, { type: 'bandpass', freq: 2100, q: 1.2, vol: 0.07 });
}

// A rope pulled tight, tighter with every step.
export function strain(step = 0) {
  ensureCtx();
  const f = 150 * 2 ** (step / 10);
  for (let i = 0; i < 5; i++) tone(f * (1 + i * 0.07), i * 0.055, 0.06, { type: 'sawtooth', vol: 0.07, glide: f * (1.12 + i * 0.07) });
}

// The street empties like a bathtub.
export function drain() {
  ensureCtx();
  for (let i = 0; i < 15; i++) tone(330 - i * 9, i * 0.15 - i * i * 0.0022, 0.13, { type: 'sine', vol: 0.2, glide: 560 - i * 16 });
  noiseBurst(0, 2, { type: 'bandpass', freq: 520, q: 1.1, vol: 0.14 });
  tone(420, 1.75, 0.5, { type: 'sawtooth', vol: 0.07, glide: 70 });
}

// Blocks coming down.
export function crash() {
  ensureCtx();
  noiseBurst(0, 0.3, { type: 'lowpass', freq: 1200, q: 0.7, vol: 0.38 });
  [0, 0.09, 0.17, 0.28].forEach((t, i) => tone(230 - i * 34, t, 0.12, { type: 'triangle', vol: 0.24, glide: 90 }));
}

// Three more vehicles: a digger's engine and bucket, the jaws of a garbage
// truck, a crane that says "beep, beep" and the ice cream van's tune.
export function digger() {
  ensureCtx();
  [0, 0.12, 0.24, 0.36].forEach(t => { tone(74, t, 0.09, { type: 'sawtooth', vol: 0.12 }); noiseBurst(t, 0.06, { type: 'lowpass', freq: 420, q: 0.8, vol: 0.16 }); });
  tone(300, 0.5, 0.1, { type: 'square', vol: 0.06, glide: 140 });
  noiseBurst(0.5, 0.22, { type: 'lowpass', freq: 900, q: 0.8, vol: 0.28 });
}
export function grinder() {
  ensureCtx();
  tone(110, 0, 0.5, { type: 'sawtooth', vol: 0.08, glide: 330 });
  [0.5, 0.64, 0.8].forEach(t => { noiseBurst(t, 0.09, { type: 'lowpass', freq: 1300, q: 1, vol: 0.28 }); tone(150, t, 0.08, { type: 'square', vol: 0.08, glide: 70 }); });
}
export function crane() {
  ensureCtx();
  [0, 0.3, 0.6].forEach(t => tone(987.77, t, 0.16, { type: 'square', vol: 0.055 }));
  tone(90, 0, 0.8, { type: 'sawtooth', vol: 0.06, glide: 130 });
}
export function jingle() {
  ensureCtx();
  [783.99, 659.25, 783.99, 1046.5, 987.77, 783.99].forEach((f, i) => { tone(f, i * 0.13, 0.26, { type: 'triangle', vol: 0.13 }); tone(f * 2, i * 0.13, 0.12, { type: 'sine', vol: 0.05 }); });
}

/* --- Silly Faces --- */

// A wet nose, an ear or a mouth, slapped onto a face.
export function slap() {
  ensureCtx();
  noiseBurst(0, 0.05, { type: 'bandpass', freq: 2600, q: 0.7, vol: 0.4 });
  tone(420, 0, 0.09, { type: 'triangle', vol: 0.3, glide: 130 });
  tone(240, 0.07, 0.12, { type: 'sine', vol: 0.2, glide: 380 });
}

// A rubber band that lets go.
export function twang() {
  ensureCtx();
  for (let i = 0; i < 9; i++) tone(170 + (i % 2 ? 46 : 0) - i * 6, i * 0.045, 0.07, { type: 'sawtooth', vol: 0.2 - i * 0.02 });
  tone(520, 0, 0.16, { type: 'triangle', vol: 0.26, glide: 170 });
}

// A light bulb that cannot take the high note any longer.
export function glass() {
  ensureCtx();
  noiseBurst(0, 0.07, { type: 'highpass', freq: 4200, q: 0.7, vol: 0.26 });
  [0, 0.035, 0.08, 0.13, 0.2, 0.28].forEach(t => tone(2300 + Math.random() * 2600, t, 0.12, { type: 'sine', vol: 0.07 }));
}

// A cheek comes off a window.
export function unstick() {
  ensureCtx();
  tone(180, 0, 0.3, { type: 'sawtooth', vol: 0.06, glide: 640 });
  tone(700, 0.3, 0.09, { type: 'triangle', vol: 0.34, glide: 1400 });
  noiseBurst(0.29, 0.06, { type: 'bandpass', freq: 1700, q: 0.9, vol: 0.3 });
}

// The very biggest one: it starts deep and does not want to stop.
export function bigBurp(len = 1.3) {
  ensureCtx();
  for (let t = 0; t < len; t += 0.045) {
    const k = t / len, f = 78 + Math.sin(k * 3.14) * 46 + Math.random() * 14;
    tone(f, t, 0.075, { type: 'sawtooth', vol: 0.26 * (1 - k * 0.6), glide: f * 0.7 });
    if (Math.random() < 0.6) noiseBurst(t, 0.05, { type: 'lowpass', freq: 620, q: 1.4, vol: 0.16 * (1 - k) });
  }
}

// A finger on a record: forwards it goes zip, backwards zoop.
export function scratch(speed = 5) {
  ensureCtx();
  ensureNoise();
  const t0 = ctx.currentTime, len = 0.13, up = speed > 0, src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = ensureNoise(); band.type = 'bandpass'; band.Q.value = 3.4;
  band.frequency.setValueAtTime(up ? 520 : 2300, t0); band.frequency.exponentialRampToValueAtTime(up ? 2600 : 430, t0 + len);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.34, t0 + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  src.connect(band).connect(g).connect(master);
  src.start(t0, Math.random()); src.stop(t0 + len + 0.02);
}
