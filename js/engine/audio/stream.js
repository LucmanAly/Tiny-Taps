// Running water that follows a finger: one endless noise behind a filter.
// stream() starts it, flow(k) says how much runs (0 to 1) and stop() ends it. A
// stream that is told nothing dries up by itself, so none can be left on.

import { ctx, master, ensureCtx, ensureNoise } from './core.js';

export function stream() {
  ensureCtx();
  const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), out = ctx.createGain();
  src.buffer = ensureNoise(); src.loop = true;
  band.type = 'bandpass'; band.frequency.value = 700; band.Q.value = 0.8;
  out.gain.value = 0;
  src.connect(band).connect(out).connect(master);
  src.start();
  let over = false;
  return {
    flow(k) {
      if (over) return;
      const t = ctx.currentTime;
      band.frequency.setTargetAtTime(500 + 1500 * k, t, 0.06);
      out.gain.cancelScheduledValues(t);
      out.gain.setTargetAtTime(0.34 * Math.min(1, k), t, 0.05);
      out.gain.setTargetAtTime(0, t + 0.3, 0.12);
    },
    stop() {
      if (over) return;
      over = true;
      out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      src.stop(ctx.currentTime + 0.4); src.onended = () => out.disconnect();
    },
  };
}
