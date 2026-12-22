// Where everything in town stands, for any screen.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function measure(w, h, pad) {
  const small = Math.min(w, h), tall = h > w * 1.04, u = clamp(small / 390, 0.8, 2.1);
  const ground = h - pad.bottom - (tall ? 44 : 24) * u;      // where wheels stand
  const kerb = ground - (tall ? 34 : 24) * u;                // where houses stand
  const top = pad.top + (tall ? 64 * u : 8 * u);             // below the round buttons
  const big = Math.min(w * 0.88 / 262, h * (tall ? 0.36 : 0.46) / 170);      // a vehicle on the road
  const park = Math.min(w * (tall ? 0.62 : 0.32) / 262, h * 0.34 / 170);     // the same at work
  // How far the road is from the garage to the trouble.
  const way = Math.max(w * 2.4, small * 4.6);
  return { w, h, u, small, tall, pad, ground, kerb, top, big, park, way, giant: Math.min(w * 1.02, h * 0.8), tile: Math.round(Math.max(w * 1.25, 640 * u)) };
}

// The call at the top (or on the left) and the garage below (or beside) it.
export function garage(L, doors) {
  const { w, h, u, tall, pad, ground, top } = L, bays = [];
  let box, bubble;
  if (tall) {
    const rows = doors === 4 ? 2 : doors, cols = doors === 4 ? 2 : 1, wide = Math.min(w * 0.92, 620 * u);
    const row = Math.min((ground - top) * (doors === 1 ? 0.34 : doors === 3 ? 0.55 : 0.5) / rows, wide / cols * 0.68), roof = 30 * u, gap = 9 * u;
    box = { x: (w - wide) / 2, y: ground - row * rows, w: wide, h: row * rows, roof };
    for (let i = 0; i < doors; i++) bays.push({ x: box.x + gap + (i % cols) * ((wide - gap) / cols), y: box.y + Math.floor(i / cols) * row + gap, w: (wide - gap) / cols - gap, h: row - gap });
    const room = box.y - roof - 16 * u - top, r = Math.min(w * 0.44, room / 2);
    bubble = { x: w / 2, y: top + room / 2, r };
  } else {
    const left = pad.left + 74 * u, r = Math.min((h - pad.top - pad.bottom) * 0.42, w * 0.19), cols = doors === 4 ? 2 : doors, rows = doors === 4 ? 2 : 1;
    bubble = { x: left + r, y: Math.min(h * 0.46, ground - r - 24 * u), r };
    const x = bubble.x + r + 26 * u, wide = Math.min(w - pad.right - x - 14 * u, (doors === 1 ? 300 : 700) * u), gap = 8 * u, row = Math.min((ground - top - 74 * u) / rows, wide / cols * 0.86), roof = 24 * u;
    box = { x: doors === 1 ? x + (w - pad.right - x - wide) / 2 : x, y: ground - row * rows, w: wide, h: row * rows, roof };
    for (let i = 0; i < doors; i++) bays.push({ x: box.x + gap + (i % cols) * ((wide - gap) / cols), y: box.y + Math.floor(i / cols) * row + gap, w: (wide - gap) / cols - gap, h: row - gap });
  }
  for (const b of bays) b.k = Math.min((b.w - 20 * u) / 276, (b.h - 14 * u) / 172);
  return { box, bubble, bays };
}
