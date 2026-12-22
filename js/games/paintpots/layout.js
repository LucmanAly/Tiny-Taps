// Where everything in the studio stands, for any screen.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function measure(w, h, pad) {
  const small = Math.min(w, h), tall = h > w * 1.04, u = clamp(small / 390, 0.8, 2.1);
  const top = pad.top + (tall ? 92 * u : 10 * u);     // below the frames and the round buttons
  const floor = h - pad.bottom - (tall ? 150 : 70) * u;
  // The round buttons: Home on the left, two of them on the right.
  const left = pad.left + 40 + small * 0.066, right = w - pad.right - small * 0.015 - Math.max(small * 0.105, 61) - Math.max(small * 0.09, 52);
  return { w, h, u, small, tall, pad, top, floor, left, right };
}

// While two paints are being mixed: `n` pots of paint, the big pot, whoever
// waits to be painted, and the thought bubble.
export function mixing(L, n) {
  const { w, h, u, tall, pad, top } = L;
  if (tall) {
    const r = Math.min(50 * u, (w - 16 * u) / n / 2.24), y = h - pad.bottom - r - 6 * u, gap = Math.min((w - 12 * u) / n, r * 2.75);
    const rx = Math.min(w * 0.34, h * 0.165), base = y - r - 12 * u, high = rx * 1.08, mouth = base - high, foot = mouth - rx * 0.2;
    return {
      r, homes: Array.from({ length: n }, (_, i) => ({ x: w / 2 + (i - (n - 1) / 2) * gap, y })),
      pot: { x: w / 2, y: mouth, rx, high },
      model: { x: w * 0.56, foot, s: Math.min(w * 0.96, (foot - top) / 0.86) },
      bubble: { x: 68 * u + pad.left, y: top + 54 * u, r: 58 * u },
      frames: frames((L.left + L.right) / 2, pad.top + 40 * u, Math.min(64 * u, (L.right - L.left - 24 * u) / 3), u),
    };
  }
  const r = Math.min(46 * u, h * 0.125), y = h - pad.bottom - r - 8 * u, x = pad.left + r + 16 * u, across = r * 2.4;
  const spots = n === 3 ? [[0, 1], [1, 1], [0.5, 0]] : [[0, 1], [1, 1], [0, 0], [1, 0]];
  const rx = Math.min(h * 0.31, w * 0.15), high = rx * 1.05, mouth = h - pad.bottom - 12 * u - high;
  const px = Math.max(w * 0.42, x + across + r + rx + 22 * u), foot = h - pad.bottom - 20 * u;
  return {
    r, homes: spots.map(([c, q]) => ({ x: x + c * across, y: y - (1 - q) * r * 2.3 })),
    pot: { x: px, y: mouth, rx, high },
    model: { x: Math.min(w * 0.79, w - pad.right - h * 0.3), foot, s: Math.min((foot - pad.top - 8 * u) / 0.86, w * 0.42) },
    bubble: { x: px + rx * 0.35, y: pad.top + 62 * u, r: 52 * u },
    frames: frames(L.left + 108 * u, pad.top + 36 * u, 58 * u, u),
  };
}
const frames = (x, y, s, u) => [0, 1, 2].map(i => ({ x: x + (i - 1) * (s + 8 * u), y, s }));

// While the model is painted it is as big as the screen allows.
export function painting(L) {
  const { w, h, u, tall, pad, top } = L;
  if (tall) {
    const mouth = h - pad.bottom - 74 * u, room = mouth - 4 * u - top, s = Math.min(w * 1.04, room / 0.84);
    return { pot: { x: w / 2, y: mouth, rx: 82 * u, high: 96 * u }, model: { x: w / 2, foot: top + (room + s * 0.86) / 2, s } };
  }
  const s = Math.min((h - pad.top - pad.bottom - 22 * u) / 0.86, w * 0.62);
  return { pot: { x: pad.left + 104 * u, y: h - pad.bottom - 92 * u, rx: 76 * u, high: 100 * u }, model: { x: w * 0.56, foot: h - pad.bottom - 14 * u, s } };
}
