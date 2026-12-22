// The lines of a letter, a shape or an animal as evenly spaced points, stretched
// to fill the screen. `len`, x and y are in the units they were drawn in, which
// is what a finger is measured in; X and Y are where that is on the screen.

const STEP = 3, AROUND = 1.09;

function dense(d, ax, ay) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('d', d);
  const total = el.getTotalLength(), n = Math.max(24, Math.ceil(total / 1.5)), out = [];
  let len = 0;
  for (let i = 0; i <= n; i++) {
    const p = el.getPointAtLength(total * i / n), q = { x: p.x * ax, y: p.y * ay };
    if (i) len += Math.hypot(q.x - out[i - 1].x, q.y - out[i - 1].y);
    out.push({ ...q, len });
  }
  return out;
}

// The strokes of `item` inside `box` { x0, y0, x1, y1 }.
export function layPath(item, box) {
  const wide = box.x1 - box.x0, high = box.y1 - box.y0;
  const bounds = list => list.flat().reduce((b, p) => [Math.min(b[0], p.x), Math.min(b[1], p.y), Math.max(b[2], p.x), Math.max(b[3], p.y)], [1e9, 1e9, -1e9, -1e9]);
  // The slide goes around an animal, not over its ears.
  const round = line => { if (item.kind !== 'animal') return line; let len = 0; return line.map((p, i, all) => { const q = { x: 150 + (p.x - 150) * AROUND, y: 120 + (p.y - 120) * AROUND }; if (i) len += Math.hypot(p.x - all[i - 1].x, p.y - all[i - 1].y) * AROUND; return { ...q, len }; }); };
  let lines = item.paths.map(d => round(dense(d, 1, 1))), b = bounds(lines), ax = 1, ay = 1;
  if (item.kind === 'glyph') {
    // A letter may be tall and slim or low and wide, a circle stays round.
    const k = Math.max(0.8, Math.min(1.42, high / wide * (b[2] - b[0]) / (b[3] - b[1])));
    if (k > 1) ay = k; else ax = 1 / k;
    lines = item.paths.map(d => dense(d, ax, ay)); b = bounds(lines);
  }
  const S = Math.min(wide / (b[2] - b[0]), high / (b[3] - b[1]), high / 150);
  const ox = (box.x0 + box.x1) / 2 - (b[0] + b[2]) / 2 * S, oy = (box.y0 + box.y1) / 2 - (b[1] + b[3]) / 2 * S;
  const strokes = lines.map(line => {
    const total = line[line.length - 1].len, n = Math.max(12, Math.round(total / STEP)), pts = [];
    let k = 0;
    for (let i = 0; i <= n; i++) {
      const len = total * i / n;
      while (k < line.length - 2 && line[k + 1].len < len) k++;
      const p = line[k], q = line[k + 1], f = Math.max(0, Math.min(1, (len - p.len) / (q.len - p.len || 1))), x = p.x + (q.x - p.x) * f, y = p.y + (q.y - p.y) * f;
      pts.push({ x, y, len, X: ox + x * S, Y: oy + y * S });
    }
    return { pts, total, step: total / n };
  });
  const span = [ox + b[0] * S, oy + b[1] * S, ox + b[2] * S, oy + b[3] * S];
  // Where the picture of an animal goes, inside its own outline.
  const picture = item.kind === 'animal' ? { x: ox + 150 * S, y: oy + 120 * S, s: 240 * S } : null;
  return { strokes, S, span, picture, local: (X, Y) => ({ x: (X - ox) / S, y: (Y - oy) / S }) };
}

// The place `len` along a stroke, and which way it goes there.
export function along(stroke, len) {
  const { pts, step } = stroke, k = Math.max(0, Math.min(pts.length - 1, len / step)), i = Math.min(pts.length - 2, Math.floor(k)), f = k - i, p = pts[i], q = pts[i + 1];
  return { x: p.X + (q.X - p.X) * f, y: p.Y + (q.Y - p.Y) * f, a: Math.atan2(q.Y - p.Y, q.X - p.X) };
}
// The place of a stroke that is closest to (x, y): [how far along, how far away].
export function nearest(stroke, x, y) {
  let best = 1e9, len = 0;
  for (const p of stroke.pts) { const d = (p.X - x) ** 2 + (p.Y - y) ** 2; if (d < best) { best = d; len = p.len; } }
  return [len, Math.sqrt(best)];
}
