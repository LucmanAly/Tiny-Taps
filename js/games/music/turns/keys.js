// Piano keys from one side of the screen to the other. Every key that a finger
// touches plays, and the band comes running after it over the keys, one behind
// the other, playing the same notes again. A star hops along the tune for whoever wants to follow it.

import { randFloat as rand, pick } from '../../../engine/rand.js';
import { drawDancer, drawTumbling } from '../dancer.js';
import { INK, RAINBOW } from '../instruments.js';
import { TUNE } from '../../../engine/audio/songs.js';

const SCALE = [0, 2, 4, 5, 7, 9, 11, 12], ENOUGH = 22;

export function keys(world, api) {
  const { L, band, lights, sparks, fx, audio } = world, { w, h, u, tall } = L, { key } = api.song;
  const top = tall ? h * 0.4 : h * 0.42, wide = w / 8, white = Array.from({ length: 8 }, (_, i) => ({ x: wide * (i + 0.5), down: 0, glow: 0, rise: 0, vr: 0, color: RAINBOW[i] })), s = Math.min(L.small * 0.42, h * (tall ? 0.24 : 0.46));
  // Only a tune that stays on these eight keys can be followed.
  const fits = api.tune.notes.every(n => SCALE.includes(n.tone)) ? api.tune : TUNE.get('twinkle'), notes = fits.notes.slice(0, fits.choir);
  const riders = api.members.map((o, i) => { Object.assign(o, { empty: true, rot: 0, move: pick(['bounce', 'twist', 'wave']) }); return { o, i, x: w * (0.2 + 0.6 * i / Math.max(1, api.members.length - 1)), y: top + 6 * u - i * 5 * u, from: null, k: 1, todo: [] }; });
  const path = [];
  let state = 'play', t = 0, presses = 0, spotAt = 0, star = { x: 0, y: 0, t: 1, from: [w / 2, 0] };
  band.silence(); band.part('claps', 0.7); band.volume(0.9);

  const midi = i => 60 + key + SCALE[i];
  function press(i, y, soft = 0) {
    const k = white[i]; k.down = 1; k.glow = soft ? Math.max(k.glow, 0.5) : 1;
    band.play('piano', midi(i) + 12, { vol: soft || 1.25 }); if (!soft) band.play('xylo', midi(i) + 24, { vol: 0.5 });
    lights.note(k.x, soft ? y - s * 0.6 : y - 20 * u, k.color, (soft ? 34 : 52) * u);
  }
  function touch(i, y) {
    presses++;
    press(i, y); lights.thump(0.7); fx.burst(white[i].x, y, white[i].color, 34 * u, 10); lights.ring(white[i].x, y, white[i].color, 120 * u); world.crowd.cheer(0.35);
    // Everybody runs after it, one behind the other.
    path.push({ i, y: Math.max(top + s * 0.28, Math.min(L.crowd - 14 * u, y + s * 0.2)) }); if (path.length > 60) path.shift();
    riders.forEach((r, n) => { const p = path[path.length - 1 - n]; if (p) world.after(40 + n * 120, () => { if (state === 'play') r.todo.push(p); }); });
    if (state === 'play' && SCALE[i] === notes[spotAt % notes.length].tone) {
      const g0 = star; spotAt++; audio.sparkle(); fx.stars(g0.x, g0.y, 12, 44 * u); world.shake(5);
      if (spotAt % 7 === 0) { sparks.firework(white[i].x, h, white[i].x, h * 0.2, pick(['star', 'heart']), L.small * 0.28); lights.flash(0.35); }
      aim();
    }
    if (presses >= ENOUGH && t > 6 || spotAt >= notes.length) ending();
  }
  function aim() { const i = SCALE.indexOf(notes[spotAt % notes.length].tone); star = { i, x: star.x, y: star.y, from: [star.x || w / 2, star.y || 0], to: [white[i].x, top + (L.crowd - top) * 0.36], t: 0 }; }
  function ending() {
    if (state !== 'play') return;
    state = 'wave'; t = 0; riders.forEach(r => { r.todo = []; });
    for (let i = 0; i < 24; i++) world.after(i * 52, () => { const n = i % 16 < 8 ? i % 8 : 7 - i % 8; press(n, L.crowd - 60 * u); white[n].vr = 7; lights.thump(0.6); riders.forEach(r => { if (Math.abs(r.x - white[n].x) < wide) { r.hop = 1; r.o.vsq = 4; } }); });
    world.after(1330, () => {
      state = 'bang'; t = 0;
      SCALE.forEach((_, i) => { white[i].vr = rand(13, 19); if (i % 2 === 0) band.play('piano', midi(i), { vol: 1.2 }); });
      audio.spring(6); audio.boom(); band.play('crash', null, { vol: 1.6 }); lights.flash(1.3); world.shake(22); world.crowd.cheer(1.4);
      riders.forEach(r => { r.fly = { vx: rand(-0.4, 0.4) * w, vy: -h * rand(1.9, 2.5), spin: pick([-1, 1]) * 12 }; api.shout(r.o); });
      for (let i = 0; i < 4; i++) world.after(i * 120, () => { sparks.burst(w * (0.2 + 0.2 * i), h * rand(0.2, 0.42), pick(['star', 'heart', 'rings', 'ball']), L.small * 0.32, 4 * u); api.celebrate.burst(w * (0.2 + 0.2 * i), h * 0.5, { count: 14, sound: false }); });
    });
  }
  const at = x => Math.max(0, Math.min(7, Math.floor(x / wide)));
  aim();

  const self = {
    done: false,
    down(f) { f.i = at(f.x); if (state === 'play') touch(f.i, Math.max(top + 20 * u, f.y)); else fx.stars(f.x, f.y, 6, 30); },
    move(f) { if (state !== 'play') return; const i = at(f.x); if (i !== f.i) { f.i = i; touch(i, Math.max(top + 20 * u, f.y)); } },
    up() {},
    help() { star.t = 0; star.from = [star.to[0], star.to[1] - 90 * u]; white[star.i].glow = 1; audio.pluck(star.i); lights.ring(star.to[0], star.to[1], '#fff3a0', 120 * u); },
    look: () => ({ state, presses, next: [star.to[0], star.to[1]], followed: spotAt, keys: white.map(k => k.x), y: (top + L.crowd) / 2 }),
    update(dt) {
      t += dt; star.t = Math.min(1, star.t + dt * 3.6);
      if (state === 'play' && t > 24) ending();
      if (state === 'bang' && t > 1.9) self.done = true;
      const e = star.t * star.t * (3 - 2 * star.t); star.x = star.from[0] + (star.to[0] - star.from[0]) * e; star.y = star.from[1] + (star.to[1] - star.from[1]) * e - Math.sin(star.t * Math.PI) * 60 * u;
      const held = new Set([...(world.finger() && state === 'play' ? [at(world.finger().x)] : [])]);
      white.forEach((k, i) => { k.down += ((held.has(i) ? 1 : 0) - k.down) * (1 - Math.exp(-12 * dt)); k.glow = Math.max(0, k.glow - dt * 1.8); k.vr += (-160 * k.rise - 9 * k.vr) * dt; k.rise += k.vr * dt; });
      for (const r of riders) {
        const { o } = r; r.hop = Math.max(0, (r.hop || 0) - dt * 2.4);
        if (r.fly) { r.fly.vy += h * 3.4 * dt; r.x += r.fly.vx * dt; r.y += r.fly.vy * dt; o.rot += r.fly.spin * dt; continue; }
        if (r.k >= 1 && r.todo.length) { if (r.todo.length > 3) r.todo.splice(0, r.todo.length - 2); const p = r.todo.shift(); r.from = [r.x, r.y]; r.to = [white[p.i].x + (r.i % 2 ? 1 : -1) * wide * 0.16, p.y + r.i * 3 * u]; r.key = p.i; r.k = 0; o.flip = r.to[0] > r.x + 4; }
        if (r.k < 1) {
          r.k = Math.min(1, r.k + dt * (5.2 + r.todo.length * 2)); r.x = r.from[0] + (r.to[0] - r.from[0]) * r.k; r.y = r.from[1] + (r.to[1] - r.from[1]) * r.k - Math.sin(r.k * Math.PI) * (46 * u + Math.abs(r.to[0] - r.from[0]) * 0.22);
          if (r.k >= 1) { press(r.key, r.y, 0.42); o.vsq = -4; }
        }
      }
    },
    draw(g) {
      const foot = L.crowd + 26 * u;
      g.save(); g.lineJoin = 'round';
      g.fillStyle = '#5a2f8e'; g.strokeStyle = INK; g.lineWidth = 5 * u; g.beginPath(); g.rect(-10, top - 30 * u, w + 20, 34 * u); g.fill(); g.stroke(); g.fillStyle = '#ffd23f'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w * (i + 0.5) / 9, top - 15 * u, 5 * u, 0, 7); g.fill(); g.lineWidth = 2 * u; g.stroke(); }
      white.forEach((k, i) => {
        const x = i * wide, y = top - k.rise * 34 * u, deep = k.down * 9 * u;
        g.fillStyle = '#c9bfe0'; g.strokeStyle = INK; g.lineWidth = 3.4 * u; g.beginPath(); g.roundRect(x + 1, y, wide - 2, foot - y + 14 * u, [0, 0, 12 * u, 12 * u]); g.fill(); g.stroke();
        g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(x + 1, y, wide - 2, foot - y + deep - 6 * u, [0, 0, 12 * u, 12 * u]); g.fill(); g.stroke();
        g.globalAlpha = 0.34 + 0.6 * Math.max(k.glow, k.down * 0.6); g.fillStyle = k.color; g.beginPath(); g.roundRect(x + 4 * u, y + 2 * u, wide - 8 * u, foot - y + deep - 14 * u, [0, 0, 10 * u, 10 * u]); g.fill(); g.globalAlpha = 1;
      });
      for (const i of [1, 2, 4, 5, 6]) { const x = i * wide, bw = wide * 0.5; g.fillStyle = INK; g.beginPath(); g.roundRect(x - bw / 2, top - 2, bw, (foot - top) * 0.3, [0, 0, 7 * u, 7 * u]); g.fill(); g.fillStyle = '#5d5488'; g.beginPath(); g.roundRect(x - bw * 0.3, top + 2, bw * 0.2, (foot - top) * 0.24, 4 * u); g.fill(); }
      if (state === 'play') { const r = 21 * u * (1 + 0.14 * Math.sin(world.time * 8)); g.save(); g.translate(star.x, star.y); g.rotate(world.time * 1.4); g.fillStyle = '#ffe04a'; g.strokeStyle = INK; g.lineWidth = 3.4 * u; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, d = i % 2 ? r * 0.5 : r; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.stroke(); g.fill(); g.restore(); }
      g.restore();
      for (const r of [...riders].sort((a, b) => a.y - b.y)) {
        const { o } = r; Object.assign(o, { x: r.x, y: r.y - (r.hop || 0) * 60 * u, s, hop: 0 });
        if (!r.fly) { g.fillStyle = 'rgba(40, 20, 80, .22)'; g.beginPath(); g.ellipse(r.x, r.y, s * 0.3, s * 0.05, 0, 0, 7); g.fill(); drawDancer(g, o, world.tools, { beat: world.beat + r.i * 0.5, power: 0.6 }); continue; }
        drawTumbling(g, o, o.x, o.y - s * 0.46, o.rot, world.tools, { beat: world.beat * 2, power: 0.6 });
      }
    },
  };
  return self;
}
