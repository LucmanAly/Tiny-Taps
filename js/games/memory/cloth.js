// The picnic blanket is a trampoline: poke it anywhere and the dent runs out
// to its edges and back. `z` is how far each strip of it is pushed down.

const N = 34;

export function createCloth(world) {
  const z = new Float32Array(N), v = new Float32Array(N);
  let awake = 0;
  const slot = x => Math.max(0, Math.min(N - 1.001, (x / world.w + 0.06) / 1.12 * (N - 1)));
  return {
    // Pushes the cloth down at x; `power` is about how deep it goes, in pixels.
    poke(x, power, wide = 0.13) {
      const at = slot(x);
      for (let i = 0; i < N; i++) v[i] += power * 11 * Math.exp(-(((i - at) / (N * wide)) ** 2));
      awake = 2.5;
    },
    at(x) { const s = slot(x), i = Math.floor(s), k = s - i; return z[i] * (1 - k) + z[i + 1] * k; },
    update(dt) {
      if (awake <= 0) return;
      awake -= dt;
      for (let left = dt; left > 0; left -= 0.004) {
        const h = Math.min(0.004, left);
        for (let i = 0; i < N; i++) {
          const a = z[Math.max(0, i - 1)], b = z[Math.min(N - 1, i + 1)];
          v[i] += ((a + b - 2 * z[i]) * 620 - z[i] * 150 - v[i] * 5.2) * h;
        }
        for (let i = 0; i < N; i++) z[i] += v[i] * h;
      }
      if (awake <= 0) { z.fill(0); v.fill(0); }
    },
    draw(g, art) {
      const [vx, vy, vw, vh] = art.vb;
      if (awake <= 0) { g.drawImage(art.canvas, vx, vy, vw, vh); return; }
      const cw = art.canvas.width / (N - 1), sw = vw / (N - 1);
      for (let i = 0; i < N - 1; i++) {
        const dy = (z[i] + z[i + 1]) / 2;
        g.drawImage(art.canvas, i * cw, 0, cw, art.canvas.height, vx + i * sw - 0.3, vy + dy, sw + 0.6, vh);
      }
    },
  };
}
