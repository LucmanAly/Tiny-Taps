// Where the blanket lies and where on it everybody hides, for any screen.

export function measure(w, h, safe, n) {
  const tall = h > w * 1.05, small = Math.min(w, h), u = small / 390;
  const top = Math.max(safe.top + 66, h * (tall ? 0.265 : 0.3)), bottom = h - Math.max(safe.bottom, 8) - h * 0.012;
  const x0 = safe.left, x1 = w - safe.right, mid = (x0 + x1) / 2, room = x1 - x0;
  const wide = y => room * (tall ? 0.9 + 0.12 * (y - top) / (bottom - top) : 0.82 + 0.16 * (y - top) / (bottom - top));

  // As many rows as give everybody the most room.
  let best = null;
  for (let rows = 1; rows <= 6; rows++) {
    const cols = Math.ceil(n / rows), s = Math.min(wide(top) * 0.98 / cols * 0.93, (bottom - top) / rows * 0.92, small * 0.5);
    if (!best || s > best.s + 0.5) best = { rows, s };
  }
  const { rows } = best, cell = (bottom - top) / rows, spots = [];
  // An uneven number is spread out: 2, 3 or 3, 2, 2, 3.
  const base = Math.floor(n / rows), extra = n - base * rows;
  const sizes = Array.from({ length: rows }, () => base);
  for (let i = 0; i < extra; i++) sizes[i % 2 ? rows - 1 - (i >> 1) : i >> 1]++;
  sizes.forEach((count, r) => {
    const foot = top + cell * (r + 0.9) - (rows === 1 ? cell * 0.14 : 0), span = wide(foot) * 0.97;
    for (let c = 0; c < count; c++) {
      const s = best.s * (rows > 1 ? 0.94 + 0.08 * r / (rows - 1) : 1);
      spots.push({ x: mid + span * ((c + 0.5) / count - 0.5), y: foot, s, row: r });
    }
  });
  return { w, h, u, tall, small, top, bottom, mid, wide, spots, s: best.s, safe };
}
