// The end of a festival: everybody stands on the steps and sings, and the child
// conducts. Every touch, or wave of a finger, is the next note of the song.

import { randFloat as rand, pick } from '../../engine/rand.js';
import { createDancer, drawDancer, jump, updateDancer } from './dancer.js';
import { INK, RAINBOW } from './instruments.js';

export function createChoir(world, api) {
  const { L, band, lights, sparks, fx, audio } = world, { w, h, u, tall } = L, { song, tune } = api, notes = tune.notes.slice(0, tune.choir);
  const rows = tall ? [3, 4, 5] : [6, 6], foot = L.crowd - 4 * u, room = foot - L.top - 60 * u, s = Math.min(w / (tall ? 2.55 : 5), room / (tall ? 2.3 : 1.35)), gap = tall ? Math.min(s * 0.72, room / 3.3) : s * 0.5;
  const people = [];
  rows.forEach((n, r) => { for (let i = 0; i < n; i++) { const p = api.people[people.length % api.people.length], o = createDancer(p.who, null, p.pic), y = foot - (rows.length - 1 - r) * gap; Object.assign(o, { x: w * (i + 0.5 + (tall ? 0 : r ? -0.12 : 0.12)) / n, y: h + s * 1.3, home: y, s: s * (1 - (rows.length - 1 - r) * 0.04), move: 'sway', phase: (i % 2) * 0.12, wait: people.length * 0.045, row: r, vy: 0 }); people.push(o); } });
  const singers = people.filter(o => o.who.voice);
  let state = 'come', t = 0, i = 0, idle = 0, trail = [], ball = { x: w / 2, y: h * 0.3, k: 1 };
  band.halt(); band.silence(); band.volume(1);

  function sing(x, y, own = false) {
    if (state !== 'sing') return;
    const n = notes[i], midi = 60 + song.key + n.tone, c = tune.chords[Math.floor(n.step / 8) % tune.chords.length].map(q => q + song.key), last = i === notes.length - 1, vol = own ? 0.6 : 1, len = last ? 1.6 : 0.5;
    idle = 0; i++;
    // The tune, three voices, and the band underneath.
    band.play('trumpet', midi + 12, { len, vol: 0.9 * vol }); band.play('xylo', midi + 24, { vol }); band.play('piano', midi, { vol });
    band.play('tuba', 36 + ((c[0] % 12) + 12) % 12, { len: 0.4, vol }); band.play('kick', null, { vol });
    if (i % 2) band.play('crash', null, { len: 0.5, vol: 0.4 * vol });
    const chosen = [singers[(i * 5) % singers.length], singers[(i * 5 + 3) % singers.length]];
    chosen.forEach((o, k) => band.sing(o.who.voice, (k ? c[1] + 60 : midi) + o.who.voice.up, { vol: (k ? 0.5 : 0.9) * vol, len: last ? 1.2 : 0.42 }));
    people.forEach((o, k) => { if ((k + i) % 3 === 0 || last) jump(o, last ? 1.1 : 0.6, u); else o.vsq = -3; o.pulse = 1; });
    chosen.forEach(o => { o.light = 1; jump(o, 1, u); lights.note(o.x, o.y - o.s * 0.7, RAINBOW[i % 8], 52 * u); });
    lights.thump(1); lights.flash(0.16); world.shake(4); world.crowd.cheer(0.4);
    lights.ring(x, y, RAINBOW[i % 8], 130 * u); fx.stars(x, y, 7, 36 * u); trail.push({ x, y, age: 0, color: RAINBOW[i % 8] });
    // As high in the sky as the note is.
    sparks.burst(w * (0.1 + 0.8 * ((i * 0.37) % 1)), Math.max(L.top + 40 * u, h * (0.36 - n.tone * 0.017)), pick(['star', 'circle', 'heart', 'rings', 'ball']), L.small * (last ? 0.4 : 0.2), 4.4 * u);
    ball = { x: w * (0.12 + 0.76 * (i / notes.length)), y: h * 0.3, k: 0 };
    if (last) finish();
  }
  function finish() {
    state = 'end'; t = 0; audio.boom(); band.play('crash', null, { vol: 1.6 }); lights.flash(1.2); world.shake(20); world.crowd.cheer(1.5);
    song.chordAt(0).forEach((n, k) => { band.play('trumpet', 67 + ((n - 7) % 12 + 12) % 12, { len: 1.6, vol: 0.8 }); band.play('guitar', 45 + n); band.play('xylo', 84 + n, { when: k * 0.09 }); band.play('xylo', 96 + n, { when: 0.3 + k * 0.09 }); });
    api.celebrate.big();
    for (let k = 0; k < 9; k++) world.after(k * 260, () => { sparks.firework(w * rand(0.1, 0.9), h, w * rand(0.12, 0.88), h * rand(0.1, 0.42), pick(['star', 'heart', 'rings', 'ball', 'circle']), L.small * rand(0.26, 0.42)); people.forEach(o => { if (Math.random() < 0.5) jump(o, rand(0.5, 1.1), u); }); });
  }

  const self = {
    done: false,
    down(f) { f.run = 0; if (state === 'sing') sing(f.x, f.y); else fx.stars(f.x, f.y, 8, 40); },
    // Waving goes on with the song.
    move(f) { if (state !== 'sing') return; f.run = (f.run || 0) + Math.hypot(f.dx, f.dy); trail.push({ x: f.x, y: f.y, age: 0, color: '#fff3b0' }); if (f.run > 100 * u) world.pulse('wave', 0.24, () => { f.run = 0; sing(f.x, f.y); }); },
    up() {},
    help() { ball.k = 0; audio.pluck(4); lights.ring(ball.x, ball.y, '#fff3a0', 150 * u); },
    look: () => ({ state, i, of: notes.length }),
    update(dt) {
      t += dt; idle += dt; ball.k = Math.min(1, ball.k + dt * 3.4);
      if (state === 'come' && t > 1.1) { state = 'sing'; t = 0; idle = 0; }
      // Nobody conducts? Then they go on by themselves.
      if (state === 'sing' && idle > 3.2) { const x = ball.x; sing(x, ball.y, true); idle = 2.1; }
      if (state === 'end' && t > 3.6) self.done = true;
      for (const o of people) { o.wait -= dt; if (o.wait <= 0) o.y += (o.home - o.y) * (1 - Math.exp(-9 * dt)); updateDancer(o, dt, u); }
      for (const p of trail) p.age += dt; trail = trail.filter(p => p.age < 0.6).slice(-40);
    },
    draw(g) {
      rows.forEach((_, r) => {
        const y = foot - (rows.length - 1 - r) * gap;
        g.fillStyle = r % 2 ? '#5a3f9c' : '#6a4fb0'; g.strokeStyle = INK; g.lineWidth = 4 * u; g.beginPath(); g.roundRect(-20, y - 8 * u, w + 40, gap + 30 * u, 8 * u); g.fill(); g.stroke();
        for (let k = 0; k < 10; k++) { g.fillStyle = (k + r + Math.floor(world.beat * 2)) % 3 ? '#ffd84a' : '#fff8d8'; g.beginPath(); g.arc(w * (k + 0.5) / 10, y + 6 * u, 4.5 * u, 0, 7); g.fill(); }
        for (const o of people) if (o.row === r) { if (o.light > 0.02) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = o.light * 0.5; g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(o.x, o.y - o.s * 0.5, o.s * 0.55, 0, 7); g.fill(); g.restore(); } drawDancer(g, o, world.tools, { beat: i * 0.5 + world.time * 0.6, power: 0.6, slices: 9 }); }
      });
    },
    over(g) {
      g.lineCap = 'round';
      for (let k = 1; k < trail.length; k++) { const p = trail[k - 1], q = trail[k]; if (Math.hypot(p.x - q.x, p.y - q.y) > 150 * u) continue; g.globalAlpha = 1 - q.age / 0.6; g.strokeStyle = q.color; g.lineWidth = 13 * u * (1 - q.age / 0.6); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); }
      g.globalAlpha = 1;
      if (state !== 'sing') return;
      // The next note waits to be touched.
      const r = 25 * u * (1 + 0.12 * Math.sin(world.time * 7)) * ball.k; g.fillStyle = '#ffe04a'; g.strokeStyle = INK; g.lineWidth = 3.6 * u; g.save(); g.translate(ball.x, ball.y - Math.abs(Math.sin(world.time * 4)) * 14 * u); g.rotate(world.time); g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, d = k % 2 ? r * 0.5 : r; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.stroke(); g.fill(); g.restore();
    },
  };
  return self;
}
