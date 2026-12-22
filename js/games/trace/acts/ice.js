// It gets terribly cold. The slide freezes with everybody in it, and a finger is
// a hammer: every piece it touches bursts, whoever was inside tumbles out, and
// when too little is left the rest comes down by itself. Then the pieces fly
// together again.

import { randFloat as rand, shuffle } from '../../../engine/rand.js';
import { drawRider } from '../rider.js';

const PIECE = 34;

export async function createIce(world, api) {
  const { L, water, audio, sparks, w, h } = world, { u } = L, { slide, art, laid } = api;
  const pieces = [], shards = [], flakes = Array.from({ length: world.quiet ? 14 : 40 }, () => ({ x: rand(0, 1), y: rand(0, 1), v: rand(0.08, 0.2), r: rand(2, 5) }));
  slide.strokes.forEach((s, i) => { const n = Math.max(1, Math.round(s.total / PIECE)); for (let k = 0; k < n; k++) { const from = s.total * k / n, to = s.total * (k + 1) / n, p = slide.at(i, (from + to) / 2); pieces.push({ i, from, to, x: p.x, y: p.y, path: null, crack: rand(0, 9), broken: false, back: 0 }); } });
  shuffle(pieces.filter((p, k) => k % 2 === 0)).slice(0, Math.min(5, Math.floor(pieces.length / 2))).forEach(p => { p.guest = api.guest(L.rider * 0.8); Object.assign(p.guest, { x: p.x, y: p.y, rot: rand(-0.4, 0.4) }); });
  let state = 'freeze', t = 0, cold = 0, left = pieces.length, next = 0, idle = 0;
  slide.kick(0); audio.shimmer(1400); audio.whoosh(); audio.jingle();

  function smash(p, k = 1) {
    if (p.broken) return;
    p.broken = true; left--;
    world.pulse('glass', 0.05, () => audio.glass()); world.pulse('crunch', 0.12, () => audio.crunch()); world.shake(6 * k);
    for (let i = 0; i < (world.quiet ? 4 : 9); i++) { const a = rand(0, 6.283); shards.push({ p, x: p.x + rand(-1, 1) * slide.wide * 0.5, y: p.y + rand(-1, 1) * slide.wide * 0.5, vx: Math.cos(a) * rand(80, 420) * u, vy: Math.sin(a) * 320 * u - rand(120, 460) * u, rot: rand(0, 6), spin: rand(-11, 11), r: rand(9, 22) * u, c: rand(0, 1) }); }
    if (p.guest) { const r = p.guest; p.guest = null; api.shoot(r, -Math.PI / 2 + rand(-0.8, 0.8)); api.call(r.who, 0.9); water.spray(p.x, p.y, 0, -400 * u, 8, 2.5, 5); }
    if (left <= pieces.length * 0.35 && state === 'ice') { state = 'fall'; t = 0; }
  }
  const at = f => { if (state !== 'ice') return 0; let n = 0; for (const p of pieces) if (!p.broken && Math.hypot(p.x - f.x, p.y - f.y) < slide.wide * 0.85) { smash(p); n++; idle = 0; } return n; };
  const self = {
    done: false, own: true,
    // Beside the slide a finger still throws a snowball at the closest piece.
    down(f) { if (state !== 'ice') return false; if (at(f)) return true; const p = pieces.filter(q => !q.broken).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (p) { audio.pop(); sparks.smoke(f.x, f.y, 3, { spread: 0.1, size: 20 * u, ttl: 0.4 }); world.after(130, () => { if (state === 'ice') { sparks.smoke(p.x, p.y, 3, { spread: 0.1, size: 24 * u, ttl: 0.4 }); smash(p); } }); } return true; },
    move(f) { at(f); },
    up() {},
    help() { const p = pieces.find(q => !q.broken); if (p && state === 'ice') smash(p); },
    look: () => ({ state, left, pieces: pieces.filter(p => !p.broken).map(p => [p.x, p.y]) }),
    update(dt) {
      t += dt; idle += dt; cold += ((state === 'melt' ? 0 : 1) - cold) * (1 - Math.exp(-4 * dt));
      for (const f of flakes) { f.y += f.v * dt * (state === 'freeze' ? 5 : 1); f.x += Math.sin(world.time + f.r) * 0.0006; if (f.y > 1) f.y = 0; }
      if (state === 'freeze' && t > 0.9) { state = 'ice'; t = 0; audio.glass(); audio.clack(4); world.shake(8); }
      if (state === 'ice' && idle > 2.4) { idle = 1.4; self.help(); }
      if (state === 'fall' && (next -= dt) <= 0) { next = 0.055; const p = pieces.find(q => !q.broken); if (p) smash(p, 1.5); else if (t > 0.5) { state = 'still'; t = 0; audio.boom(); world.shake(20); api.cheer(1.2); water.hit(w / 2, 700 * u, w * 0.4); } }
      if (state === 'still' && t > 0.75) { state = 'melt'; t = 0; audio.shimmer(700); audio.whoosh(); for (const s of shards) { s.x0 = s.x; s.y0 = Math.min(s.y, h + 60 * u); } }
      const back = state === 'melt';
      for (const s of shards) {
        if (back) { const k = Math.min(1, t / 0.7) ** 2; s.x = s.x0 + (s.p.x - s.x0) * k; s.y = s.y0 + (s.p.y - s.y0) * k; s.rot += s.spin * dt; continue; }
        if (s.y > h + 60 * u) continue;
        s.vy += 1500 * u * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.spin * dt;
        if (!s.wet && s.y > water.at(s.x)) { s.wet = true; s.vy *= 0.25; s.vx *= 0.3; water.hit(s.x, 60 * u, 16 * u); water.spray(s.x, s.y, 0, -260 * u, 2, 0.6, 4); }
        if (s.wet) s.vy = Math.min(s.vy, 150 * u);
      }
      if (back && t > 0.7) { audio.tada(); slide.kick(1.4); slide.glow = 1; self.done = true; }
    },
    draw(g) {
      if (art && laid.picture) { const { x, y, s } = laid.picture; g.save(); g.globalAlpha = state === 'freeze' || state === 'ice' ? 1 : 0.35; g.drawImage(art.big, x - s / 2, y - s / 2, s, s); g.restore(); }
      const k = state === 'freeze' ? Math.min(1, t / 0.9) : 1, whole = pieces.filter(p => !p.broken);
      if (state === 'freeze') { slide.flow = 1 - k; slide.draw(g); }
      if (whole.length) {
        const parts = whole.map(p => ({ path: (p.path ||= slide.line(p.i, p.from, p.to)), color: ['#8fd8ff', '#e2f6ff'] }));
        g.save(); g.globalAlpha = k; slide.tubes(g, parts, { liquid: false });
        g.lineCap = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 3 * u; g.beginPath();
        for (const p of whole) { const r = slide.wide * 0.4; g.moveTo(p.x - r * 0.7, p.y - r * 0.5 + Math.sin(p.crack) * r * 0.4); g.lineTo(p.x - r * 0.1, p.y - r * 0.1); g.lineTo(p.x + r * 0.2, p.y - r * 0.55); g.moveTo(p.x - r * 0.1, p.y - r * 0.1); g.lineTo(p.x + r * 0.3 * Math.cos(p.crack), p.y + r * 0.5); }
        g.stroke(); g.restore();
      }
      for (const p of whole) if (p.guest) {
        const s = p.guest.s * 0.52; drawRider(g, p.guest, u, { bare: true, y: p.y, alpha: k });
        g.save(); g.globalAlpha = 0.5 * k; g.fillStyle = '#bfeaff'; g.strokeStyle = '#ffffff'; g.lineWidth = 4 * u; g.translate(p.x, p.y); g.rotate(p.guest.rot); g.beginPath(); g.roundRect(-s, -s, s * 2, s * 2, s * 0.3); g.fill(); g.globalAlpha = 0.9 * k; g.stroke(); g.beginPath(); g.moveTo(-s * 0.6, -s * 0.3); g.lineTo(-s * 0.2, -s * 0.7); g.moveTo(-s * 0.6, s * 0.1); g.lineTo(s * 0.1, -s * 0.6); g.stroke(); g.restore();
      }
      // Icicles below, and pieces in the air.
      if (whole.length && k > 0.3) { g.fillStyle = '#d6f3ff'; g.strokeStyle = '#7cc4ec'; g.lineWidth = 2 * u; for (const p of whole) { if (p.crack < 4.5) continue; const y = p.y + slide.wide * 0.5, z = (10 + p.crack * 3) * u * k; g.beginPath(); g.moveTo(p.x - 7 * u, y); g.lineTo(p.x + 7 * u, y); g.lineTo(p.x, y + z); g.closePath(); g.fill(); g.stroke(); } }
      for (const s of shards) { if (s.y > h + 50 * u) continue; g.save(); g.translate(s.x, s.y); g.rotate(s.rot); g.fillStyle = s.c < 0.5 ? '#e2f6ff' : '#9fdcff'; g.strokeStyle = '#5a9cc8'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(-s.r, -s.r * 0.4); g.lineTo(s.r * 0.3, -s.r); g.lineTo(s.r, s.r * 0.3); g.lineTo(-s.r * 0.2, s.r * 0.8); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    },
    over(g) {
      const f = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.72);
      f.addColorStop(0, 'rgba(225,246,255,0)'); f.addColorStop(1, 'rgba(225,246,255,.9)');
      g.save(); g.globalAlpha = cold; g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); for (const q of flakes) { g.moveTo(q.x * w + q.r * u, q.y * h); g.arc(q.x * w, q.y * h, q.r * u, 0, 6.3); } g.fill(); g.restore();
    },
  };
  return self;
}
