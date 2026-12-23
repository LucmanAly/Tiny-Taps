// All pictures dance: the three from the line and older ones from the album, to an
// old song that gets louder with every one that is touched. A finger makes them
// leap; sliding along the rows sends a wave through the crowd. At the end they hop
// off the screen in a long line.

import { arrange, nextTune } from '../../engine/audio/songs.js';
import { randFloat as rand, pick } from '../../engine/rand.js';
import { drawCut } from './cutout.js';

const BEAMS = ['#ffffff', '#ffe14a', '#ff8fc0', '#8fe0ff', '#b8f07a', '#c9a4ff'];
const LONG = 17, STYLES = ['calypso', 'hoedown', 'rock', 'parade'], PARTS = ['drums', 'tuba', 'guitar', 'claps', 'accordion', 'piano', 'cymbals', 'tune:piano'];

export function createParty(world, guests, { call }) {
  const { audio, fx, sparks, L, band } = world, { u } = L, people = [];
  const song = arrange(nextTune(), pick(STYLES));
  let t = 0, state = 'come', joined = 0, leaps = 0, out = 0;
  band.rate = 1; band.begin(song); band.part('xylo', 1); band.part('maracas', 1);
  function places() {
    const n = people.length, rows = L.tall ? (n > 6 ? 3 : n > 2 ? 2 : 1) : n > 5 ? 2 : 1, per = Math.ceil(n / rows), room = L.floor - L.page.y0;
    const s = Math.min(world.w / per * 1.24, room / (rows * 0.74 + 0.26) * 0.98, world.small * 0.74), gap = Math.min(room * 0.8 / rows, s * 0.86);
    people.forEach((o, i) => { const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), c = i - r * per; o.tx = world.w * (0.04 + 0.92 * (c + 0.5) / inRow) + (rows > 1 && r % 2 ? world.w * 0.03 : 0); o.ty = L.floor - (rows - 1 - r) * gap - 6 * u; o.ts = s; o.row = r; });
  }
  function join(q) { people.push({ ...q, x: q.x ?? (people.length % 2 ? -60 * u : world.w + 60 * u), y: q.y ?? L.floor, s: L.line.s, h: 0, vh: 0, a: 0, spin: 0, phase: people.length * 0.7, seen: false }); places(); }
  guests.forEach(join);
  function leap(o, k = 1) {
    if (o.h > 30 * u && k < 1) return;
    o.vh = 860 * u * k; o.spin = 6.283 * (o.x > world.w / 2 ? -1 : 1); leaps++; call(o.page, 0.8); audio.spring(leaps % 8); world.sing(2, 0.8); fx.stars(o.x, o.y - o.s * 0.5, 7, 50 * u);
    if (!o.seen) { o.seen = true; joined++; band.part(PARTS[(joined - 1) % PARTS.length], 1); world.spray(o.x, o.y - o.s * 0.5, o.cut.colors, 14, 1.1); }
  }
  const hit = f => people.filter(o => Math.abs(f.x - o.x) < o.s * o.cut.fx * 0.55 && f.y < o.y - o.h + 20 * u && f.y > o.y - o.h - o.s * o.cut.fy * 1.05).pop();
  const self = {
    done: false, join, size: () => people.length,
    down(f) { const o = hit(f); f.on = o; if (o) leap(o); else { world.splat(f.x, f.y, pick(['#ff4d4d', '#ff9a2e', '#ffe03a', '#57cf5c', '#3fa4ff', '#a05cf0']), 24 * u); audio.splat(); world.sing(1); people.forEach(q => { if (q.h < 4) q.vh = 260 * u; }); } },
    move(f) { const o = hit(f); if (o && o !== f.on) { f.on = o; leap(o, 0.7); } },
    up() {},
    help() { const o = people.find(q => !q.seen) || pick(people); if (o) leap(o); },
    update(dt) {
      t += dt; const beat = band.beat;
      if (t > 1 && state === 'come') { state = 'dance'; audio.tada(); }
      // Fireworks, and more of them the more are dancing.
      if (state === 'dance' && !world.quiet) world.pulse('rocket', Math.max(1.1, 3 - joined * 0.35), () => sparks.firework(rand(0.2, 0.8) * world.w, L.floor, rand(0.15, 0.85) * world.w, L.page.y0 + rand(20, 120) * u, pick(['ball', 'star', 'heart', 'rings', 'circle']), world.small * 0.3));
      if (state === 'dance' && t > LONG) { state = 'out'; out = 0; audio.whistle(); people.forEach((o, i) => world.after(i * 60, () => { o.vh = 520 * u; })); }
      for (const o of people) {
        const k = 1 - Math.exp(-4 * dt); o.s += (o.ts - o.s) * k;
        if (state === 'out') { o.x += dt * 390 * u * (o.row % 2 ? -1 : 1); if (o.h <= 0) o.vh = 330 * u; } else o.x += (o.tx - o.x) * k;
        o.y += (o.ty - o.y) * k; o.vh -= 2300 * u * dt; o.h = Math.max(0, o.h + o.vh * dt); if (o.h === 0 && o.vh < 0) o.vh = 0;
        if (o.spin) { const d = Math.sign(o.spin) * Math.min(Math.abs(o.spin), dt * 9); o.spin -= d; }
        o.a = Math.sin((beat + o.phase * 0.1) * 3.14159) * (world.quiet ? 0.05 : 0.17);
      }
      if (state === 'out') { out += dt; if (out > 2.6) { self.done = true; } if (out > 1.5) band.volume(0, 0.4); }
    },
    // Turning beams of light behind everybody.
    light(g) {
      const a = Math.min(1, t) * (state === 'out' ? Math.max(0, 1 - out) : 1) * (world.quiet ? 0.1 : 0.2 + 0.1 * Math.max(0, Math.cos(band.beat * 6.283))), x = world.w / 2, y = L.floor * 0.62, r = world.w + world.h;
      g.save(); g.globalAlpha = a; for (let i = 0; i < 12; i++) { const b = i / 12 * 6.283 + world.time * (world.quiet ? 0.08 : 0.35); g.fillStyle = BEAMS[i % 6]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); g.lineTo(x + Math.cos(b + 0.262) * r, y + Math.sin(b + 0.262) * r); g.fill(); } g.restore();
    },
    draw(g) {
      const beat = band.beat, squash = Math.abs(Math.sin(beat * 3.14159)) * (world.quiet ? 0.02 : 0.09);
      for (const o of people) drawCut(g, o.cut, o.x, o.y - o.h, o.s, { foot: true, rot: o.a + o.spin, sx: 1 + squash * 0.7, sy: 1 - squash, flip: state === 'out' ? o.row % 2 === 1 : Math.floor(beat / 4 + o.row) % 2 === 1, lift: 6 * u });
    },
    look: () => ({ state, size: people.length, joined, people: people.map(o => [o.x, o.y - o.h - o.s * o.cut.fy * 0.5]) }),
    stop() { band.halt(); band.silence(); band.volume(1, 0.2); for (const o of people) for (const c of new Set([o.cut.canvas, o.cut.little, o.cut.dark])) if (c.close) c.close(); people.length = 0; },
  };
  return self;
}
