// Where everything goes while a toy is being built: the toy as large as the
// screen allows and the toy box with the loose pieces under it (upright
// screens) or beside it (lying ones).

const MAX_SCALE = 3;

// The room a toy takes, in blueprint units.
export function buildBox(build) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of build.parts) {
    x0 = Math.min(x0, p.x - p.w / 2); y0 = Math.min(y0, p.y - p.h / 2);
    x1 = Math.max(x1, p.x + p.w / 2); y1 = Math.max(y1, p.y + p.h / 2);
  }
  if (build.extent) {
    const [a, b, c, d] = build.extent;
    x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d);
  }
  if (build.ground != null) y1 = Math.max(y1, build.ground);
  return { x0: x0 - 8, y0: y0 - 8, x1: x1 + 8, y1: y1 + 8 };
}

// Shelf-packs pieces into `box`, spacing rows and pieces evenly. Returns a
// Map of piece to its place, or null when they do not fit (unless forced).
function pack(items, box, force = false) {
  const rows = [];
  let row = null;
  for (const it of items) {
    if (!force && (it.w > box.w || it.h > box.h)) return null;
    if (!row || (row.items.length && row.w + it.w > box.w)) { row = { items: [], w: 0, h: 0 }; rows.push(row); }
    row.items.push(it);
    row.w += it.w;
    row.h = Math.max(row.h, it.h);
  }
  const total = rows.reduce((sum, r) => sum + r.h, 0);
  if (!force && total > box.h) return null;
  const out = new Map(), vgap = Math.max(0, (box.h - total) / (rows.length + 1));
  let y = box.y + vgap;
  for (const r of rows) {
    const hgap = Math.max(0, (box.w - r.w) / (r.items.length + 1));
    let x = box.x + hgap;
    for (const it of r.items) { out.set(it.key, { x: x + it.w / 2, y: y + r.h / 2 }); x += it.w + hgap; }
    y += r.h + vgap;
  }
  return out;
}

// `safe` is the room a notch or home bar takes; `tray` lists the loose pieces.
// The toy is drawn at scale s. Loose pieces rest at one smaller scale t, so
// that their sizes stay true, and grow to s when a finger lifts them.
export function measure(w, h, safe, build, tray) {
  const { parts } = build, bb = buildBox(build), tall = h > w * 1.08, small = Math.min(w, h);
  const pad = Math.max(8, small * 0.024), gap = Math.max(10, small * 0.03), rim = Math.max(13, small * 0.036);
  const bar = Math.max(60, small * 0.115);       // Home, mute and the picture button
  const top = safe.top + (tall ? bar : pad * 1.4), floor = h - safe.bottom - pad;
  const items = t => tray.map(i => {
    const p = parts[i];
    return { key: i, w: Math.max(p.w * t, 40) + gap, h: Math.max(p.h * t, 40) + gap * 1.2 };
  });
  let best = null;
  for (const split of tall ? [0.56, 0.61, 0.66] : [0.56, 0.61, 0.66]) {
    const area = tall
      ? { x: pad, y: top, w: w - pad * 2, h: h * split - top - pad }
      : { x: safe.left + pad, y: top, w: w * split - safe.left - pad * 2, h: h * 0.88 - top };
    const box = tall
      ? { x: pad, y: h * split, w: w - pad * 2, h: floor - h * split }
      : { x: w * split, y: safe.top + bar + pad * 0.5, w: w * (1 - split) - safe.right - pad, h: floor - safe.top - bar - pad * 0.5 };
    const s = Math.min(area.w / (bb.x1 - bb.x0), area.h / (bb.y1 - bb.y0), MAX_SCALE);
    const inner = { x: box.x + rim, y: box.y + rim, w: box.w - rim * 2, h: box.h - rim * 2 - gap * 0.7 };
    let t = s, homes = pack(items(t), inner);
    while (!homes && t > 0.12) { t *= 0.94; homes = pack(items(t), inner); }
    if (!homes) homes = pack(items(t), inner, true);
    const score = Math.min(s, t / 0.72);
    if (!best || score > best.score + 0.02) best = { score, s, t, area, box, homes };
  }
  const { box } = best;
  let { s, area } = best, bx, by;
  // A toy with wheels or feet stands low in its half, one that swims floats
  // in the middle.
  const stand = () => {
    bx = area.x + (area.w - (bb.x1 - bb.x0) * s) / 2 - bb.x0 * s;
    by = area.y + (area.h - (bb.y1 - bb.y0) * s) * (build.ground == null ? 0.5 : tall ? 0.72 : 1) - bb.y0 * s;
  };
  stand();
  // Lying screens: no hole may end up under the Home button.
  if (!tall && parts.some(p => bx + (p.x - p.w * 0.54) * s < safe.left + bar && by + (p.y - p.h * 0.54) * s < safe.top + bar)) {
    area = { ...area, x: safe.left + bar, w: area.x + area.w - safe.left - bar };
    s = Math.min(s, area.w / (bb.x1 - bb.x0));
    stand();
  }
  return {
    w, h, tall, s, t: Math.min(s, best.t), bx, by, bb, box, rim, homes: best.homes,
    ground: build.ground == null ? (tall ? box.y - pad : h * 0.93) : by + build.ground * s,
    at: p => ({ x: bx + p.x * s, y: by + p.y * s }),
  };
}
