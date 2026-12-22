// A voice that sings for as long as somebody holds it: a buzzing throat behind
// two filters that work like an open or a round mouth. No words, no download.
// sing() starts one; note() moves it and stop() lets it die away. A voice that
// is no longer told anything falls silent by itself, so none can be left on.

import { ctx, master, ensureCtx } from './core.js';

export function sing({ robot = false } = {}) {
  ensureCtx();
  const t0 = ctx.currentTime, throat = ctx.createOscillator(), second = ctx.createOscillator(), sway = ctx.createOscillator(), swing = ctx.createGain();
  const low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter(), soft = ctx.createBiquadFilter(), body = ctx.createGain(), out = ctx.createGain();
  throat.type = robot ? 'square' : 'sawtooth'; second.type = robot ? 'square' : 'triangle';
  second.detune.value = robot ? 1200 : 7;
  sway.frequency.value = 5.6; swing.gain.value = robot ? 0 : 26;
  sway.connect(swing); swing.connect(throat.detune); swing.connect(second.detune);
  low.type = high.type = 'bandpass'; low.Q.value = 5; high.Q.value = 7;
  soft.type = 'lowpass'; soft.frequency.value = 900; body.gain.value = 0.3;
  for (const o of [throat, second]) { o.frequency.value = 260; o.connect(low); o.connect(high); o.connect(soft); }
  low.connect(out); high.connect(out); soft.connect(body).connect(out);
  out.gain.value = 0;
  out.connect(master);
  for (const o of [throat, second, sway]) o.start(t0);
  let over = false;
  return {
    // `mouth` from 0 (oo) to 1 (aah).
    note(hz, mouth = 1, vol = 0.34) {
      if (over) return;
      const t = ctx.currentTime;
      for (const o of [throat, second]) o.frequency.setTargetAtTime(hz, t, 0.028);
      low.frequency.setTargetAtTime(Math.max(hz, 330 + mouth * 480), t, 0.04);
      high.frequency.setTargetAtTime(Math.max(hz * 2, 820 + mouth * 520), t, 0.04);
      out.gain.cancelScheduledValues(t);
      out.gain.setTargetAtTime(robot ? vol * 0.5 : vol, t, 0.035);
      out.gain.setTargetAtTime(0, t + 0.6, 0.12);
    },
    stop() {
      if (over) return;
      over = true;
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setTargetAtTime(0, t, 0.06);
      for (const o of [throat, second, sway]) o.stop(t + 0.5);
      throat.onended = () => out.disconnect();
    },
  };
}
