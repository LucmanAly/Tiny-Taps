// Where everything stands. A rocket is planned in its own units (one window
// is CELL wide) with its foot at (0, 0) and its nose pointing up, so the
// drawing, the animals climbing in and the child's finger all agree.

export const CELL = 100;

// Two by two is easier to take in than a long row, so the windows stand in
// even columns: five rows of two make ten, five rows of four make twenty.
export function plan(n) {
  const cols = n <= 3 ? 1 : n <= 8 || n === 10 ? 2 : n <= 15 ? 3 : 4;
  const rows = Math.ceil(n / cols);
  const W = cols * CELL + 46, fin = 44 + W * 0.08, plate = 92 + W * 0.14, nose = 74 + W * 0.5;
  const foot = 40, windows = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols), across = Math.min(cols, n - row * cols);
    windows.push({ x: (i % cols - (across - 1) / 2) * CELL, y: -(foot + (row + 0.5) * CELL) });
  }
  const plateY = -(foot + rows * CELL + plate / 2), noseY = plateY - plate / 2;
  return { n, cols, rows, W, fin, plate, nose, foot, windows, plateY, noseY, H: -noseY + nose, wide: W + fin * 2 };
}

export function measure(w, h, p) {
  const tall = h >= w, small = Math.min(w, h);
  const pad = tall ? { x: w * 0.5, y: h * (p.n > 12 ? 0.6 : 0.655) } : { x: w * 0.27, y: h * 0.9 };
  const top = tall ? Math.max(48, h * 0.055) : 24;
  const scale = Math.min(small * 0.3 / CELL, w * (tall ? 0.74 : 0.42) / p.wide, (pad.y - top) / p.H);
  const crowd = tall
    ? { x0: w * 0.03, x1: w * 0.97, y0: pad.y + h * 0.025, y1: h * 0.985 }
    : { x0: w * 0.5, x1: w * 0.985, y0: h * 0.32, y1: h * 0.97 };
  const button = { x: (crowd.x0 + crowd.x1) / 2, y: tall ? (pad.y + h) / 2 + h * 0.012 : h * 0.6, r: Math.min(w * 0.3, (h - pad.y) * 0.4, h * 0.27) };
  if (!tall) button.r = Math.min(w * 0.17, h * 0.3);
  return {
    w, h, tall, small, pad, scale, crowd, button,
    flying: Math.min(scale, h * (tall ? 0.36 : 0.52) / p.H, w * 0.42 / p.wide),
    // The next numbers wait on the hills behind.
    side: [{ x: w * (tall ? 0.09 : 0.045), y: pad.y - h * (tall ? 0.03 : 0.2) }, { x: tall ? w * 0.91 : w * 0.465, y: pad.y - h * (tall ? 0.03 : 0.2) }],
    sideH: h * (tall ? 0.105 : 0.21),
    surface: h * (tall ? 0.62 : 0.6),
    globe: Math.max(w, h) * (tall ? 1.15 : 2),
  };
}

// Where the ground of the landing planet is at x: it is round.
export const groundAt = (L, x) => L.surface + L.globe - Math.sqrt(L.globe ** 2 - (x - L.w / 2) ** 2);

// Feet for n animals inside a box, as big as they fit: { spots, size }.
export function spots(n, box, most) {
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  let best = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols), size = Math.min(bw / cols, bh / rows, most);
    if (!best || size > best.size + 0.5) best = { cols, rows, size };
  }
  const { cols, rows, size } = best, list = [];
  const dy = Math.min(bh / rows, size * 1.25);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols), across = Math.min(cols, n - row * cols);
    const dx = Math.min(bw / across, size * 1.5);
    const nudge = rows > 1 && across === cols && bw / cols > size * 1.1 ? (row % 2 ? 0.12 : -0.12) * size : 0;
    list.push({ x: (box.x0 + box.x1) / 2 + (i % cols - (across - 1) / 2) * dx + nudge, y: (box.y0 + box.y1) / 2 + (row + 1 - rows / 2) * dy });
  }
  return { spots: list, size };
}

// Up to three planets that never touch each other, the rocket or a button.
export function planetSpots(count, w, h) {
  const tall = h >= w;
  if (tall) {
    if (count === 1) return [{ x: w * 0.5, y: h * 0.31, r: Math.min(w * 0.36, h * 0.2) }];
    const r = Math.min(w * 0.215, h * 0.125);
    if (count === 2) return [{ x: w * 0.27, y: h * 0.23, r: r * 1.08 }, { x: w * 0.72, y: h * 0.42, r: r * 1.08 }];
    return [{ x: w * 0.25, y: h * 0.21, r }, { x: w * 0.75, y: h * 0.27, r }, { x: w * 0.4, y: h * 0.45, r }];
  }
  if (count === 1) return [{ x: w * 0.62, y: h * 0.5, r: h * 0.34 }];
  const r = Math.min(h * 0.25, w * 0.115);
  if (count === 2) return [{ x: w * 0.45, y: h * 0.42, r: r * 1.1 }, { x: w * 0.78, y: h * 0.58, r: r * 1.1 }];
  return [{ x: w * 0.36, y: h * 0.4, r }, { x: w * 0.62, y: h * 0.66, r }, { x: w * 0.86, y: h * 0.42, r }];
}
