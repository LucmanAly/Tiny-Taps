// What a finished face does on stage. Every act is moved by the child's finger
// and gets as big as the screen:
//   sling   pulled back on a rubber band it bounces off every wall and lands
//           flat on the glass of the screen
//   opera   it sings wherever a finger points, high at the top and low at the
//           bottom, until every light bulb bursts
//   sneeze  tickled with a feather it sneezes its own face off, and everything
//           comes back in the wrong place
//   feast   it eats whatever a finger throws, and then it has to burp
//   many    pumped up until it bursts into a crowd of little faces
//
// An act has update(dt), under(g), over(g), down/move/up(f), help() and `done`.

import { cycler, pick, randFloat as rand, shuffle } from '../../engine/rand.js';
import { RAINBOW } from '../../engine/sparks.js';
import { wholeFace } from './cast.js';
import { portrait, WIDE } from './face.js';
import { drawPart, feeling, KINDS, PART } from './parts.js';
import { createPen, INK } from './pen.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const TUNE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const pitch = (step, up = 0) => 185 * 2 ** ((TUNE[clamp(Math.round(step), 0, 10)] + up) / 12);

export const ACTS = ['sling', 'opera', 'sneeze', 'feast', 'many'];
export const nextAct = cycler(ACTS);

export function createAct(kind, world, api) { return MAKE[kind](world, api); }

// A white-gloved hand that shows what to do.
function hand(g, x, y, u, press = 0) {
  const p = createPen(g);
  g.save(); g.translate(x, y); g.scale(u * (1 - press * 0.12), u * (1 - press * 0.12)); g.rotate(-0.3);
  p.path('M-7 2 C-8 -4 7 -4 7 2 L8 24 C14 20 20 22 20 28 C28 26 32 32 31 38 L28 58 C26 68 6 70 0 62 L-16 42 C-22 34 -14 28 -7 36 Z', '#ffffff', INK, 3.4);
  p.stroke('M8 26 V36 M20 30 V38', INK, 2.6);
  g.restore();
}

/* ---------------- off the rubber band, onto the glass ---------------- */

function sling(world, { face, crowd, laugh }) {
  const { L, audio, fx, sparks } = world, home = { x: face.x, y: face.y, s: face.s }, { w, h, u, small } = L;
  const R = face.s * 78, wall = { l: R * 0.8, r: w - R * 0.8, t: L.pad.top + R * 0.9, b: Math.max(L.floor, h * 0.8) - R * 0.8 }, posts = [[w * 0.035, home.y - face.s * 40], [L.tall ? w * 0.965 : home.x * 2 - w * 0.035, home.y - face.s * 40]];
  // As close as the glass: bigger than the screen is wide.
  const near = Math.min(w / 122, h / (L.tall ? 235 : 190));
  let state = 'ready', t = 0, vx = 0, vy = 0, spin = 0, hits = 0, turns = 0, holder = null, creak = 0, idle = 0, from = null, squeak = 0;
  const go = next => { state = next; t = 0; };

  function launch(dx, dy) {
    const d = Math.hypot(dx, dy) || 1, speed = clamp(d * 9, 1150 * u, 2300 * u);
    vx = -dx / d * speed; vy = -dy / d * speed;
    if (Math.abs(vx) < speed * 0.25) vx = speed * 0.4 * (Math.random() < 0.5 ? -1 : 1);
    spin = Math.sign(vx) * rand(5, 9); hits = 0; holder = null;
    audio.twang(); audio.whoosh(); face.jelly(8); face.wide = 1; face.arms = 1;
    go('fly');
  }
  function bounce(x, y, nx, ny) {
    hits++; spin = -spin * 0.9 + rand(-2, 2);
    audio.spring(hits * 3); audio.thud(); world.shake(10); crowd.rock(1);
    face.jelly((nx ? -1 : 1) * 9);
    fx.stars(x, y, 9, 40 * u); fx.burst(x, y, RAINBOW[hits % 6], 34 * u, 10);
    if (hits % 2) face.laugh(0.5);
  }
  const act = {
    get done() { return turns >= 2 && state === 'ready' && t > 0.9; },
    get state() { return state; },
    down(f) {
      idle = 0;
      if (state === 'ready' && turns < 2) { holder = f; f.from = [f.x, f.y]; audio.pop(); face.knock(...face.toFace(f.x, f.y), 0, 0.3, 0.5); return true; }
      if (state === 'fly') { const dx = face.x - f.x, dy = face.y - f.y, d = Math.hypot(dx, dy) || 1; vx = dx / d * 1700 * u; vy = dy / d * 1700 * u; audio.boing(); fx.stars(f.x, f.y, 6, 30); return true; }
      if (state === 'glass') { face.knock(...face.toFace(f.x, f.y), rand(-1, 1), rand(-1, 1), 1); face.pop = 1.2; audio.squeak(); audio.raspberry(0.22); return true; }
      return false;
    },
    move(f) {
      if (f !== holder) return;
      const step = Math.floor(Math.hypot(f.x - f.from[0], f.y - f.from[1]) / (26 * u));
      if (step > creak) audio.strain(step * 2);
      creak = step;
    },
    up(f) {
      if (f !== holder) return;
      const dx = f.x - f.from[0], dy = f.y - f.from[1];
      creak = 0;
      if (Math.hypot(dx, dy) < 14) launch(rand(-0.5, 0.5), 1); else launch(dx, dy);
    },
    help() { if (state === 'ready' && !holder) { face.jelly(5); audio.spring(2); } },
    update(dt) {
      t += dt; idle += dt;
      if (state === 'ready') {
        const dx = holder ? holder.x - holder.from[0] : 0, dy = holder ? holder.y - holder.from[1] : 0, d = Math.hypot(dx, dy) || 1, k = 150 * u * (1 - Math.exp(-d / (190 * u))) / d, e = 1 - Math.exp(-(holder ? 26 : 12) * dt);
        face.x += (home.x + dx * k - face.x) * e; face.y += (home.y + dy * k - face.y) * e; face.rot += ((holder ? dx * k / small * 0.5 : 0) - face.rot) * e;
        face.wide = holder ? 0.5 + d / (260 * u) : 0; face.stretch = holder ? clamp(dy * k / (900 * u), -0.1, 0.24) : 0; face.arms += ((holder ? 1 : 0) - face.arms) * e;
        if (holder) face.pop = Math.max(face.pop, d / (200 * u));
        if (!holder && turns < 2 && idle > 7) { idle = 0; launch(rand(-0.6, 0.6), 1); }
      } else if (state === 'fly') {
        for (let left = dt; left > 0; left -= 0.012) {
          const q = Math.min(left, 0.012);
          vy += 700 * u * q; face.x += vx * q; face.y += vy * q;
          if (face.x < wall.l) { face.x = wall.l; vx = Math.abs(vx) * 0.96; bounce(0, face.y, 1, 0); } else if (face.x > wall.r) { face.x = wall.r; vx = -Math.abs(vx) * 0.96; bounce(w, face.y, 1, 0); }
          if (face.y < wall.t) { face.y = wall.t; vy = Math.abs(vy) * 0.9; bounce(face.x, L.pad.top, 0, 1); } else if (face.y > wall.b) { face.y = wall.b; vy = -Math.abs(vy) * 0.94 - 120 * u; bounce(face.x, wall.b + R * 0.8, 0, 1); }
        }
        face.rot += spin * dt; face.step += dt * 22; face.stretch = 0;
        if (hits >= 5 || t > 3) { from = { x: face.x, y: face.y, s: face.s, rot: ((face.rot % 6.283) + 9.425) % 6.283 - 3.1416 }; audio.plummet(0.34); go('zoom'); }
      } else if (state === 'zoom') {
        const k = Math.min(1, t / 0.3), e = k * k;
        face.x = mix(from.x, w / 2, e); face.y = mix(from.y, h * 0.42, e); face.s = mix(from.s, near, e); face.rot = mix(from.rot, from.rot * 0.05 + 0.08, e); face.limbs = 1 - e;
        if (k >= 1) {
          audio.splat(); audio.slap(); audio.boom(); world.shake(34);
          face.jelly(7); face.pop = 1.3; face.wide = 1.35; face.bulge = 0.8;
          fx.burst(w / 2, h * 0.42, '#ffffff', small * 0.3, 16); crowd.cheer(); go('glass');
        }
      } else if (state === 'glass') {
        face.glass = Math.min(1, t * 9); face.stretch = 0.12 + Math.sin(t * 3) * 0.02;
        if (t > 0.75) { face.y += (30 + t * 46) * u * dt; face.rot += Math.sin(t * 5) * 0.16 * dt; if ((squeak -= dt) < 0) { squeak = rand(0.22, 0.42); audio.squeak(); } }
        if (t > 1.1 && t - dt <= 1.1) laugh(face);
        if (t > 3) { from = { x: face.x, y: face.y, s: face.s, rot: face.rot }; face.wide = 0.8; face.bulge = 0; audio.unstick(); go('drop'); }
      } else if (state === 'drop') {
        const k = Math.min(1, t / 0.55), e = ease(k);
        face.glass = 1 - k; face.s = mix(from.s, home.s, e); face.x = mix(from.x, home.x, e); face.y = mix(from.y, home.y, k * k) - Math.sin(k * 3.1416) * h * 0.1; face.rot = mix(from.rot, 6.2832, e); face.limbs = e; face.stretch = 0;
        if (k >= 1) { face.rot = 0; face.wide = 0; face.arms = 0; face.dizzy = 1.6; face.jelly(9); audio.thud(); world.shake(8); turns++; idle = 0; if (turns >= 2) laugh(face); crowd.cheer(0.7); go('ready'); }
      }
    },
    under(g) {
      const band = state === 'ready' && turns < 2;
      for (const [i, [x, y]] of posts.entries()) {
        g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 15 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x, L.floor + 4 * u); g.stroke();
        g.strokeStyle = '#ffd54a'; g.lineWidth = 9 * u; g.stroke();
        g.fillStyle = '#f0453a'; g.strokeStyle = INK; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y, 11 * u, 0, 7); g.fill(); g.stroke();
        const q = i ? 1 : -1, wob = band ? 0 : Math.sin(world.time * 40) * Math.exp(-t * 4) * 40 * u, tx = band ? face.x + q * R * 0.8 : home.x, ty = band ? face.y + 24 * face.s : home.y + 20 * face.s + wob;
        g.strokeStyle = INK; g.lineWidth = 11 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke(); g.strokeStyle = '#ff6fa8'; g.lineWidth = 6 * u; g.stroke();
      }
    },
    // The theatre goes dim behind a face that comes this close.
    dim: () => state === 'zoom' ? Math.min(1, t / 0.3) : state === 'glass' ? 1 : state === 'drop' ? 1 - Math.min(1, t / 0.55) : 0,
    over(g) {
      if (state === 'glass' && t < 0.3) {
        // Smack!
        const k = t / 0.3; g.save(); g.translate(w / 2, h * 0.42); g.globalAlpha = 1 - k; g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineWidth = 11 * u * (1 - k) + 2;
        g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = near * (92 + (i % 2) * 14 + k * 60); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * (r + near * 34), Math.sin(a) * (r + near * 34)); } g.stroke(); g.restore();
      }
      if (state === 'ready' && turns < 2 && !holder && idle > 1.2) { const k = (idle * 0.7) % 1, d = ease(Math.min(1, k * 1.5)); hand(g, home.x + 26 * u, home.y + 40 * u + d * 130 * u, u * 1.15, k < 0.66 ? 1 : 0); }
      if (face.glass < 0.02) return;
      // Skin pressed on glass is paler, and warm breath mists it.
      g.save(); g.globalAlpha = face.glass; const [x, y] = [face.x, face.y], s = face.s;
      const mist = g.createRadialGradient(x, y + 78 * s, 5, x, y + 78 * s, 74 * s); mist.addColorStop(0, 'rgba(255, 255, 255, 0.55)'); mist.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = mist; g.fillRect(x - 80 * s, y, 160 * s, 160 * s);
      g.fillStyle = 'rgba(255, 255, 255, 0.3)';
      for (const [a, b, c, d] of [[0, -56, 40, 15], [-58, 22, 17, 24], [58, 22, 17, 24], [0, 11, 20, 12]]) { g.beginPath(); g.ellipse(x + a * s, y + b * s, c * s, d * s, 0, 0, 7); g.fill(); }
      g.restore();
    },
    look: () => ({ state, turns, hits }),
  };
  return act;
}

/* ---------------- the opera ---------------- */

function opera(world, { face, crowd, laugh, call }) {
  const { L, audio, fx, sparks } = world, { w, h, u, small } = L, up = face.head.voice.up, robot = !!face.head.voice.robot;
  const lamps = Array.from({ length: 7 }, (_, i) => { const k = (i + 0.5) / 7; return { x: w * (0.06 + k * 0.88), y: L.frames[0].y + L.frames[0].s * 0.5 + (16 + 60 * 4 * k * (1 - k) * 0.4) * u, on: 0, gone: 0, color: RAINBOW[i % 6] }; });
  const voices = new Map();
  let t = 0, sung = 0, idle = 0, high = 0, lead = 5, now = 5, loud = 0, notes = [], rings = [], own = null, ghost = null, last = -1, turn = 0, chorus = 1.5;
  const stepAt = y => clamp((1 - (y - L.pad.top - 40 * u) / (h - L.pad.top - 110 * u)) * 10, 0, 10);
  const mouthAt = () => face.toScreen(100, 158);

  function noteOut(step) {
    const [x, y] = mouthAt(), a = -1.571 + rand(-1, 1);
    if (notes.length < 26) notes.push({ x, y, vx: Math.cos(a) * rand(200, 520) * u, vy: Math.sin(a) * rand(220, 480) * u, t: 0, color: RAINBOW[Math.round(step) % 6], s: rand(1, 1.9), two: Math.random() < 0.4, rot: rand(-0.3, 0.3) });
  }
  // `f` is a finger, or the ghost that shows how it goes.
  function sound(f, voice, dt, real) {
    const step = stepAt(f.y);
    lead = step; loud = 1;
    voice.note(pitch(step, up * 0.5), clamp(f.x / w, 0, 1) * 0.7 + 0.3, 0.3 / Math.sqrt(Math.max(1, voices.size)));
    face.look = [f.x, f.y];
    if (Math.round(step) !== last) { last = Math.round(step); noteOut(step); noteOut(step); rings.push({ t: 0, color: RAINBOW[last % 6] }); face.jelly(real ? 1.6 : 0.8); }
    if (Math.random() < dt * 5) noteOut(step);
    sung += dt * (real ? 1 : 0.35);
  }
  const act = {
    get done() { return high && t > 3.1; },
    get state() { return high ? 'high' : 'sing'; },
    down(f) { idle = 0; if (!high && !voices.has(f)) { f.till = turn + 0.42; voices.set(f, audio.sing({ robot })); } return true; },
    move() {},
    // Even a short tap is a whole note.
    up(f) { f.gone = true; },
    help() { idle = Math.max(idle, 2.2); },
    stop() { for (const v of voices.values()) v.stop(); voices.clear(); if (own) own.stop(); own = null; },
    update(dt) {
      t += dt; loud = Math.max(0, loud - dt * 6); turn += dt;
      if (!high) {
        if (voices.size) { idle = 0; ghost = null; if (own) { own.stop(); own = null; } for (const [f, v] of voices) if (f.gone && turn > f.till) { v.stop(); voices.delete(f); } else sound(f, v, dt, true); }
        else if ((idle += dt) > 1.9) {
          // Nobody is singing along: it shows how, with a hand going up and down.
          const k = ((idle - 1.9) * 0.36) % 1;
          ghost = { x: w * (0.5 + 0.32 * Math.sin(k * 6.283)), y: h * (0.52 - 0.3 * Math.cos(k * 6.283)) };
          if (k < 0.86) { own = own || audio.sing({ robot }); sound(ghost, own, dt, false); }
        } else if (own) { own.stop(); own = null; ghost = null; }
        const on = Math.min(7, Math.floor(sung / 0.6));
        lamps.forEach((o, i) => { if (i < on && !o.lit) { o.lit = true; audio.bell(i); fx.stars(o.x, o.y, 6, 20); crowd.rock(0.8); } });
        if (loud && (chorus -= dt) < 0) { chorus = rand(1.4, 2.4); const o = pick(crowd.row); if (o) { crowd.jump(o); call(o.fan); } }
        if (on >= 7) { act.stop(); high = 1; t = 0; own = audio.sing({ robot }); face.look = null; ghost = null; world.shake(6); crowd.rock(1.5); }
      } else {
        // The last note of all goes higher than anybody can stand.
        if (own && t < 1.7) { lead = 6 + t * 4; loud = 1; own.note(pitch(6 + t * 2.4, up * 0.5) * (1 + t * 0.22), 1, 0.36); world.shake(2 + t * 5); if (Math.random() < dt * 16) noteOut(10); if (Math.random() < dt * 7) rings.push({ t: 0, color: pick(RAINBOW) }); }
        else if (own) { own.stop(); own = null; laugh(face); face.arms = 1; crowd.cheer(); }
        lamps.forEach((o, i) => { if (!o.gone && t > 0.75 + i * 0.14) { o.gone = 0.01; audio.glass(); sparks.burst(o.x, o.y, pick(['star', 'circle', 'heart', 'ball']), small * 0.3); world.shake(9); } });
      }
      lamps.forEach(o => { o.on += ((o.lit && !o.gone ? 1 : 0) - o.on) * (1 - Math.exp(-9 * dt)); if (o.gone) o.gone += dt; });
      now += (lead - now) * (1 - Math.exp(-13 * dt));
      const k = now / 10, sing = Math.max(loud, 0);
      face.stretch += ((sing ? mix(0.34, -0.34, k) + Math.sin(turn * 36) * 0.012 : 0) - face.stretch) * (1 - Math.exp(-12 * dt));
      face.wide = sing ? mix(1.0, 1.7, k) : 0; face.arms += ((sing ? k : 0) - face.arms) * (1 - Math.exp(-9 * dt)); face.rot += ((sing ? Math.sin(turn * 4.4) * 0.07 : 0) - face.rot) * (1 - Math.exp(-9 * dt)); face.step = sing ? turn * 7 : 0;
      for (const n of notes) { n.t += dt; n.vy -= 60 * u * dt; n.vx *= Math.exp(-0.9 * dt); n.x += (n.vx + Math.sin(n.t * 6) * 40 * u) * dt; n.y += n.vy * dt; }
      for (const r of rings) r.t += dt;
      notes = notes.filter(n => n.t < 1.9); rings = rings.filter(r => r.t < 0.6);
    },
    under(g) {
      const [x, y] = mouthAt();
      for (const r of rings) { const k = r.t / 0.6; g.globalAlpha = (1 - k) * 0.85; g.strokeStyle = r.color; g.lineWidth = 15 * u * (1 - k) + 2; g.beginPath(); g.arc(x, y - 20 * u, small * (0.3 + k * 0.6), 0, 7); g.stroke(); }
      g.globalAlpha = 1;
    },
    over(g) {
      const p = createPen(g);
      g.strokeStyle = INK; g.lineWidth = 3 * u; g.beginPath(); lamps.forEach((o, i) => g[i ? 'lineTo' : 'moveTo'](o.x, o.y - 14 * u)); g.stroke();
      for (const o of lamps) {
        if (o.gone) continue;
        const r = (15 + o.on * 5 + (o.lit ? Math.sin(turn * 20 + o.x) * 1.2 : 0)) * u;
        if (o.on > 0.05) { g.globalAlpha = 0.4 * o.on; g.fillStyle = o.color; g.beginPath(); g.arc(o.x, o.y + 6 * u, r * 2, 0, 7); g.fill(); g.globalAlpha = 1; }
        g.fillStyle = o.on > 0.3 ? o.color : 'rgba(255, 255, 255, 0.72)'; g.strokeStyle = INK; g.lineWidth = 2.8 * u; g.beginPath(); g.arc(o.x, o.y + 6 * u, r, 0, 7); g.fill(); g.stroke();
        g.fillStyle = '#6b5a8a'; g.beginPath(); g.rect(o.x - 6 * u, o.y - 16 * u, 12 * u, 9 * u); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, 0.85)'; g.beginPath(); g.arc(o.x - r * 0.36, o.y + 6 * u - r * 0.36, r * 0.2, 0, 7); g.fill();
      }
      for (const n of notes) {
        g.save(); g.globalAlpha = Math.min(1, (1.9 - n.t) * 2.4); g.translate(n.x, n.y); g.rotate(n.rot + Math.sin(n.t * 5) * 0.2); const s = n.s * u * Math.min(1, n.t * 8 + 0.2); g.scale(s, s);
        if (n.two) { p.stroke('M-2 8 V-20 L20 -26 V2', INK, 9); p.ell(-9, 9, 9, 7, n.color, INK, 3); p.ell(13, 3, 9, 7, n.color, INK, 3); p.stroke('M-2 8 V-20 L20 -26 V2', n.color, 4.6); } else { p.stroke('M8 8 V-22 Q12 -14 20 -12', INK, 9); p.ell(0, 9, 10, 8, n.color, INK, 3); p.stroke('M8 8 V-22 Q12 -14 20 -12', n.color, 4.6); }
        g.restore();
      }
      if (ghost) hand(g, ghost.x, ghost.y, u * 1.15, 1);
    },
    look: () => ({ state: act.state, sung, lit: lamps.filter(o => o.lit).length }),
  };
  return act;
}

/* ---------------- ah... ah... ---------------- */

function sneeze(world, { face, crowd, laugh, sample }) {
  const { L, audio, fx, sparks } = world, { w, h, u, small } = L, up = face.head.voice.up, home = { x: face.x, y: face.y, s: face.s };
  let state = 'tickle', t = 0, itch = 0, rubbed = 0, idle = 0, loose = [], drops = [], gusts = [], feather = { x: w * 0.8, y: h * 0.3, on: 0 }, wrong = new Map(), fixAt = 0;
  const go = next => { state = next; t = 0; idle = 0; };
  const ah = (step, len) => { const v = audio.sing({ robot: !!face.head.voice.robot }); v.note(pitch(2 + step * 1.4, up * 0.5), 1, 0.3); world.after(len * 1000, () => v.stop()); };

  function tickle(x, y) {
    if (state !== 'tickle') return;
    itch++; rubbed = 0;
    face.knock(...face.toFace(x, y), rand(-0.5, 0.5), rand(-0.5, 0.5), 0.6); face.chat(0.34);
    ah(itch, 0.22 + itch * 0.05); fx.stars(x, y, 5, 24);
    if (itch >= 5) { ah(8, 0.9); go('hold'); }
  }
  function choo() {
    if (!sample('baby-sneeze-', 2, face)) audio.raspberry(0.5);
    audio.raspberry(0.6); audio.boom(); world.shake(36);
    const [mx, my] = face.toScreen(100, 140);
    // The whole face goes: every part flies off and bounces around the theatre.
    loose = face.parts.map((p, i) => { const [x, y] = face.toScreen(p.x, p.y), a = i / face.parts.length * 6.283 + rand(-0.4, 0.4), v = rand(700, 1300) * u; return { p, part: PART.get(p.id), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 300 * u, rot: 0, spin: rand(-14, 14) }; });
    face.parts.forEach(p => { p.gone = true; });
    for (let i = 0; i < 22; i++) { const a = rand(0, 6.283), v = rand(300, 1100) * u; drops.push({ x: mx, y: my, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(5, 17) * u, t: 0, stop: rand(0.16, 0.5) }); }
    for (let i = 0; i < 14; i++) gusts.push({ a: i / 14 * 6.283 + rand(-0.1, 0.1), t: -rand(0, 0.12), k: rand(0.7, 1.2) });
    crowd.row.forEach(o => { o.rock = 1.4; crowd.jump(o, 1.25); });
    face.jelly(11); face.wide = 1.7; face.red = 0;
    go('blow');
  }
  function goHome(p) {
    const at = wrong.get(p);
    if (!at) return;
    wrong.delete(p); p.move = { x: p.x, y: p.y, to: at, t: 0 };
    audio.pluck(6 - wrong.size); p.react = 1;
  }
  const act = {
    get done() { return state === 'bow' && t > 1; },
    get state() { return state; },
    down(f) {
      idle = 0;
      if (state === 'tickle') { tickle(f.x, f.y); f.rub = [f.x, f.y]; return true; }
      if (state === 'mixed') {
        const hit = face.partAt(f.x, f.y), [a, b] = face.toFace(f.x, f.y);
        let best = hit && wrong.has(hit) ? hit : null;
        if (!best) for (const p of wrong.keys()) if (!best || Math.hypot(p.x - a, p.y - b) < Math.hypot(best.x - a, best.y - b)) best = p;
        if (best) { goHome(best); fx.stars(f.x, f.y, 6, 26); face.knock(a, b, rand(-0.4, 0.4), -0.5, 0.7); }
        return true;
      }
      if (state === 'blow') { for (const o of loose) { o.vx += rand(-600, 600) * u; o.vy -= 500 * u; } audio.boing(); return true; }
      return false;
    },
    move(f) { if (state !== 'tickle' || !f.rub) return; rubbed += Math.hypot(f.x - f.rub[0], f.y - f.rub[1]); f.rub = [f.x, f.y]; if (rubbed > 90 * u) tickle(f.x, f.y); },
    up() {},
    help() { if (state === 'tickle') { face.jelly(4); face.chat(0.3); audio.squeak(); } else if (state === 'mixed') for (const p of wrong.keys()) p.react = 0.7; },
    update(dt) {
      t += dt; idle += dt;
      const f = world.finger(), e = 1 - Math.exp(-15 * dt), [nx, ny] = face.toScreen(100, 128);
      if (state === 'tickle') {
        // With nobody there the feather tickles by itself, very slowly.
        const at = f || { x: nx + (60 + Math.cos(t * 3) * 40) * u, y: ny + Math.sin(t * 6) * 30 * u };
        feather.x += (at.x - feather.x) * e; feather.y += (at.y - feather.y) * e; feather.on = Math.min(1, feather.on + dt * 5);
        if (idle > 4.5) { idle = 2.6; tickle(nx, ny); }
      } else feather.on = Math.max(0, feather.on - dt * 4);
      const swell = state === 'tickle' ? itch / 5 : state === 'hold' ? 1.1 : 0;
      if (state === 'tickle' || state === 'hold') {
        const tremble = state === 'hold' ? Math.sin(t * 60) * 0.02 : 0;
        face.rot += (-0.2 * swell + tremble - face.rot) * e; face.stretch += (-0.14 * swell - face.stretch) * e; face.s = home.s * (1 + 0.16 * swell); face.red += (swell * 0.6 - face.red) * e; face.wide = state === 'hold' ? 1.3 : swell * 0.35;
        for (const p of face.parts) if (PART.get(p.id).kind === 'nose') p.big = 1 + swell * 0.9;
        if (state === 'hold') { world.pulse('hold', 0.09, () => audio.strain(8 + t * 12)); if (t > 1) choo(); }
      } else if (state === 'blow') {
        face.rot += ((t < 0.35 ? 0.3 : 0) - face.rot) * e; face.stretch += ((t < 0.35 ? 0.3 : 0) - face.stretch) * e; face.s = home.s * (1 + 0.42 * Math.max(0, 1 - t * 2.6)); if (t > 0.5) face.wide = 0;
        for (const o of loose) { o.vy += 900 * u * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.spin * dt; const r = 40 * u; if (o.x < r || o.x > w - r) { o.vx = (o.x < r ? 1 : -1) * Math.abs(o.vx) * 0.85; o.x = clamp(o.x, r, w - r); world.pulse('tock', 0.05, () => audio.boing()); } if (o.y < r || o.y > h - r) { o.vy = (o.y < r ? 1 : -1) * Math.abs(o.vy) * 0.8; o.y = clamp(o.y, r, h - r); world.pulse('tock', 0.05, () => audio.pop()); } }
        if (t > 1.7) {
          // They come back in a hurry, and nobody finds the right place.
          const spots = face.parts.map(p => ({ x: p.x, y: p.y })), order = [...spots.keys()], turned = order.map((_, i) => (i + 1 + (spots.length > 3 ? Math.floor(rand(0, 2)) : 0)) % spots.length);
          const used = new Set(turned).size === spots.length ? turned : order.map(i => (i + 1) % spots.length);
          loose.forEach((o, i) => { o.to = spots[used[i]]; o.x0 = o.x; o.y0 = o.y; o.home = spots[i]; });
          audio.whoosh(); go('return');
        }
      } else if (state === 'return') {
        for (const [i, o] of loose.entries()) {
          const k = clamp((t - i * 0.12) / 0.32, 0, 1), [x, y] = face.toScreen(o.to.x, o.to.y);
          o.x = mix(o.x0, x, ease(k)); o.y = mix(o.y0, y, ease(k)); o.rot *= Math.exp(-7 * dt);
          if (k >= 1 && !o.in) { o.in = true; o.p.gone = false; o.p.big = 1; Object.assign(o.p, { x: o.to.x, y: o.to.y, grow: 0.5, rot: rand(-0.5, 0.5) }); if (Math.hypot(o.to.x - o.home.x, o.to.y - o.home.y) > 4) wrong.set(o.p, o.home); else o.p.rot = 0; audio.slap(); face.knock(o.to.x, o.to.y, rand(-0.6, 0.6), 0.6, 0.9); }
        }
        if (loose.every(o => o.in)) { loose = []; laugh(face); face.laugh(1.2); crowd.cheer(); go('mixed'); }
      } else if (state === 'mixed') {
        if (idle > 5 && t > fixAt) { fixAt = t + 0.5; const [p] = wrong.keys(); if (p) goHome(p); }
        for (const p of face.parts) if (p.move) { const m = p.move; m.t += dt; const k = Math.min(1, m.t / 0.3), q = ease(k); p.x = mix(m.x, m.to.x, q); p.y = mix(m.y, m.to.y, q) - Math.sin(k * 3.1416) * 30; p.rot = (p.rot || 0) * (1 - k); if (k >= 1) { p.move = null; p.rot = 0; Object.assign(p, m.to); face.knock(p.x, p.y, 0, 0.5, 0.7); audio.pop(); } }
        if (!wrong.size && face.parts.every(p => !p.move)) { laugh(face); face.arms = 1; go('bow'); }
      }
      for (const d of drops) { d.t += dt; if (d.t < d.stop) { d.x += d.vx * dt; d.y += d.vy * dt; } else if (d.t > d.stop + 0.4) d.y += d.r * 3.4 * dt; }
      for (const q of gusts) q.t += dt;
      drops = drops.filter(d => d.t < 3.2); gusts = gusts.filter(q => q.t < 0.6);
    },
    under() {},
    over(g) {
      const [mx, my] = face.toScreen(100, 140);
      g.lineCap = 'round';
      for (const q of gusts) if (q.t > 0) { const k = q.t / 0.6, a = small * (0.2 + k * 1.1) * q.k, b = a + small * 0.3 * (1 - k); g.globalAlpha = 1 - k; g.strokeStyle = '#ffffff'; g.lineWidth = 9 * u * (1 - k) + 2; g.beginPath(); g.moveTo(mx + Math.cos(q.a) * a, my + Math.sin(q.a) * a); g.quadraticCurveTo(mx + Math.cos(q.a + 0.1) * (a + b) / 2, my + Math.sin(q.a + 0.1) * (a + b) / 2, mx + Math.cos(q.a) * b, my + Math.sin(q.a) * b); g.stroke(); }
      g.globalAlpha = 1;
      for (const o of loose) if (!o.in) drawPart(g, o.part, o.x, o.y, 120 * u * (o.part.w > 110 ? 1.3 : 1), feeling({ t: world.time, look: [Math.sin(o.rot), Math.cos(o.rot)], pop: o.part.kind === 'eyes' ? 0.5 : 0 }), o.rot);
      // Droplets on the glass.
      for (const d of drops) { g.globalAlpha = Math.min(1, (3.2 - d.t) * 1.4) * 0.8; g.fillStyle = '#d5f1ff'; g.strokeStyle = '#7cc4ea'; g.lineWidth = 2 * u; g.beginPath(); g.ellipse(d.x, d.y, d.r * 0.86, d.r * (d.t > d.stop + 0.4 ? 1.25 : 1), 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(d.x - d.r * 0.3, d.y - d.r * 0.36, d.r * 0.24, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      if (feather.on > 0) {
        const p = createPen(g);
        g.save(); g.globalAlpha = feather.on; g.translate(feather.x, feather.y); g.rotate(0.55 + Math.sin(world.time * 22) * 0.16); g.scale(u * 1.25, u * 1.25);
        p.path('M0 4 C-24 -20 -28 -70 4 -112 C30 -74 26 -22 0 4 Z', '#ff8fc4'); p.path('M4 -112 C16 -92 21 -70 18 -48 C8 -60 0 -84 4 -112 Z', '#ffd6ea', null, 0); p.stroke('M0 22 Q-3 -40 4 -98 M-1 -20 L-15 -34 M0 -44 L-14 -60 M0 -22 L15 -38 M1 -48 L14 -64', INK, 2.8);
        g.restore();
      }
    },
    look: () => ({ state, itch, wrong: [...wrong.keys()].map(p => face.toScreen(p.x, p.y)) }),
  };
  return act;
}

/* ---------------- everything goes in ---------------- */

const THINGS = [
  ['cake', a => a.jingle(), p => { p.path('M-34 -4 H34 V24 Q0 34 -34 24 Z', '#ffcf9a'); p.path('M-36 -6 Q0 -18 36 -6 V4 Q28 14 22 4 Q14 16 6 5 Q-4 17 -12 5 Q-20 15 -26 4 Q-32 12 -36 4 Z', '#ff8fc4'); p.stroke('M0 -12 V-26', '#3d9bf0', 6); p.path('M-6 -28 Q0 -46 6 -28 Q0 -20 -6 -28 Z', '#ffb53a', INK, 2.4); }],
  ['boot', a => a.squeak(), p => { p.path('M-18 -34 H10 V4 Q34 4 34 24 H-20 Q-22 0 -18 -34 Z', '#3d9bf0'); p.path('M-22 22 H36 V31 H-22 Z', '#2a5fc0'); p.stroke('M-17 -24 H10', '#ffffff', 4); }],
  ['trumpet', a => a.toot(), p => { p.path('M-34 -4 H10 Q24 -6 34 -24 V28 Q24 10 10 8 H-34 Q-40 2 -34 -4 Z', '#ffcf4a'); p.stroke('M-16 -4 V-18 M-6 -4 V-18 M4 -4 V-18', INK, 7); p.stroke('M-16 -18 V-20 M-6 -18 V-20 M4 -18 V-20', '#f0453a', 7); }],
  ['clock', a => a.ringRing(), p => { p.ell(-17, -25, 11, 9, '#ffcf4a'); p.ell(17, -25, 11, 9, '#ffcf4a'); p.stroke('M-18 24 L-24 32 M18 24 L24 32', INK, 7); p.ell(0, 0, 29, 29, '#f0453a'); p.ell(0, 0, 21, 21, '#ffffff', INK, 2.4); p.stroke('M0 0 V-13 M0 0 L9 6', INK, 4); }],
  ['duck', a => a.quack(), p => { p.path('M-30 4 C-34 26 24 32 32 8 C36 -4 26 -8 20 0 C10 4 6 2 6 -4 C10 -30 -26 -34 -24 -10 C-24 -6 -28 -2 -30 4 Z', '#ffd93c'); p.path('M-24 -14 L-40 -9 L-24 -4 Z', '#ff8c2e'); p.ell(-12, -15, 3.4, 3.8, INK, null, 0); p.stroke('M2 10 Q14 18 22 8', '#d99a12', 3.4); }],
  ['ball', a => a.boing(), p => { p.ell(0, 0, 30, 30, '#ffffff'); p.path('M0 -30 C20 -18 20 18 0 30 C-20 18 -20 -18 0 -30 Z', '#f0453a', INK, 2.6); p.path('M-30 0 C-28 -16 -20 -26 -10 -28 C-22 -12 -22 12 -10 28 C-20 26 -28 16 -30 0 Z', '#3d9bf0', INK, 2.6); p.path('M30 0 C28 -16 20 -26 10 -28 C22 -12 22 12 10 28 C20 26 28 16 30 0 Z', '#ffd54a', INK, 2.6); }],
  ['bell', a => a.bell(5), p => { p.ell(0, 25, 8, 8, '#f0453a'); p.path('M-28 22 Q-20 14 -19 -6 Q-17 -30 0 -30 Q17 -30 19 -6 Q20 14 28 22 Z', '#ffcf4a'); p.ell(0, -31, 6, 5, '#ffcf4a'); p.stroke('M-9 -14 Q-10 0 -13 10', '#fff3b8', 5); }],
  ['car', a => a.beepBeep(), p => { p.path('M-36 18 V4 Q-34 -4 -22 -5 L-12 -20 H12 L22 -5 Q36 -4 36 8 V18 Z', '#5fc25a'); p.path('M-9 -15 H-1 V-5 H-15 Z M4 -15 H10 L16 -5 H4 Z', '#d5f1ff', INK, 2.4); p.ell(-19, 19, 9, 9, '#4a4270'); p.ell(19, 19, 9, 9, '#4a4270'); p.ell(-19, 19, 3.6, 3.6, '#ffffff', null, 0); p.ell(19, 19, 3.6, 3.6, '#ffffff', null, 0); }],
];
function drawThing(g, [, , draw], x, y, size, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(size / 80, size / 80); draw(createPen(g)); g.restore(); }

function feast(world, { face, crowd, laugh }) {
  const { L, audio, fx, sparks } = world, { w, h, u, small } = L, home = { x: face.x, y: face.y, s: face.s }, menu = shuffle(THINGS), FULL = 7;
  let state = 'eat', t = 0, idle = 0, n = 0, eaten = [], fly = [], out = [], waves = [], chew = 0, turn = 0;
  const mouth = () => face.toScreen(100, 160), big = 96 * u, lips = face.parts.find(p => PART.get(p.id).kind === 'mouth');
  if (lips) lips.big = 1.28;
  const go = next => { state = next; t = 0; };
  function toss(x, y, held = null) {
    if (n >= FULL) return null;
    const o = { thing: menu[n % menu.length], x, y, x0: x, y0: y, t: 0, rot: rand(-0.4, 0.4), held, dur: 0.42 };
    n++; fly.push(o); audio.pop(); idle = 0;
    return o;
  }
  function gulp(o) {
    eaten.push(o.thing); chew = 0.75;
    const k = eaten.length;
    audio.chomp(); audio.glug(); face.knock(100, 150, 0, 0.6, 1); face.jelly(5);
    face.bulge = 0.25 + k / FULL * 0.9;
    fx.crumbs(...mouth(), pick(RAINBOW), 9); world.shake(4);
    // It can still be heard, down there.
    world.after(330, () => { if (state === 'eat') { o.thing[1](audio); face.chat(0.3); face.jelly(3); crowd.rock(0.6); } });
    if (k >= FULL) { world.after(750, () => go('full')); }
  }
  const act = {
    get done() { return state === 'burp' && t > 2.4; },
    get state() { return state; },
    down(f) { idle = 0; if (state === 'eat') { f.thing = toss(f.x, f.y, f); return true; } if (state === 'full') { face.knock(...face.toFace(f.x, f.y), 0, 0.5, 1); audio.squeak(); return true; } return false; },
    move() {},
    up(f) { if (f.thing) { f.thing.held = null; f.thing.x0 = f.thing.x; f.thing.y0 = f.thing.y; f.thing.t = 0; f.thing = null; } },
    help() { if (state === 'eat') { face.chat(0.5); audio.babble(); } },
    update(dt) {
      t += dt; idle += dt; turn += dt; chew = Math.max(0, chew - dt);
      const [mx, my] = mouth(), near = fly.some(o => Math.hypot(o.x - mx, o.y - my) < small * 0.75);
      if (state === 'eat') {
        face.wide = chew > 0.1 ? Math.abs(Math.sin(chew * 21)) * 0.7 : near ? 1.9 : 1.1 + Math.sin(turn * 5) * 0.16;
        face.look = fly.length ? [fly[0].x, fly[0].y] : null;
        const k = eaten.length / FULL; face.s += (home.s * (1 + k * 0.13) - face.s) * (1 - Math.exp(-7 * dt)); face.stretch = k * 0.1; face.arms = near ? 1 : 0;
        if (idle > 4) { idle = 2.4; toss(rand(0.1, 0.9) * w, -30); }
      } else if (state === 'full') {
        // Too much. It hiccups, and every hiccup is something it ate.
        face.wide = 0; face.red = Math.min(0.5, t * 0.4); face.stretch = 0.12 + Math.sin(t * 9) * 0.05; face.look = null; face.rot = Math.sin(t * 7) * 0.05; face.pop = Math.max(face.pop, 0.4 + 0.5 * Math.sin(t * 7));
        for (let i = 0; i < 3; i++) if (t > 0.35 + i * 0.5 && t - dt <= 0.35 + i * 0.5) { eaten[i * 2][1](audio); audio.pop(); face.jelly(10); face.chat(0.15); world.shake(5 + i * 3); }
        world.pulse('rumble', 0.4, () => audio.rumble());
        if (t > 1.95) {
          audio.bigBurp(); audio.burp(); audio.boom(); world.shake(40); face.wide = 2; face.bulge = 0; face.red = 0; face.arms = 1; face.jelly(-9);
          out = eaten.map((thing, i) => { const a = -1.571 + (i / (FULL - 1) - 0.5) * 2.2; return { thing, x: mx, y: my, vx: Math.cos(a) * rand(500, 780) * u, vy: Math.sin(a) * rand(1000, 1400) * Math.min(u, h / 800 * 1.1), rot: 0, spin: rand(-9, 9) }; });
          sparks.burst(mx, my, 'rings', small * 0.9, small * 0.016); sparks.burst(mx, my, 'ball', small * 0.7, small * 0.013); waves = [0, -0.12, -0.24, -0.36, -0.48, -0.6];
          fx.bubbles(mx, my, 22, 30 * u); crowd.row.forEach(o => { o.rock = 1.5; }); crowd.cheer(1.2);
          go('burp');
        }
      } else {
        if (t < 1.1) { face.wide = 2; if (Math.random() < dt * 4) sparks.burst(rand(0.1, 0.9) * w, rand(0.12, 0.4) * h, pick(['star', 'heart']), small * 0.22); } else face.wide = 0;
        if (t > 1.15 && t - dt <= 1.15) laugh(face);
        face.s += (home.s - face.s) * (1 - Math.exp(-6 * dt)); face.rot *= Math.exp(-6 * dt); face.stretch *= Math.exp(-6 * dt);
      }
      for (const o of fly) {
        if (o.held) { o.x += (o.held.x - o.x) * (1 - Math.exp(-28 * dt)); o.y += (o.held.y - o.y) * (1 - Math.exp(-28 * dt)); if ((o.t += dt) > 0.12 && Math.hypot(o.x - mx, o.y - my) < 60 * u) { o.in = true; } continue; }
        o.t += dt; const k = Math.min(1, o.t / o.dur); o.x = mix(o.x0, mx, k); o.y = mix(o.y0, my, k) - Math.sin(k * 3.1416) * Math.min(110 * u, h * 0.14); o.rot += dt * 9; o.in = k >= 1;
      }
      waves = waves.map(q => q + dt).filter(q => q < 0.9);
      fly.filter(o => o.in).forEach(gulp); fly = fly.filter(o => !o.in);
      for (const o of out) { o.vy += 1500 * u * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.spin * dt; if (o.x < big / 2 || o.x > w - big / 2) { o.vx *= -0.9; o.x = clamp(o.x, big / 2, w - big / 2); } if (o.y > h - big * 0.4 && o.vy > 0) { o.vy *= -0.6; o.y = h - big * 0.4; world.pulse('drop', 0.07, () => audio.boing()); } }
    },
    // A burp that can be seen: a rainbow rolls out over the whole theatre.
    under(g) {
      const [mx, my] = mouth();
      waves.forEach((q, i) => { if (q < 0) return; const k = q / 0.9; g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = RAINBOW[i]; g.lineWidth = 46 * u * (1 - k * 0.5); g.beginPath(); for (let a = 0; a <= 108; a++) { const b = a / 108 * 6.2832, r = small * (0.25 + k * 1.5) + Math.sin(b * 9 + i) * 9 * u; g.lineTo(mx + Math.cos(b) * r, my + Math.sin(b) * r); } g.stroke(); });
      g.globalAlpha = 1;
    },
    over(g) {
      const [mx, my] = mouth();
      for (const o of fly) { const k = o.held ? 1 : 1 - 0.45 * Math.min(1, o.t / o.dur); drawThing(g, o.thing, o.x, o.y, big * k, o.rot); }
      for (const o of out) drawThing(g, o.thing, o.x, o.y, big, o.rot);
      if (state === 'eat' && !fly.length && idle > 1.3 && eaten.length < 2) { const k = (idle * 0.8) % 1; hand(g, w * 0.7, mix(h * 0.72, h * 0.7, k), u * 1.15, k < 0.5 ? 1 : 0); g.globalAlpha = 0.6; drawThing(g, menu[n % menu.length], mix(w * 0.7, mx, ease(k)), mix(h * 0.7, my, ease(k)) - Math.sin(k * 3.1416) * 90 * u, big * 0.8, k * 3); g.globalAlpha = 1; }
    },
    look: () => ({ state, eaten: eaten.length }),
  };
  return act;
}

/* ---------------- one becomes many ---------------- */

function many(world, { face, crowd, laugh }) {
  const { L, audio, fx, sparks } = world, { w, h, u, small } = L, home = { x: face.x, y: face.y, s: face.s }, COUNT = 15, size = small * 0.39, up = face.head.voice.up;
  let state = 'pump', t = 0, idle = 0, blown = 0, grown = 1, little = [], made = [], sangAt = 0;
  const go = next => { state = next; t = 0; idle = 0; };
  const top = Math.min(1.5, Math.min(w / (150 * home.s), h / (250 * home.s)));
  function pump(x, y) {
    blown++; idle = 0;
    audio.strain(blown * 2); audio.puff(blown); face.jelly(8); face.pop = Math.max(face.pop, blown / 6); fx.stars(x, y, 6, 30); crowd.rock(0.6);
    if (blown >= 7) go('burst');
  }
  function bang() {
    audio.boom(); audio.pop(); audio.tada(); world.shake(40);
    const { x, y } = face;
    sparks.burst(x, y, 'star', small * 0.6, small * 0.017); sparks.burst(x, y, 'rings', small * 0.95, small * 0.017); sparks.burst(x, y, 'ball', small * 0.8, small * 0.013);
    fx.burst(x, y, face.head.skin, small * 0.35, 18); sparks.smoke(x, y, 12, { spread: 0.9, size: small * 0.13 });
    face.alpha = 0;
    little = made.map((pic, i) => { const a = i / made.length * 6.283, v = rand(500, 1000) * u; return { pic, x: x + Math.cos(a) * 40, y: y + Math.sin(a) * 40, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 500 * u, rot: 0, spin: rand(-6, 6), k: rand(0.82, 1.12), step: i % 11, hit: 0, sq: 0 }; });
    crowd.cheer(1.2); go('play');
  }
  function sing(o) {
    o.hit++; o.sq = 1; o.vy = -rand(850, 1150) * u; o.spin = rand(-12, 12); o.vx += rand(-200, 200) * u;
    const v = audio.sing({ robot: o.hit % 3 === 2 }); v.note(pitch(o.step, rand(-3, 7)), rand(0.3, 1), 0.3); world.after(260, () => v.stop());
    fx.burst(o.x, o.y, RAINBOW[o.step % 6], 30 * u, 9); fx.stars(o.x, o.y, 5, 30 * u);
    if (o.hit === 1 && little.every(q => q.hit)) world.after(500, () => { if (state === 'play') go('gather'); });
  }
  const act = {
    get done() { return state === 'back' && t > 1.1; },
    get state() { return state; },
    down(f) {
      idle = 0;
      if (state === 'pump') { pump(f.x, f.y); return true; }
      if (state === 'play') {
        let best = null; for (const o of little) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < size * 0.72 && (!best || d < Math.hypot(best.x - f.x, best.y - f.y))) best = o; }
        if (best) sing(best); else { audio.boing(); for (const o of little) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < small * 0.6) { o.vy -= 700 * u * (1 - d / small); o.vx += (o.x - f.x) * 4; } } fx.burst(f.x, f.y, pick(RAINBOW), 24 * u, 8); }
        return true;
      }
      return state !== 'back';
    },
    move(f) { if (state === 'play' && world.time - sangAt > 0.12) { const o = little.find(q => q.sq < 0.2 && Math.hypot(q.x - f.x, q.y - f.y) < size * 0.45); if (o) { sangAt = world.time; sing(o); } } },
    up() {},
    help() { if (state === 'pump') { face.jelly(5); audio.puff(2); } },
    update(dt) {
      t += dt; idle += dt;
      // The little ones are painted one by one while it is pumped up.
      if (made.length < COUNT) { const i = made.length, one = portrait(world, i % 4 === 0 ? face.save() : wholeFace(['eyes', 'nose', 'mouth', KINDS[3 + i % 2]]), size * Math.min(world.dpr, 1.5)); made.push({ art: one }); if (window.createImageBitmap) createImageBitmap(one).then(b => { made[i].art = b; }, () => {}); }
      if (state === 'pump') {
        const want = 1 + (top - 1) * blown / 7;
        grown += (want - grown) * (1 - Math.exp(-14 * dt)); face.s = home.s * grown; face.bulge = blown / 7; face.limbs = 1 - blown / 14; face.wide = blown / 14; face.y = home.y - (grown - 1) * 20 * home.s; face.x += ((L.tall ? w / 2 : home.x) - face.x) * (1 - Math.exp(-4 * dt));
        if (idle > 3) { idle = 1.6; pump(face.x, face.y); }
      } else if (state === 'burst') {
        face.s = home.s * (top + t * 0.16); face.rot = Math.sin(t * 60) * 0.03; face.pop = 1; face.red = t; world.pulse('tight', 0.07, () => audio.strain(12 + t * 14));
        if (t > 0.7) bang();
      } else if (state === 'play' || state === 'gather') {
        const floor = h - L.pad.bottom - size * 0.42;
        for (const o of little) {
          o.sq = Math.max(0, o.sq - dt * 2.4);
          if (state === 'gather') { const k = 1 - Math.exp(-(3 + t * 9) * dt); o.x += (home.x - o.x) * k + Math.cos(t * 11 + o.step) * 260 * u * dt; o.y += (home.y - o.y) * k + Math.sin(t * 11 + o.step) * 260 * u * dt; o.rot += 9 * dt; continue; }
          o.vy += 1500 * u * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.spin * dt;
          if (o.x < size * 0.36 || o.x > w - size * 0.36) { o.vx = (o.x < w / 2 ? 1 : -1) * Math.abs(o.vx) * 0.8; o.x = clamp(o.x, size * 0.36, w - size * 0.36); }
          if (o.y < L.pad.top + size * 0.3 && o.vy < 0) o.vy *= -0.4;
          if (o.y > floor) { o.y = floor; o.vy = -rand(620, 1280) * Math.min(u, h / 800 * 1.05); o.vx += rand(-160, 160) * u; o.spin = -o.rot * 3; o.sq = Math.max(o.sq, 0.5); world.pulse('hop', 0.11, () => audio.pluck(o.step)); }
          o.spin -= o.rot * 6 * dt;
        }
        if (state === 'play' && (t > 11 || idle > 5)) go('gather');
        if (state === 'gather') { world.pulse('swirl', 0.3, () => audio.whoosh()); if (t > 0.9) { little = []; made.forEach(o => { if (o.art.close) o.art.close(); }); Object.assign(face, { ...home, alpha: 1, bulge: 0, limbs: 1, wide: 0, red: 0, rot: 0, arms: 1, pop: 0 }); face.jelly(12); audio.boing(); audio.sparkle(); fx.stars(home.x, home.y, 22, small * 0.4); world.shake(12); go('back'); world.after(200, () => laugh(face)); } }
      }
    },
    under() {},
    over(g) {
      for (const o of little) { const s = size * o.k * (state === 'gather' ? Math.max(0.2, 1 - t * 0.8) : 1), q = Math.sin(o.sq * 9) * o.sq * 0.25; g.save(); g.translate(o.x, o.y); g.rotate(o.rot); g.scale(1 + q, 1 - q); g.drawImage(o.pic.art, -s * WIDE / 2, -s * 0.52, s * WIDE, s); g.restore(); }
      if (state === 'pump' && idle > 1.1 && blown < 3) hand(g, home.x + 20 * u, home.y + 60 * u, u * 1.2, (idle * 1.6) % 1 < 0.5 ? 1 : 0);
    },
    look: () => ({ state, blown, little: little.map(o => [Math.round(o.x), Math.round(o.y)]) }),
  };
  return act;
}

const MAKE = { sling, opera, sneeze, feast, many };
