// A pen whose lines are made of rubber. Everything on a face is drawn with it:
// each shape is cut into many short pieces, and `bend` moves every point of it
// before it reaches the canvas, so eyes, noses and hats stretch with the skin.

export const INK = '#3a3357';

const cache = new Map();
// An SVG path (M L H V Q C Z, capitals only) as lists of close points.
function trace(d) {
  if (cache.has(d)) return cache.get(d);
  const out = [], words = d.match(/[MLHVQCZ]|-?\d*\.?\d+/g) || [];
  let i = 0, order = '', x = 0, y = 0, x0 = 0, y0 = 0, line = null;
  const num = () => Number(words[i++]);
  const to = (at, long) => { const n = Math.max(2, Math.min(26, Math.ceil(long / 4))); for (let k = 1; k <= n; k++) line.pts.push(at(k / n)); [x, y] = at(1); };
  const straight = (x1, y1) => { const [a, b] = [x, y]; to(k => [a + (x1 - a) * k, b + (y1 - b) * k], Math.hypot(x1 - a, y1 - b) * 0.7); };
  while (i < words.length) {
    if (/[A-Z]/.test(words[i])) order = words[i++];
    if (order === 'M') { x = x0 = num(); y = y0 = num(); line = { pts: [[x, y]], closed: false }; out.push(line); order = 'L'; }
    else if (order === 'L') straight(num(), num());
    else if (order === 'H') straight(num(), y);
    else if (order === 'V') straight(x, num());
    else if (order === 'Q') { const [a, b, p, q, r, s] = [x, y, num(), num(), num(), num()]; to(k => { const m = 1 - k; return [m * m * a + 2 * m * k * p + k * k * r, m * m * b + 2 * m * k * q + k * k * s]; }, Math.hypot(p - a, q - b) + Math.hypot(r - p, s - q)); }
    else if (order === 'C') { const [a, b, p, q, r, s, u, v] = [x, y, num(), num(), num(), num(), num(), num()]; to(k => { const m = 1 - k; return [m * m * m * a + 3 * m * m * k * p + 3 * m * k * k * r + k * k * k * u, m * m * m * b + 3 * m * m * k * q + 3 * m * k * k * s + k * k * k * v]; }, Math.hypot(p - a, q - b) + Math.hypot(r - p, s - q) + Math.hypot(u - r, v - s)); }
    else if (order === 'Z') { straight(x0, y0); line.closed = true; if (i < words.length && !/[A-Z]/.test(words[i])) break; }
    else break;
  }
  cache.set(d, out);
  return out;
}

// Small dots need few corners to look round, big eyes need many.
const ring = n => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832), Math.sin(i / n * 6.2832)]);
const RINGS = [ring(22), ring(40), ring(84)];

// `bend(p)` moves the point p in place; leave it out for a face that is not pulled.
export function createPen(g, bend = null) {
  let m = [1, 0, 0, 1, 0, 0];
  const stack = [], p = [0, 0];
  const go = (x, y, first) => {
    p[0] = m[0] * x + m[2] * y + m[4]; p[1] = m[1] * x + m[3] * y + m[5];
    if (bend) bend(p);
    if (first) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]);
  };
  function finish(fill, line, width, alpha) {
    const before = g.globalAlpha;
    if (alpha !== 1) g.globalAlpha = before * alpha;
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line && width) { g.strokeStyle = line; g.lineWidth = width; g.stroke(); }
    g.globalAlpha = before;
  }
  const pen = {
    g,
    push(x, y, rot = 0, sx = 1, sy = sx) {
      stack.push(m);
      const c = Math.cos(rot), s = Math.sin(rot), [a, b, d, e, tx, ty] = m;
      m = [(a * c + d * s) * sx, (b * c + e * s) * sx, (d * c - a * s) * sy, (e * c - b * s) * sy, a * x + d * y + tx, b * x + e * y + ty];
    },
    pop() { m = stack.pop(); },
    // Only the outline, to fill or clip by hand.
    lay(d) { g.beginPath(); for (const { pts, closed } of trace(d)) { pts.forEach((q, i) => go(q[0], q[1], !i)); if (closed) g.closePath(); } },
    path(d, fill, line = INK, width = 3, alpha = 1) { pen.lay(d); finish(fill, line, width, alpha); },
    stroke(d, color = INK, width = 3, alpha = 1) { pen.lay(d); finish(null, color, width, alpha); },
    ell(x, y, rx, ry, fill, line = INK, width = 3, alpha = 1, rot = 0) {
      const c = Math.cos(rot), s = Math.sin(rot);
      g.beginPath();
      RINGS[rx + ry < 14 ? 0 : rx + ry < 90 ? 1 : 2].forEach(([a, b], i) => go(x + a * rx * c - b * ry * s, y + a * rx * s + b * ry * c, !i));
      g.closePath();
      finish(fill, line, width, alpha);
    },
    // Any list of points, for shapes that change all the time.
    poly(pts, fill, line = INK, width = 3, alpha = 1, closed = true) { g.beginPath(); pts.forEach((q, i) => go(q[0], q[1], !i)); if (closed) g.closePath(); finish(fill, line, width, alpha); },
  };
  g.lineJoin = g.lineCap = 'round';
  return pen;
}
