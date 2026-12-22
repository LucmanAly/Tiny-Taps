// Cutouts for a game's own canvas, painted once at the size they are needed: a
// big one for the star of the show and a small one for crowds, plus where in
// its square the picture really is. A card is anything with an `id` and `art`,
// the address of its picture; `world.L.giant` is how big the biggest gets.

export function createPictures(world) {
  const kept = new Map();

  function paint(img, px) {
    const c = document.createElement('canvas');
    c.width = c.height = Math.max(16, Math.min(768, Math.round(px)));
    const p = c.getContext('2d');
    p.imageSmoothingQuality = 'high';
    p.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  // How far the picture reaches in its square, each side from 0 to 1.
  function reach(img) {
    const n = 48, c = document.createElement('canvas');
    c.width = c.height = n;
    const p = c.getContext('2d', { willReadFrequently: true });
    p.drawImage(img, 0, 0, n, n);
    const { data } = p.getImageData(0, 0, n, n);
    let l = n, t = n, r = 0, b = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (data[(y * n + x) * 4 + 3] > 60) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    return r > l ? { l: l / n, t: t / n, r: r / n, b: b / n } : { l: 0, t: 0, r: 1, b: 1 };
  }

  return {
    // Resolves to the picture of a word, or null if it cannot be shown.
    async get(card, onlySmall = false) {
      const old = kept.get(card.id);
      if (old && (onlySmall || old.big)) return old;
      const img = new Image();
      img.src = card.art;
      try { await img.decode(); } catch (e) { return null; }
      const { small, dpr, L } = world, out = old || { card, box: reach(img), little: paint(img, small * 0.36 * dpr) };
      if (!onlySmall) out.big = paint(img, L.giant * 1.1 * dpr);
      kept.set(card.id, out);
      return out;
    },
    // Forgets everybody who is not needed for the next ride.
    keep(cards) { for (const [id, o] of kept) if (!cards.some(c => c.id === id)) kept.delete(id); else if (!o.used) o.used = true; },
    clear() { kept.clear(); },
  };
}

// Draws a picture whose visible middle is at (x, y), or, with `foot`, that
// stands on y. `s` is the size of its whole square.
export function put(g, art, box, x, y, s, { rot = 0, sx = 1, sy = 1, flip = false, foot = false, alpha = 1 } = {}) {
  if (!art || s < 1 || alpha <= 0) return;
  const cx = (box.l + box.r) / 2, cy = foot ? box.b : (box.t + box.b) / 2;
  g.save();
  if (alpha < 1) g.globalAlpha *= alpha;
  g.translate(x, y);
  g.rotate(rot);
  g.scale(flip ? -sx : sx, sy);
  g.drawImage(art, -cx * s, -cy * s, s, s);
  g.restore();
}
