// The pool runs over. Everything that was traced leaps up once, as big as it can,
// and says its name; a child's own name is then said by whoever recorded it
// (Settings, Voice recordings). Then the band plays, a finger makes waves that
// throw everybody into the air, and the biggest wave of all carries them off to
// the next park.

import { arrange, nextTune } from '../../engine/audio/songs.js';
import { activeChild } from '../../engine/children.js';
import { pick, randFloat as rand } from '../../engine/rand.js';
import { put } from '../../engine/cutouts.js';
import { G } from './rider.js';

const LONG = 15;

export function createParty(world, api) {
  const { L, water, audio, fx, sparks, band, w, h, small } = world, { u } = L, { toys, swimmers, name, park } = api, held = new Set();
  const HIGH = h * (L.tall ? 0.6 : 0.56), each = toys.length > 4 ? 0.72 : 1.15;
  const ball = { x: w * 0.5, y: -small * 0.2, vx: 60 * u, vy: 0, r: small * 0.13, rot: 0 };
  // Those who live down there come and look.
  const below = [...api.deep.values()].slice(0, L.tall ? 5 : 6).map((pic, i, all) => ({ pic, x: rand(0, w), k: (i + 0.6) / (all.length + 0.2), side: i % 2 ? 1 : -1, v: rand(45, 85) * u, p: rand(0, 6), s: small * rand(0.2, 0.27) }));
  let state = 'fill', t = 0, call = -1, hits = 0, star = null, over = 0;
  const song = arrange(nextTune(), park.style, pick([0, 2, 3]));
  band.volume(0.4); band.begin(song);
  for (const part of ['drums', 'claps', 'tuba', 'guitar', 'xylo', park.style === 'rock' ? 'trumpet' : 'accordion']) band.part(part, 1);
  band.part(park.style === 'rock' ? 'piano' : 'trumpet', 0.9);
  water.rise(HIGH, 2.2); audio.foghorn(); world.shake(8);
  const size = Math.min(small * 0.36, w * 0.92 / Math.max(3, toys.length));
  toys.forEach(o => { o.want = size; o.sink = -size * 0.24; });
  while (swimmers.length < 6) { const r = api.guest(L.rider * 0.68); r.y = h + r.s; swimmers.push(r); }

  function next() {
    call++; t = 0;
    if (call >= toys.length) {
      state = 'name';
      if (name) { const key = `rec:name:${activeChild().id}`; if (audio.hasBuffer(key)) audio.playVoice(key, { channel: 'word', volume: 1.2 }); else audio.chime(); toys.forEach((o, i) => world.after(i * 60, () => { o.cheer = 1.5; api.leap(o, 1.1); })); }
      return;
    }
    star = { o: toys[call], t: 0, x: toys[call].x, y: toys[call].y, s: toys[call].s };
    star.o.cheer = 2; audio.spring(call); water.splash(star.x, 1.4, false);
  }
  function jam() { state = 'play'; t = 0; band.volume(1); api.celebrate.big({ quick: false }); fly(3); api.cheer(1.3); world.shake(10); }
  const fly = n => { for (let i = 0; i < n; i++) world.after(i * 160, () => sparks.firework(rand(0.2, 0.8) * w, water.level, rand(0.15, 0.85) * w, rand(0.12, 0.28) * h, pick(['star', 'heart', 'rings', 'ball', 'circle']), small * 0.27)); };
  const self = {
    done: false,
    down(f) {
      held.add(f); hits++;
      if (Math.hypot(ball.x - f.x, ball.y - f.y) < ball.r * 1.3) { ball.vy = -1050 * u; ball.vx = (ball.x - f.x) * 9 + rand(-200, 200) * u; audio.boing(); band.play('tom', 52); return; }
      const toy = toys.find(o => Math.hypot(o.x - f.x, o.y - f.y) < Math.max(o.s * 0.6, 34 * u)), r = !toy && swimmers.find(o => Math.hypot(o.x - f.x, o.y - o.s * 0.3 - f.y) < Math.max(o.s * 0.55, 34 * u));
      if (toy) { toy.cheer = 1.4; api.leap(toy, 1.15); api.word(toy.item); audio.boing(); return; }
      if (r) { api.leap(r, 1.25); api.call(r.who); audio.spring(3); return; }
      const b = below.find(o => Math.hypot(o.x - f.x, o.y - f.y) < o.s * 0.6);
      if (b) { api.dive(f.x); b.x = -b.s * b.side; if (b.side < 0) b.x = w + b.s; return; }
      if (f.y < water.at(f.x) - 30 * u) { sparks.firework(f.x, water.level, f.x, f.y, pick(['star', 'heart', 'rings', 'ball']), small * 0.25); fx.burst(f.x, f.y, pick(park.drop), 30 * u, 8); } else { water.splash(f.x, 1.5); world.shake(4); }
    },
    move(f) { f.fast = f.dy; },
    up(f) { if (held.delete(f)) water.hit(f.x, 420 * u, 70 * u); },
    help() { if (state === 'play') { water.hit(rand(0.2, 0.8) * w, -1500 * u, 90 * u); audio.splash(); api.cheer(1); } },
    stop() { band.halt(); },
    look: () => ({ state, call, hits, time: t, ball: [ball.x, ball.y] }),
    update(dt) {
      t += dt;
      if (state === 'fill' && t > 1.3) { state = 'call'; next(); }
      if (star) {
        const { o } = star; star.t += dt;
        const k = Math.min(1, star.t / each), rise = Math.sin(Math.min(1, k * 1.25) * Math.PI) ** 0.7 || 0, top = Math.min(L.giant * 0.62, h * 0.4) / o.s;
        o.air = false; o.vx = 0; o.x = star.x + (w / 2 - star.x) * rise; o.y = star.y + (h * 0.3 - star.y) * rise; o.rot = Math.sin(star.t * 9) * 0.14 * rise; o.sq = 0; star.k = 1 + (top - 1) * rise;
        if (k > 0.22 && !star.said) { star.said = true; api.word(o.item); fx.stars(o.x, o.y, 8, small * 0.2); band.play('crash', null, { vol: 0.5, len: 0.5 }); }
        if (k >= 1) { o.y = star.y; o.vy = 420 * u; water.splash(o.x, 2, false); audio.splash(); world.shake(7); star = null; }
      } else if (state === 'call' && t > each * 0.98) next();
      if (state === 'name' && t > (name ? 1.7 : 0.25)) jam();
      for (const f of held) { const y = Math.max(h * 0.14, Math.min(h * 0.8, f.y)); water.lift(f.x, y, 66 * u, dt); world.pulse('lift', 0.09, () => water.spray(f.x, water.at(f.x), rand(-1, 1) * 200 * u, -380 * u, 2, 0.6, 5)); world.pulse('roar', 0.3, () => audio.trickle()); }
      if (state === 'play') {
        const beat = Math.floor(band.beat);
        if (beat !== over) { over = beat; if (beat % 2 === 0) water.hit(rand(0, 1) * w, 210 * u, 60 * u); if (beat % 8 === 0) { api.cheer(0.6); if (hits < 2) water.hit(rand(0.2, 0.8) * w, -1300 * u, 80 * u); } }
        if (t > LONG) { state = 'wave'; t = 0; held.clear(); audio.foghorn(); audio.rumble(); world.shake(14); fly(2); water.rise(h * 0.36, 2.4); }
      }
      if (state === 'wave') {
        // It comes from the left and is higher than the screen.
        const x = w * (-0.1 + t * 0.9); if (x < w * 1.15) { water.lift(x, h * 0.02, w * 0.2, dt); world.pulse('surf', 0.05, () => water.spray(x, h * 0.12, 500 * u, -260 * u, 4, 0.6, 7)); world.shake(14); world.pulse('sea', 0.35, () => audio.splash()); }
        if (t > 0.8) water.rise(-h * 0.5, 2.6, true);
        if (t > 1.1 && !self.gone) { self.gone = true; band.volume(0, 0.5); audio.drain(); }
        if (t > 2.2) { band.halt(); band.volume(1, 0.01); self.done = true; }
      }
      for (const o of below) { o.x += o.v * o.side * dt; if (o.x > w + o.s) o.x = -o.s; if (o.x < -o.s) o.x = w + o.s; o.y = water.level + 50 * u + (h - L.pad.bottom - water.level - 70 * u) * o.k + Math.sin(world.time * 1.4 + o.p) * 12 * u; }
      // The ball is lighter than anybody.
      ball.vy += G * 0.55 * u * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.rot += ball.vx / ball.r * dt;
      const y = water.at(ball.x) - ball.r * 0.55; if (ball.y > y) { ball.y += (y - ball.y) * (1 - Math.exp(-20 * dt)); if (ball.vy > 0) { if (ball.vy > 300 * u) { water.hit(ball.x, 240 * u); audio.puff(1); } ball.vy = -Math.min(620 * u, ball.vy * 0.62 + 130 * u); } ball.vx += water.slope(ball.x) * 900 * u * dt; }
      if (ball.x < ball.r || ball.x > w - ball.r) { ball.x = Math.max(ball.r, Math.min(w - ball.r, ball.x)); ball.vx *= -0.9; } ball.vx *= Math.exp(-0.2 * dt);
    },
    behind(g) {
      if (state === 'fill') return;
      const { x, y, r, rot } = ball; g.save(); g.translate(x, y); g.rotate(rot);
      ['#ff5f7a', '#ffffff', '#ffc93a', '#ffffff', '#4fa8f5', '#ffffff'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i / 6 * 6.283, (i + 1) / 6 * 6.283); g.fill(); });
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, r * 0.2, 0, 6.3); g.fill(); g.strokeStyle = '#3a3357'; g.lineWidth = 4 * u; g.beginPath(); g.arc(0, 0, r, 0, 6.3); g.stroke(); g.rotate(-rot); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-r * 0.36, -r * 0.44, r * 0.24, r * 0.13, -0.7, 0, 6.3); g.fill(); g.restore();
    },
    deep(g) { for (const o of below) put(g, o.pic.little, o.pic.box, o.x, o.y || h * 2, o.s, { flip: o.side > 0, rot: Math.sin(world.time * 3 + o.p) * 0.08, alpha: 0.88 }); },
    // The one whose turn it is hangs in front of everybody.
    star: () => star,
    over(g) { if (star) star.o.draw(g, { s: star.o.s * star.k }); },
  };
  return self;
}
