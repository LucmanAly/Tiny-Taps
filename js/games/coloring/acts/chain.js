// It folds up, unfolds, and is a whole crowd of paper dolls holding hands. A
// finger that pulls one of them swings all the others.

import { drawCut, tinted } from '../cutout.js';

const LONG = 14, ENOUGH = 14;

export function createChain(world, me) {
  const { audio, fx, L } = world, { u } = L, { cut } = me, cols = L.tall ? 3 : 5, rows = L.tall ? 3 : 2;
  const top = L.page.y0, gapY = (L.floor - top) / rows, s = Math.min(gapY * 0.98 / cut.fy, world.w / cols * 1.06 / cut.fx), gapX = world.w / cols;
  let state = 'fold', t = 0, run = 0, arts = [cut.little], alive = true, plays = 0, folds = 0, last = -1, wave = 0;
  tinted(cut, 6).then(list => { if (alive) arts = list; });
  const dolls = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) dolls.push({ r, c, x: gapX * (c + 0.5), y: top + gapY * (r + 0.5), dy: 0, vy: 0, a: 0, va: 0, i: (r * 2 + c) % 6 });
  const mid = dolls[Math.floor(rows / 2) * cols + Math.floor(cols / 2)], enter = n => { state = n; t = 0; };
  const at = (r, c) => dolls[r * cols + c];
  function tap(d, k = 1) {
    d.vy -= 760 * u * k; d.va += 7 * (d.c % 2 ? 1 : -1) * k; plays++; audio.boing(); world.band.play('xylo', 72 + [0, 4, 7, 12, 16][d.c] - d.r * 5, { vol: 0.8 }); if (plays % 2) me.call(0.7, 0.85 + d.c * 0.12 + (rows - d.r) * 0.08); fx.stars(d.x, d.y, 5, 40 * u);
  }
  const nearest = f => dolls.reduce((a, b) => (Math.hypot(b.x - f.x, b.y - f.y) < Math.hypot(a.x - f.x, a.y - f.y) ? b : a));
  const self = {
    done: false, exit: null,
    down(f) { if (state !== 'dance') return false; f.doll = nearest(f); tap(f.doll); return true; },
    move(f) { if (state !== 'dance') return; if (!f.doll) f.doll = nearest(f); const d = nearest(f); if (d !== f.doll && d.r === f.doll.r) return; if (d !== f.doll) { f.doll = d; tap(d, 0.6); } },
    up(f) { if (f.doll) { f.doll.vy *= 1.4; audio.twang(); f.doll = null; } },
    help() { if (state === 'dance') { last = (last + 1) % cols; tap(at(rows - 1, last)); } },
    update(dt) {
      t += dt;
      if (state === 'fold') { const n = Math.min(4, Math.floor(t / 0.2)); if (n > folds) { folds = n; audio.clack(n * 2); audio.slap(); } if (t > 1.05) { enter('spread'); audio.whoosh(); audio.scratch(8); } return; }
      if (state === 'spread') { if (t > 0.75) { enter('dance'); audio.tada(); me.call(1); world.shake(8); dolls.forEach((d, i) => { d.vy = -(240 + (i % 3) * 90) * u; }); world.spray(world.w / 2, L.floor * 0.5, me.colors, 26, 1.6); } }
      const held = state === 'dance' ? world.finger() : null, d0 = held && held.doll;
      for (const d of dolls) {
        const l = d.c ? at(d.r, d.c - 1).dy : d.dy, r = d.c < cols - 1 ? at(d.r, d.c + 1).dy : d.dy, a = d.r ? at(d.r - 1, d.c).dy : d.dy, b = d.r < rows - 1 ? at(d.r + 1, d.c).dy : d.dy;
        let f = -70 * d.dy + 95 * (l + r - 2 * d.dy) + 22 * (a + b - 2 * d.dy) - 3.2 * d.vy;
        if (d === d0) f += (Math.max(-gapY * 1.1, Math.min(gapY * 1.1, held.y - d.y)) - d.dy) * 420 - 16 * d.vy;
        d.f = f; d.va += (-80 * d.a - 4 * d.va) * dt; d.a += d.va * dt;
      }
      for (const d of dolls) { d.vy += d.f * dt; d.dy = Math.max(-gapY * 1.3, Math.min(gapY * 1.3, d.dy + d.vy * dt)); }
      if (d0) world.pulse('swing', 0.24, () => { if (Math.abs(d0.vy) > 200 * u) audio.shimmer(500 - d0.dy * 0.8); });
      if (state === 'dance') { run += dt; if (run > LONG || (plays >= ENOUGH && run > 6)) { enter('wave'); wave = 0; audio.trampoline(4); } }
      if (state === 'wave') { while (wave < cols * 2 && t > wave * 0.13) { for (let r = 0; r < rows; r++) { const d = at(r, wave % cols); d.vy -= 900 * u; } audio.trampoline(wave); world.band.play(wave % 2 ? 'snare' : 'kick'); if (wave === cols) me.call(1, 1.2); wave++; } if (t > cols * 0.26 + 0.75) { enter('back'); audio.whoosh(); audio.scratch(8); } }
      if (state === 'back' && t > 0.6) { audio.slap(); self.done = true; self.exit = { x: mid.x, y: mid.y, s, rot: 0 }; }
    },
    draw(g) {
      if (state === 'fold') { const k = Math.min(1, t / 0.8), size = me.at.s + (s - me.at.s) * k; drawCut(g, cut, me.at.x + (mid.x - me.at.x) * k, me.at.y + (mid.y - me.at.y) * k, size * 1.04, { sx: Math.max(0.12, 1 - folds * 0.23 + Math.sin(t * 40) * 0.02), lift: 8 * u }); return; }
      const k = state === 'spread' ? Math.min(1, t / 0.7) : state === 'back' ? 1 - Math.min(1, t / 0.6) : 1, e = k * k * (3 - 2 * k), pos = d => [mid.x + (d.x - mid.x) * e, mid.y + (d.y - mid.y) * e + d.dy + Math.sin(world.time * 4 + d.c + d.r) * 5 * u];
      g.save(); g.lineCap = 'round';
      for (const [w, c] of [[19 * u, '#3a3357'], [13 * u, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w; for (let r = 0; r < rows; r++) { g.beginPath(); for (let c2 = 0; c2 < cols; c2++) { const [x, y] = pos(at(r, c2)); g.lineTo(x, y + s * 0.06); } g.stroke(); } }
      g.restore();
      for (const d of dolls) { const [x, y] = pos(d); drawCut(g, cut, x, y, s, { art: d === mid ? null : arts[d.i % arts.length], sx: 0.16 + 0.84 * e, rot: d.a * 0.5, sy: 1 - Math.max(-0.16, Math.min(0.16, d.vy / (3600 * u))), lift: 6 * u }); }
    },
    look: () => { const d = at(rows - 1, Math.min(1, cols - 1)); return { state, x: d.x, y: d.y, count: plays, busy: state === 'dance' }; },
    stop() { alive = false; arts.slice(1).forEach(a => { if (a.close) a.close(); }); },
  };
  return self;
}
