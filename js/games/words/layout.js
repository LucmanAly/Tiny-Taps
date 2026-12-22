// Where everything at the fair stands, for any screen.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// The dragon in its own units: from its feet to its nose, one car, and from
// the last car to the end of its tail.
export const CAR = 104, FRONT = 134, BACK = 136;
export const trainLength = cars => FRONT + CAR * cars + BACK;

export function measure(w, h, pad, cars) {
  const small = Math.min(w, h), tall = h > w * 1.04, u = clamp(small / 390, 0.8, 2.1);
  const k = Math.min((w - pad.left - pad.right - 10 * u) / trainLength(cars), (tall ? h * 0.2 : h * 0.34) / 215, 1.05 * u);
  const rail = h - pad.bottom - 20 * u;
  const train = { k, y: rail, head: w / 2 + trainLength(cars) * k / 2 - FRONT * k };
  const top = pad.top + (tall ? 62 * u : 8), bottom = rail - 142 * k;
  const giant = Math.min(w * 0.98, h * (tall ? 0.6 : 0.78));
  const wheel = tall ? { x: w * 0.7, y: rail - Math.min(h * 0.42, w * 0.86), r: w * 0.4 } : { x: w * 0.74, y: rail - h * 0.52, r: h * 0.4 };
  return { w, h, u, small, tall, pad, rail, train, top, bottom, giant, wheel, ground: rail - 26 * u };
}

// Places for `n` words between the sky and the dragon: [x, y, size]. A word
// hangs below its balloons, so (x, y) is the middle of the picture itself.
export function spots(L, n) {
  const { w, top, bottom, tall, pad } = L, tallness = bottom - top;
  const plans = tall
    ? [[[0.5, 0.5]], [[0.3, 0.26], [0.7, 0.75]], [[0.28, 0.2], [0.72, 0.5], [0.28, 0.8]], [[0.27, 0.24], [0.73, 0.29], [0.27, 0.74], [0.73, 0.79]]][n - 1]
    : Array.from({ length: n }, (_, i) => [(i + 0.5) / n, i % 2 ? 0.52 : 0.46]);
  // Upright, words stand left and right in turn, so a row may reach into the next.
  const rows = tall ? [1, 1.55, 2.1, 2.05][n - 1] : 1, across = tall ? [0.78, 0.54, 0.47, 0.45][n - 1] * w : (w - pad.left - pad.right - 120) / n * 0.84;
  const s = Math.min(across, tallness / rows / (tall ? 1.36 : 1.4), L.giant * 0.86);
  const left = tall ? 0 : pad.left + 60, wide = w - left - (tall ? 0 : pad.right + 60);
  return plans.map(([fx, fy]) => ({
    x: left + fx * wide, s,
    // The balloons need headroom above the picture.
    y: tall ? top + s * 0.84 + (tallness - s * 1.36) * (rows > 1 ? (fy - plans[0][1]) / (plans[plans.length - 1][1] - plans[0][1]) : 0.45) : top + s * 0.84 + (tallness - s * 1.36) * (fy > 0.5 ? 0.9 : 0.35),
  }));
}
