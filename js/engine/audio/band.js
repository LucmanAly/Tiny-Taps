// A band in a box. Every instrument is worked out once as one short sound, with
// nothing to download, and then played higher, lower, sooner or longer. A song
// is played step by step (sixteen to a bar) a moment ahead of the clock, so it
// can be joined, sped up, slowed down or stopped by a finger at any time.

import { ctx, master, ensureCtx, bufferOf } from './core.js';

const RATE = 32000, TAU = Math.PI * 2;
const hzOf = midi => 440 * 2 ** ((midi - 69) / 12), midiOf = hz => 69 + 12 * Math.log2(hz / 440);

// One sound of `sec` seconds; `at(t)` gives it at every moment.
function wave(sec, at, base = null, more = {}) {
  const data = new Float32Array(Math.floor(sec * RATE));
  let top = 0;
  for (let i = 0; i < data.length; i++) { const v = at(i / RATE, i); data[i] = v; if (v > top) top = v; else if (-v > top) top = -v; }
  const fade = Math.min(data.length, 500);
  for (let i = 0; i < data.length; i++) data[i] *= 0.9 / top * Math.min(1, (data.length - i) / fade);
  return { data, base, ...more };
}
// Many sines at once: [times the note, how loud, how fast it fades, how slowly it comes].
const chord = (list, f, t) => { let v = 0; for (const [n, a, fall, rise] of list) v += a * Math.sin(TAU * f * n * t) * (fall ? Math.exp(-t * fall) : 1) * (rise ? Math.min(1, t / rise) : 1); return v; };
const noise = () => Math.random() * 2 - 1;
const sizzle = t => { let v = 0; for (const f of [2053, 3010, 3697, 4133, 5411, 6087]) v += Math.sin(TAU * f * t) > 0 ? 1 : -1; return v / 6; };
// Noise without its low end.
const thin = () => { let old = 0; return () => { const n = noise(), v = n - old; old = n; return v; }; };

const MAKE = {
  kick: () => { let p = 0; return wave(0.4, t => { p += TAU * (48 + 130 * Math.exp(-t * 30)) / RATE; return Math.tanh(Math.sin(p) * 1.7) * Math.exp(-t * 8) + noise() * 0.3 * Math.exp(-t * 260); }); },
  snare: () => { const n = thin(); return wave(0.26, t => n() * 0.6 * Math.exp(-t * 19) + noise() * 0.35 * Math.exp(-t * 26) + Math.sin(TAU * 196 * t) * 0.7 * Math.exp(-t * 30)); },
  hat: () => { const n = thin(); return wave(0.07, t => (n() + sizzle(t) * 0.5) * Math.exp(-t * 75)); },
  clap: () => { const n = thin(); return wave(0.22, t => (n() * 0.5 + noise() * 0.5) * (t < 0.03 ? Math.exp(-((t % 0.01) * 260)) : Math.exp(-(t - 0.03) * 24))); },
  crash: () => { const n = thin(); return wave(1.5, t => (n() * 0.8 + sizzle(t) * 0.45) * (Math.exp(-t * 3.2) + Math.exp(-t * 40) * 0.6)); },
  shaker: () => { const n = thin(); return wave(0.09, t => n() * Math.min(1, t / 0.012) * Math.exp(-t * 46)); },
  tom: () => { let p = 0; const f = hzOf(45); return wave(0.7, t => { p += TAU * f * (1 + 0.7 * Math.exp(-t * 24)) / RATE; return (Math.sin(p) + 0.3 * Math.sin(p * 1.6)) * Math.exp(-t * 6) + noise() * 0.25 * Math.exp(-t * 120); }, 45); },
  // A plucked string: a little noise running round and round, getting softer.
  guitar: () => {
    const n = 204, ring = new Float32Array(n + 1); let low = 0;
    for (let i = 0; i <= n; i++) { low += (noise() - low) * 0.55; ring[i] = low; }
    let i = 0;
    return wave(1.9, t => { const a = ring[i], b = ring[(i + 1) % (n + 1)]; ring[i] = (a + b) * 0.4985; i = (i + 1) % (n + 1); return Math.tanh(a * 5) * Math.min(1, t * 400); }, midiOf(RATE / (n + 1.5)));
  },
  tuba: () => { const f = hzOf(38), list = [[1, 1], [2, 0.85], [3, 0.6], [4, 0.42], [5, 0.3], [6, 0.2], [7, 0.13], [8, 0.08]].map(([n, a]) => [n, a, 0.6 + n * 0.5, 0.012 + n * 0.008]); return wave(1.1, t => Math.tanh(chord(list, f, t) * 0.9), 38, { hold: true }); },
  trumpet: () => {
    const f = hzOf(67), list = []; for (let n = 1; n < 13; n++) list.push([n, Math.exp(-(((n * f - 1250) / 1500) ** 2)) + 0.12, 0, 0.014 + n * 0.006]);
    let p = 0; return wave(1.7, t => { p += (1 + 0.006 * Math.min(1, Math.max(0, t - 0.22) * 4) * Math.sin(TAU * 5.4 * t)) / RATE; return Math.tanh(chord(list, f, p) * 0.5) * Math.min(1, t / 0.02); }, 67, { hold: true });
  },
  accordion: () => { const f = hzOf(62), a = [], b = []; for (let n = 1; n < 11; n++) { const k = (n % 2 ? 1 : 0.55) / n ** 0.85; a.push([n, k, 0, 0.05]); b.push([n * 1.005, k * 0.8, 0, 0.05]); } return wave(1.8, t => chord(a, f, t) + chord(b, f, t), 62, { hold: true }); },
  piano: () => { const f = hzOf(62), list = []; for (let n = 1; n < 10; n++) list.push([n * (1 + 0.0004 * n * n), 1 / n ** 1.15, 1.7 + n * 0.75]); return wave(1.5, t => chord(list, f, t) + noise() * 0.16 * Math.exp(-t * 160), 62); },
  xylo: () => { const f = hzOf(80); return wave(0.8, t => Math.sin(TAU * f * t) * Math.exp(-t * 7) + 0.42 * Math.sin(TAU * f * 3.93 * t) * Math.exp(-t * 17) + 0.2 * Math.sin(TAU * f * 9.2 * t) * Math.exp(-t * 60), 80); },
};
const LOUD = { kick: 0.95, snare: 0.5, hat: 0.2, clap: 0.42, crash: 0.42, shaker: 0.34, tom: 0.8, guitar: 0.34, tuba: 0.62, trumpet: 0.3, accordion: 0.2, piano: 0.4, xylo: 0.42, voice: 0.7 };
const kept = new Map();
function sound(name) {
  if (!kept.has(name)) {
    const { data, ...rest } = MAKE[name](), buffer = ctx.createBuffer(1, data.length, RATE);
    buffer.getChannelData(0).set(data);
    kept.set(name, { buffer, ...rest });
  }
  return kept.get(name);
}

export function createBand() {
  ensureCtx();
  const bus = ctx.createGain(), press = ctx.createDynamicsCompressor(), slow = ctx.createBiquadFilter(), out = ctx.createGain();
  bus.gain.value = 0.62; slow.type = 'lowpass'; slow.frequency.value = 18000;
  press.threshold.value = -14; press.ratio.value = 5; press.attack.value = 0.004; press.release.value = 0.16;
  // Pressing adds loudness of its own; this takes it back, and leaves room for
  // the effects of a game on top.
  out.gain.value = 0.62;
  bus.connect(slow).connect(press).connect(out).connect(master);
  let song = null, at = 0, next = 0, last = null, wasRunning = false, running = 0, coming = [], over = false;
  const live = new Map(), heard = new Set();
  const clock = () => (ctx.state === 'running' ? ctx.currentTime : performance.now() / 1000);

  const self = {
    rate: 1,        // how fast the song goes; 1 is as written
    vinyl: false,   // whether the notes get higher and lower with it, like a record
    // Every sound that is needed soon, one a moment, so nothing stutters later.
    warm(names, done) { const list = names.filter(n => !kept.has(n)); const one = () => { if (over || !list.length) { if (done) done(); return; } sound(list.shift()); setTimeout(one, 0); }; one(); },
    get beat() { return at / 4; },
    get step() { return at; },
    get playing() { return !!song; },
    get length() { return song ? song.steps : 0; },
    get bar() { return Math.floor(at / 16); },

    // One note. `when` is in seconds from now; `len` how long it is held.
    play(name, midi = null, { when = 0, vol = 1, len = null, bend = 1, slide = 0 } = {}) {
      if (over || running > 46 || ctx.state !== 'running') return;
      const s = sound(name), src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + Math.max(0, when), v = LOUD[name] * vol;
      src.buffer = s.buffer;
      const speed = (s.base === null || midi === null ? 1 : 2 ** ((midi - s.base) / 12)) * bend * (self.vinyl ? Math.max(0.35, Math.min(2.6, self.rate)) : 1);
      src.playbackRate.setValueAtTime(speed, t);
      if (slide) src.playbackRate.exponentialRampToValueAtTime(speed * 2 ** (slide / 12), t + (len || 0.4));
      g.gain.setValueAtTime(v, t);
      const end = s.hold || len ? Math.min(len || 0.4, s.buffer.duration / speed) : s.buffer.duration / speed;
      if (s.hold || len) g.gain.setTargetAtTime(0, t + end * 0.86, 0.035);
      src.connect(g).connect(bus);
      running++; src.onended = () => { running--; g.disconnect(); };
      src.start(t); src.stop(t + end + (s.hold || len ? 0.16 : 0));
    },
    // An animal sings: `voice` says where in its recording it holds which tone.
    sing(voice, midi, { when = 0, vol = 1, len = 0.4 } = {}) {
      const buffer = bufferOf(voice.name);
      if (!buffer || over || running > 46 || ctx.state !== 'running') return false;
      const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + Math.max(0, when);
      src.buffer = buffer;
      const speed = hzOf(midi) / voice.hz * (self.vinyl ? Math.max(0.35, Math.min(2.6, self.rate)) : 1), v = LOUD.voice * vol * (voice.loud || 1), hold = Math.min(len, voice.len / speed);
      src.playbackRate.value = speed;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.018); g.gain.setTargetAtTime(0, t + hold * 0.85, 0.04);
      src.connect(g).connect(bus);
      running++; src.onended = () => { running--; g.disconnect(); };
      src.start(t, voice.at); src.stop(t + hold + 0.2);
      return true;
    },
    // How long to wait so that a touch falls on the beat; nothing if it just did.
    wait(grid = 1) { if (!song || !self.rate) return 0; const k = at / grid, f = k - Math.floor(k); return f < 0.35 ? 0 : (1 - f) * grid / (song.speed * self.rate); },

    // `song` is { steps, speed (steps a second), parts: { name: [notes of each step] } }.
    begin(what) { song = what; at = 0; next = 0; last = null; coming = []; },
    halt() { song = null; coming = []; },
    // Who plays along, and how loud; 0 is silent.
    part(name, vol = 1) { if (vol) live.set(name, vol); else live.delete(name); },
    parts: () => [...live.keys()],
    silence() { live.clear(); },
    voices: new Map(),
    hear(fn) { heard.add(fn); return () => heard.delete(fn); },
    volume(v, sec = 0.1) { if (!over) bus.gain.setTargetAtTime(0.62 * v, ctx.currentTime, sec); },
    muffle(on) { if (!over) slow.frequency.setTargetAtTime(on ? 520 : 18000, ctx.currentTime, 0.08); },

    tick() {
      const now = clock(), awake = ctx.state === 'running';
      const dt = last === null || awake !== wasRunning ? 0 : Math.max(0, Math.min(0.25, now - last));
      last = now; wasRunning = awake;
      if (!song) return;
      const speed = song.speed * self.rate;
      at += dt * speed;
      if (at < 0) at += song.steps;
      if (self.rate <= 0) { next = Math.ceil(at); coming = []; } else {
        if (next < at - 2) next = Math.ceil(at);
        while (next < at + 0.12 * speed) {
          const step = next % song.steps, when = (next + (step % 2 ? song.swing || 0 : 0) - at) / speed;
          for (const [name, vol] of live) for (const n of song.parts[name]?.[step] || []) {
            if (n.voice) self.sing(self.voices.get(name), n.midi + self.voices.get(name).up, { when, vol: vol * (n.vol || 1), len: n.len / speed }); else self.play(n.s, n.midi, { when, vol: vol * (n.vol || 1), len: n.len ? n.len / speed : null });
            if (coming.length < 200) coming.push({ at: next, name, n });
          }
          next++;
        }
      }
      if (coming.length) { const due = coming.filter(c => c.at <= at); if (due.length) { coming = coming.filter(c => c.at > at); for (const c of due) for (const fn of heard) fn(c.name, c.n); } }
      // The song starts again from the top, for as long as somebody plays it.
      if (at >= song.steps && next >= song.steps) { at -= song.steps; next -= song.steps; coming.forEach(c => { c.at -= song.steps; }); self.rounds = (self.rounds || 0) + 1; }
    },
    stop() { if (over) return; over = true; song = null; bus.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => out.disconnect(), 500); },
  };
  return self;
}
