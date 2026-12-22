// Where everything in a water park goes, for any screen: the pool along the
// bottom and the box above it that a slide may fill.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function measure(w, h, pad) {
  const small = Math.min(w, h), tall = h > w * 1.04, u = clamp(small / 390, 0.8, 2.1);
  const L = { w, h, u, small, tall, pad, top: pad.top + (tall ? 72 : 10) * u };
  L.pool = h - pad.bottom * 0.6 - (tall ? Math.min(h * 0.19, w * 0.46) : h * 0.2);
  L.giant = Math.min(small * 0.94, h * 0.62);
  // Room at the edges for the slide itself, and on top for whoever sits on it.
  const side = tall ? 48 * u : Math.max(92 * u, w * 0.13);
  L.box = { x0: pad.left + side, x1: w - pad.right - side, y0: L.top + (tall ? 44 : 50) * u, y1: L.pool - (tall ? 40 : 26) * u };
  L.rider = clamp(small * 0.27, 84, 210);
  L.tube = 46 * u;
  return L;
}
