// Where everything goes, for any screen: the crayons along the bottom, two rows of
// them on a tall screen and one on a wide one, and all the rest for the picture.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function measure(w, h, pad) {
  const small = Math.min(w, h), tall = h > w * 1.04, u = clamp(small / 390, 0.8, 2.1);
  const cols = tall ? 7 : 13, rows = tall ? 2 : 1, room = w - pad.left - pad.right - 12;
  const row = tall ? clamp(room / cols * 1.2, 54, h * 0.11) : clamp(Math.min(room / cols * 1.1, h * 0.19), 52, 116);
  const L = { w, h, u, small, tall, pad, cols, rows, row, cell: Math.min(room / cols, row * 1.12) };
  L.box = rows * row + pad.bottom * 0.7 + 8 * u;
  L.floor = h - L.box;
  const top = pad.top + (tall ? Math.max(52, small * 0.09) + 14 : 8);
  L.page = { x0: pad.left + 8 * u, x1: w - pad.right - 8 * u, y0: top, y1: L.floor - 10 * u };
  L.giant = Math.min(small * 0.94, L.floor * 0.72);
  // Finished pictures hang on a line at the top.
  L.line = { y: top + (tall ? 6 : 10) * u, sag: (tall ? 16 : 12) * u, s: Math.min(small * 0.24, 170), xs: tall ? [0.18, 0.5, 0.82] : [0.2, 0.43, 0.66] };
  return L;
}
export const lineAt = (L, x) => L.line.y + L.line.sag * 4 * (x / L.w) * (1 - x / L.w);
