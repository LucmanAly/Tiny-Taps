// The slide that a finger draws: a fat tube along every stroke, empty until the
// water comes. It can swell, wobble like jelly and turn to ice, and it can be
// drawn from any point to any other, so it can also be eaten.

import { TUBES } from './cast.js';
import { along } from './path.js';

export const INK = '#3a3357';

export function createSlide(world, laid, { shown = 1, art = null } = {}) {
  const { u, pool } = world.L, wide = Math.min(world.L.tube, laid.S * 31) * (art ? 0.76 : 1);
  const strokes = laid.strokes.map((s, i) => ({ ...s, wet: 0, color: TUBES[i % TUBES.length] }));
  let sum = 0;
  for (const s of strokes) { s.from = sum; sum += s.total; }
  const posts = [];
  if (laid.span[2] - laid.span[0] > 20) for (const k of [0.04, 0.35, 0.65, 0.96]) {
    const x = laid.span[0] + (laid.span[2] - laid.span[0]) * k; let low = -1;
    for (const s of strokes) for (const p of s.pts) if (Math.abs(p.X - x) < wide * 0.5) low = Math.max(low, p.Y);
    if (low > 0) posts.push([x, low]);
  }

  const self = {
    strokes, wide, total: sum, posts, bulges: [], jelly: 0, glow: 0, shown, flow: 1,
    kick(k = 1) { self.jelly = Math.max(self.jelly, k); },
    // Where the point `len` of stroke `i` is right now, wobble and all.
    at(i, len) {
      const p = along(strokes[i], len);
      if (self.jelly > 0.01) { const d = Math.sin(len * 0.052 - world.time * 17) * self.jelly * 8 * u; p.x -= Math.sin(p.a) * d; p.y += Math.cos(p.a) * d; }
      return p;
    },
    // A path along stroke `i` between two points of it.
    line(i, from, to) {
      const path = new Path2D(), s = strokes[i], step = s.step * (self.jelly > 0.01 ? 2 : 2.5);
      for (let len = from; len < to; len += step) { const p = self.at(i, len); path.lineTo(p.x, p.y); }
      const p = self.at(i, to); path.lineTo(p.x, p.y);
      return path;
    },
    whole(i) { const s = strokes[i]; if (self.jelly > 0.01) { s.path = null; return self.line(i, 0, s.total); } return (s.path ||= self.line(i, 0, s.total)); },
    update(dt) { self.jelly *= Math.exp(-3.2 * dt); if (self.jelly < 0.01) self.jelly = 0; self.glow = Math.max(0, self.glow - dt * 1.1); },

    // All the tubes at once, layer by layer, so that they melt into each other.
    // `parts` are { path, color, dry, bulges }.
    tubes(g, parts, { liquid = true, k = 1 } = {}) {
      const { park } = world.water, W = wide * k;
      g.lineCap = g.lineJoin = 'round';
      const layer = (width, color) => { for (const p of parts) { g.strokeStyle = g.fillStyle = color(p); g.lineWidth = width; g.stroke(p.path); for (const b of p.bulges || []) { g.beginPath(); g.arc(b.x, b.y, width / 2 + b.r, 0, 6.3); g.fill(); } } };
      layer(W + 9 * u, () => INK);
      layer(W, p => p.color[0]);
      layer(W * 0.7, p => (p.dry || !liquid ? p.color[1] : park.mid));
      if (!liquid) return;
      const wet = parts.filter(p => !p.dry);
      if (!wet.length) return;
      g.strokeStyle = park.light; g.lineWidth = W * 0.34; for (const p of wet) g.stroke(p.path);
      g.strokeStyle = park.foam; g.globalAlpha = 0.85; g.lineWidth = W * 0.13; g.setLineDash([W * 0.34, W * 0.62]); g.lineDashOffset = -world.time * 330 * u * self.flow; for (const p of wet) g.stroke(p.path);
      g.setLineDash([]); g.globalAlpha = 1;
    },
    // Light along the upper edge, as on something blown up.
    gloss(g, parts, k = 1) {
      g.save(); g.translate(-wide * 0.29 * k, -wide * 0.29 * k); g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineCap = 'round'; g.lineWidth = wide * 0.09 * k;
      g.setLineDash([wide * 1.5, wide * 0.55, wide * 0.3, wide * 0.8]); for (const p of parts) g.stroke(p.path); g.restore();
    },

    drawPosts(g, alpha = 1) {
      if (alpha <= 0) return;
      g.save(); g.globalAlpha = alpha; g.lineCap = 'round';
      for (const [c, w] of [[INK, 15], ['#d9a46b', 9]]) {
        g.strokeStyle = c; g.lineWidth = w * u; g.beginPath();
        posts.forEach(([x, y], i) => { g.moveTo(x, y); g.lineTo(x, pool + 40 * u); const next = posts[i + 1]; if (next && pool - Math.max(y, next[1]) > 60 * u) { const m = Math.max(y, next[1]); g.moveTo(x, m + 20 * u); g.lineTo(next[0], Math.min(pool, m + 110 * u)); } });
        g.stroke();
      }
      g.restore();
    },
    // The animal inside its own outline: a shadow of it at first, and its colors
    // come in behind the finger.
    drawPicture(g, alive = 0) {
      if (!art || !laid.picture) return;
      const { x, y, s } = laid.picture, S = strokes[0], full = S.wet >= S.total, z = s * (1 + alive * 0.06);
      g.save(); g.globalAlpha = full ? 1 : 0.24; g.drawImage(art.big, x - z / 2, y - z / 2, z, z); g.restore();
      if (full || !S.wet) return;
      g.save(); g.beginPath(); g.moveTo(x, y); for (let len = 0; len <= S.wet; len += S.step * 3) { const p = along(S, len); g.lineTo(x + (p.x - x) * 1.12, y + (p.y - y) * 1.12); } const p = along(S, S.wet); g.lineTo(x + (p.x - x) * 1.12, y + (p.y - y) * 1.12); g.closePath(); g.clip();
      g.drawImage(art.big, x - s / 2, y - s / 2, s, s); g.restore();
    },

    draw(g, active = -1) {
      const dry = [], wet = [];
      strokes.forEach((s, i) => {
        const bulges = self.bulges.filter(b => b.i === i).map(b => ({ ...self.at(i, b.len), r: b.r }));
        if (s.wet >= s.total) { wet.push({ path: self.whole(i), color: s.color, bulges }); return; }
        dry.push({ path: self.whole(i), color: s.color, dry: true });
        if (s.wet > 0) wet.push({ path: self.line(i, 0, s.wet), color: s.color, bulges });
      });
      if (dry.length && self.shown > 0) { if (self.shown < 1) { g.save(); g.globalAlpha = self.shown; } self.tubes(g, dry); if (self.shown < 1) g.restore(); }
      // Without a slide there is still a dotted line to follow.
      if (dry.length && self.shown < 1) { g.lineCap = 'round'; for (const [c, w] of [[INK, 11], ['#ffffff', 6]]) { g.strokeStyle = c; g.lineWidth = w * u; g.setLineDash([0.1, 19 * u]); for (const p of dry) g.stroke(p.path); } g.setLineDash([]); }
      if (dry.length && self.shown === 1) self.gloss(g, dry);
      if (wet.length) { self.tubes(g, wet); self.gloss(g, wet); }
      if (self.glow > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = self.glow * 0.5; g.strokeStyle = '#fff6c0'; g.lineWidth = wide * (1 + self.glow * 0.5); g.lineCap = g.lineJoin = 'round'; for (const p of wet) g.stroke(p.path); g.restore(); }
      if (active >= 0) self.arrows(g, active);
    },
    // Which way it goes from here.
    arrows(g, i) {
      const s = strokes[i];
      g.lineCap = g.lineJoin = 'round';
      for (let n = 0; n < 3; n++) {
        const k = (world.time * 1.3 + n / 3) % 1, len = s.wet + 26 + k * 46;
        if (len > s.total - 4) continue;
        const p = self.at(i, len), r = wide * 0.2;
        g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalAlpha = Math.sin(k * Math.PI);
        for (const [c, w] of [[INK, 9.5], ['#ffffff', 5.5]]) { g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); g.moveTo(-r * 0.7, -r); g.lineTo(r * 0.7, 0); g.lineTo(-r * 0.7, r); g.stroke(); }
        g.restore();
      }
    },
  };
  return self;
}
