// Where everything in the theatre stands, for any screen. On a tall screen the
// front row sits below the stage; on a wide one it sits to the right.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function measure(w, h, pad) {
  const small = Math.min(w, h), tall = h > w * 1.04, u = clamp(small / 390, 0.8, 2.1);
  // The round buttons: Home on the left, two of them on the right.
  const left = pad.left + 40 + small * 0.066, right = w - pad.right - small * 0.015 - Math.max(small * 0.105, 61) - Math.max(small * 0.09, 52);
  const L = { w, h, u, small, tall, pad, left, right, head: { x: 0, y: 0, s: 1 }, giant: 0 };
  if (tall) {
    const r = Math.min(w / 3 * 0.4, h * 0.062, 58 * u), seen = Math.min(116 * u, h * 0.138), top = pad.top + Math.min(84 * u, h * 0.1);
    const row = h - pad.bottom * 0.6 - seen, floor = row - r * 2 - 8 * u;
    const s = Math.min(w / 232, (floor - top) / 288);
    Object.assign(L, { top, floor, row, r, from: pad.left, to: w - pad.right, head: { x: w / 2, y: floor - 128 * s, s } });
    L.frames = frames((left + right) / 2, pad.top + 40 * u, Math.min(64 * u, (right - left - 24 * u) / 3), u);
    const pw = Math.min(w * 0.32, h * 0.14, 156 * u);
    L.poster = { x: pad.left + pw * 0.5 + 8 * u, y: top + pw * 0.66 + 2 * u, w: pw, h: pw * 1.26 };
    L.beside = { x: w * 0.595, y: floor - 128 * s * 0.9, s: s * 0.9 };
  } else {
    const from = w * 0.55, to = w - pad.right - 6 * u, seen = Math.min(84 * u, h * 0.21), row = h - pad.bottom * 0.6 - seen, top = pad.top + 6 * u, floor = h - pad.bottom - 4 * u;
    const r = Math.min((to - from) / 3 * 0.4, h * 0.125, 58 * u), s = Math.min((floor - top) / 292, w * 0.56 / 228);
    Object.assign(L, { top, floor, row, r, from, to, head: { x: Math.max(w * 0.3, pad.left + 112 * s), y: floor - 128 * s, s } });
    const f = Math.min(58 * u, (right - w * 0.52) / 3 - 8 * u);
    L.frames = frames(right - f * 1.5 - 14 * u, pad.top + f / 2 + 8 * u, f, u);
    const low = row - r * 2 - 6 * u, high = L.frames[0].y + f / 2 + 6 * u, ph = Math.min(low - high, 170 * u);
    L.poster = { x: (from + to) / 2, y: (low + high) / 2, w: ph / 1.26, h: ph };
    L.beside = L.head;
  }
  L.giant = Math.min(w * 0.62, h * 0.5);
  return L;
}
const frames = (x, y, s, u) => [0, 1, 2].map(i => ({ x: x + (i - 1) * (s + 8 * u), y, s }));

// The seats of the front row, for `n` animals.
export function seats(L, n) {
  const wide = (L.to - L.from) / n, r = Math.min(L.r, wide * 0.46), s = Math.min(wide / 0.58, (L.h - L.row) / 0.46);
  return Array.from({ length: n }, (_, i) => ({ x: L.from + wide * (i + 0.5), y: L.row, s, r, by: L.row - r - 3 * L.u, wide }));
}
