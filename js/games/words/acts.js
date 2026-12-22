// What a word does when it comes to life. Its balloons pop, it swells until it
// fills the screen, its name is said, and then the thing does what that thing
// does: a lion roars everything away, a car races past, an apple gets eaten,
// it rains stars, the sea comes in with the whale.
//
// createAct(world, name, picture, from, crowd) returns { update, draw, tap,
// pose, over }. `pose` is where the star of the show ended up, so that it can
// jump from there into the dragon.

import { drawFace } from '../../engine/face.js';
import { RAINBOW } from '../../engine/sparks.js';
import { pick, randFloat as rand } from '../../engine/rand.js';
import { put } from '../../engine/cutouts.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const seg = (a, from, to) => clamp((a - from) / (to - from), 0, 1);
const TAU = Math.PI * 2;

export const INTRO = 0.78;            // its name is said before anything else happens
const FACE = {                        // where the nose is, for the ones that bump into the glass
  kitten: [0.36, 0.38], puppy: [0.32, 0.32], panda: [0.42, 0.34], fox: [0.32, 0.36], koala: [0.43, 0.4], piglet: [0.32, 0.36], octopus: [0.5, 0.34],
  jellyfish: [0.42, 0.24], frog: [0.36, 0.3], hippo: [0.3, 0.38],
};
const FLESH = { apple: '#fff3c9', banana: '#fff6cf' };
const NOZZLE = { whale: [0.32, 0.24], elephant: [0.05, 0.13] };

export function createAct(world, name, pic, from, crowd) {
  const { w, h, L, audio, fx, sparks, small } = world, { card, box } = pic, S = L.giant, floor = L.rail + 4 * L.u;
  const mid = { x: w / 2, y: L.tall ? h * 0.44 : h * 0.46 };
  const me = { x: from.x, y: from.y, s: from.s, rot: 0, sx: 1, sy: 1, flip: false, foot: false, hide: false };
  const looksRight = card.id === 'sparrow';
  let t = 0, crew = [], beats = 0, extra = 0, trail = [], drops = [], rings = [], water = 0, wave = 0;
  const less = n => world.quiet ? Math.ceil(n * 0.5) : n;
  const face = dir => { me.flip = (dir > 0) !== looksRight; };
  const voice = () => world.voiceOf(card);
  // True once, when the clock passes `at`.
  let was = -1;
  const at = (a, when) => was < when && a >= when;
  // Runs fn at a steady beat between two times.
  const every = (a, gap, a0, a1) => a >= a0 && a < a1 && Math.floor((a - a0) / gap) !== Math.floor((was - a0) / gap);
  const thump = (power = 1) => { world.shake(16 * power); audio.thud(); if (power > 0.9) audio.boom(); fx.crumbs(me.x, Math.min(floor, h - 8), '#d8b98a', 12); sparks.smoke(me.x, floor, 5, { spread: 0.7, size: small * 0.07, tint: 'dust', ttl: 0.8 }); };
  const rest = (k = 1) => { me.x = mix(me.x, mid.x, k); me.y = mix(me.y, mid.y, k); me.s = mix(me.s, S, k); me.rot = mix(me.rot, 0, k); me.sx = mix(me.sx, 1, k); me.sy = mix(me.sy, 1, k); };
  const add = o => { if (crew.length < 60) crew.push({ art: pic.little, box, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, s: small * 0.24, fall: 0, floor, spring: 0, ttl: 9, age: 0, flip: false, front: false, hop: 0, ...o }); };
  const friend = o => { const f = pick(crowd); if (f) add({ art: f.little, box: f.box, who: f.card, ...o }); };

  /* ---- the sea, for everybody who swims ---- */

  function sea(a, level, from0, to0) {
    water = level * (a < to0 ? back(seg(a, from0, from0 + 0.5)) : 1 - ease(seg(a, to0, to0 + 0.55)));
    if (at(a, from0)) { audio.whoosh(); audio.splash(); }
    if (water > 0.1 && Math.random() < 0.3) fx.bubbles(rand(0, w), rand(h * (1 - water) + 40, h), 1, 12);
  }
  const surface = () => h * (1 - water);
  function drawSea(g, front) {
    if (water <= 0.01) return;
    const y0 = surface(), amp = (9 + wave * 34) * L.u;
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w + 12; x += 12) g.lineTo(x, y0 + Math.sin(x / (62 * L.u) + t * 4 + (front ? 0 : 1.8)) * amp + Math.sin(x / (29 * L.u) - t * 3) * amp * 0.35 - (front ? 0 : amp));
    g.lineTo(w, h); g.closePath();
    g.fillStyle = front ? 'rgba(60, 160, 235, 0.62)' : '#7fd0f8';
    g.fill();
    if (front) { g.strokeStyle = 'rgba(255, 255, 255, 0.85)'; g.lineWidth = 5 * L.u; g.stroke(); }
  }
  // One leap out of the water, from x0 to x1.
  function leap(a, a0, len, x0, x1, high, size) {
    const k = seg(a, a0, a0 + len);
    if (k <= 0 || k >= 1) return k > 0;
    const y = p => mix(h * 1.06, high, Math.sin(p * Math.PI));
    me.x = mix(x0, x1, k); me.y = y(k); me.s = S * size;
    face(x1 - x0);
    const slope = Math.atan2(y(k + 0.02) - y(k), (x1 - x0) * 0.02);
    me.rot = x1 > x0 ? slope : slope - Math.PI;
    if (me.rot < -Math.PI) me.rot += TAU;
    const wet = me.y > surface();
    if (wet !== me.wet) { me.wet = wet; audio.splash(); fx.splash(me.x, surface(), 22, 1.5); world.shake(6); }
    return true;
  }

  /* ---- the acts: each one is told how long it has been going on ---- */

  const ACTS = {
    // Draws breath and blows everything off the screen.
    roar: { end: 2.9, step(a) {
      const turn = a < 1.45 ? 0 : 1.45, p = a - turn, breath = ease(seg(p, 0, 0.34)), power = turn ? 1.25 : 1;
      if (at(a, 0) || at(a, 1.45)) audio.whoosh();
      if (at(a, 0.36) || at(a, 1.81) || extra) {
        if (!voice() || turn) audio.roar(1.1);
        world.shake(26 * power); beats = a; extra = 0;
        for (let i = 0; i < less(9); i++) friend({ x: me.x + rand(-0.2, 0.2) * S, y: me.y + rand(-0.2, 0.3) * S, vx: pick([-1, 1]) * rand(0.9, 2.1) * w, vy: rand(-1.1, 0.4) * h * 0.7, vr: rand(-12, 12), s: small * rand(0.18, 0.32), fall: h * 0.4, floor: 1e4, ttl: 1.6, front: Math.random() < 0.4 });
      }
      const loud = p > 0.36 || extra || beats ? Math.exp(-Math.max(0, a - beats - 0.62) * 6) * (a >= beats && beats ? 1 : 0) : 0, hold = loud < 0.3 ? breath : 0;
      me.s = S * (1 + (p < 0.36 ? -hold * 0.14 : 0.26 * power * loud));
      me.sy = 1 + (p < 0.36 ? hold * 0.12 : 0); me.sx = 1 - (p < 0.36 ? hold * 0.08 : 0);
      me.rot = loud * Math.sin(a * 60) * 0.035;
      if (loud > 0.4 && every(a, 0.09, 0.36, 9)) { rings.push({ x: me.x - S * 0.12, y: me.y - S * 0.18, r: S * 0.2, t: 0, color: pick(RAINBOW), under: 1 }); fx.crumbs(me.x + rand(-1, 1) * S * 0.5, me.y + rand(-1, 1) * S * 0.4, pick(['#8fce74', '#ffd45e', '#ffb0c0']), 5); }
    }, tap() { extra = 1; } },

    // Off it runs, and the whole herd comes past.
    stampede: { end: 3.7, step(a) {
      const out = seg(a, 0, 0.5);
      if (at(a, 0)) { voice() || audio.greet(); audio.whoosh(); }
      if (a < 0.5) { face(-1); me.x = mid.x - out * out * (w * 0.5 + S * 0.7); me.y = mid.y - Math.abs(Math.sin(a * 16)) * 22; me.rot = Math.sin(a * 16) * 0.08; }
      if (every(a, 0.075, 0.5, 2.3)) { const deep = Math.random(); add({ x: w + small * 0.35, y: mix(h * 0.42, floor + 8, deep), floor: 1e4, vx: -small * mix(1.5, 2.9, deep), s: small * mix(0.24, 0.62, deep), art: deep > 0.5 ? pic.big : pic.little, hop: rand(9, 13), flip: looksRight, front: deep > 0.5, ttl: 3 }); }
      if (every(a, 0.11, 0.5, 2.9)) { audio.thud(); world.shake(5); sparks.smoke(rand(0, w), floor, 2, { spread: 0.3, size: small * 0.06, tint: 'dust', ttl: 0.7 }); }
      if (at(a, 1.2) || at(a, 2)) voice();
      if (a >= 0.5) { const k = seg(a, 2.5, 3.2); me.hide = a < 2.5; me.x = mix(w + S * 0.6, mid.x, back(k)); me.y = mid.y - Math.abs(Math.sin(a * 15)) * 26 * (1 - k); me.rot = 0; }
    }, tap(x, y) { audio.thud(); add({ x: w + 60, y, floor: 1e4, vx: -small * 2.6, s: small * 0.5, art: pic.big, hop: 12, flip: looksRight, front: true, ttl: 3 }); } },

    // Huge hops from side to side, with little ones jumping out of every landing.
    hop: { end: 3.1, step(a) {
      const spots = [0.5, 0.2, 0.78, 0.35, 0.66, 0.5], n = Math.min(5, Math.floor(a / 0.5)), k = clamp(a / 0.5 - n, 0, 1);
      me.foot = true; me.s = S * 0.82;
      const x0 = w * spots[n], x1 = w * spots[Math.min(5, n + 1)], up = Math.sin(k * Math.PI);
      me.x = mix(x0, x1, k); me.y = floor - up * h * (L.tall ? 0.42 : 0.3); face(x1 - x0 || -1);
      const squash = Math.max(0, 1 - Math.min(k, 1 - k) * 9);
      me.sx = 1 + squash * 0.2; me.sy = 1 - squash * 0.24; me.rot = (x1 - x0) / w * (k - 0.5) * 0.9;
      if (n !== beats) { beats = n; thump(0.8); audio.spring(n); for (let i = 0; i < 3; i++) add({ x: me.x, y: floor - 20, vx: rand(-0.9, 0.9) * small, vy: -h * rand(0.7, 1.15), fall: h * 2.1, spring: 0.72, foot: true, s: small * rand(0.16, 0.3), ttl: 3 }); }
      if (at(a, 0.1) || at(a, 1.6)) voice();
      if (a > 2.7) { me.y = floor; me.sx = me.sy = 1; }
    }, tap(x) { audio.spring(3); add({ x, y: floor - 20, vx: rand(-0.4, 0.4) * small, vy: -h * 1.3, fall: h * 2.1, spring: 0.74, foot: true, s: small * 0.34, ttl: 3, front: true }); } },

    // Away over the fair, once around the loop, and right past your nose.
    fly: { end: 3.4, step(a) {
      const jet = card.id === 'airplane';
      let to = null;
      if (at(a, 0) || at(a, 1.85)) { jet ? audio.jet() : voice() || audio.chirp(); audio.whoosh(); }
      if (a < 0.55) { const k = a / 0.55; face(-1); to = [mix(mid.x, -S * 0.5, k * k), mix(mid.y, h * 0.16, k), mix(1, 0.6, k), 0.3 * k]; }
      else if (a < 1.85) {
        // A little one, far away, with a loop in the middle.
        const k = (a - 0.55) / 1.3, turn = seg(k, 0.26, 0.76), r = small * 0.23;
        face(1);
        to = [mix(-60, w + 60, k < 0.26 ? k / 0.52 : k > 0.76 ? 0.5 + (k - 0.76) / 0.48 : 0.5) + Math.sin(turn * TAU) * r, h * 0.36 + (Math.cos(turn * TAU) - 1) * r + Math.sin(k * 9) * 8, 0.44, -turn * TAU - 0.12];
      } else if (a < 2.6) { const k = (a - 1.85) / 0.75; face(-1); to = [mix(w + S * 0.8, -S * 0.8, k), mix(h * 0.3, h * 0.56, k), 1.75, -0.16]; if (at(a, 2.1)) world.shake(18); }
      else { const k = back(seg(a, 2.6, 3.15)); face(-1); to = [mix(w + S * 0.5, mid.x, k), mix(h * 0.2, mid.y, k), 1, 0]; }
      me.x = to[0]; me.y = to[1]; me.s = S * to[2]; me.rot = to[3];
      if (!jet) me.sy = 1 + Math.sin(a * 24) * 0.09;
      if (a > 0.55 && a < 2.6) trail.push([me.x, me.y, me.s]);
      if (a > 2.3) trail.splice(0, 3);
      if (at(a, 1.84)) trail = [];
      if (Math.random() < 0.3 && me.x > 0 && me.x < w) fx.stars(me.x, me.y, 1, me.s * 0.2);
    } },

    // The sea comes in; it leaps right over the fair and lands on its tummy.
    swim: { end: 3.9, step(a) {
      sea(a, 0.42, 0, 3.05);
      const low = h * 1.2;
      me.hide = false;
      if (a < 0.35) { me.y = mix(mid.y, low, ease(a / 0.35)); }
      else if (leap(a, 0.45, 0.95, w * 1.15, -w * 0.12, h * 0.3, 0.8)) { /* over */ }
      if (a > 1.4 && leap(a, 1.45, 0.95, -w * 0.15, w * 1.12, h * 0.24, 0.9)) { /* and back */ }
      if (a > 2.4) {
        const k = seg(a, 2.4, 2.95);
        face(-1); me.x = mid.x; me.s = S; me.rot = 0; me.y = k < 1 ? mix(-S * 0.6, surface(), k * k) : mix(surface(), mid.y, back(seg(a, 3.1, 3.7)));
        if (at(a, 2.95)) { audio.splash(); audio.boom(); world.shake(24); wave = 1; for (let i = 0; i < 5; i++) fx.splash(w * (i + 0.5) / 5, surface(), 14, 1.7); }
      }
      wave *= 0.96;
      if (at(a, 0.4) || at(a, 1.5)) { voice() || audio.glug(); }
      if (every(a, 0.3, 0.6, 2.4)) add({ x: w + 40, y: rand(h * 0.68, h * 0.92), floor: 1e4, vx: -small * rand(0.7, 1.1), s: small * rand(0.14, 0.24), wag: 1, flip: looksRight, ttl: 3 });
    }, tap(x, y) { audio.splash(); fx.splash(x, y, 18, 1.2); wave = Math.min(1, wave + 0.4); } },

    // A boat needs water, and the bigger the waves the better.
    sail: { end: 3.9, step(a) {
      sea(a, 0.5, 0, 3.2);
      wave = a < 1.6 ? seg(a, 0.6, 1.6) : a < 2.9 ? 1 : wave * 0.95;
      const x = a < 0.5 ? mid.x : mid.x + Math.sin((a - 0.5) * 2.5) * w * 0.32, y0 = surface(), amp = (9 + wave * 34) * L.u;
      me.foot = true; me.x = x; me.s = S * 0.8; face(Math.cos((a - 0.5) * 2.5) * (a > 0.5 ? -1 : 1));
      const lift = Math.sin(x / (62 * L.u) + t * 4) * amp;
      me.y = Math.min(floor, y0 + lift + S * 0.17); me.rot = Math.sin(t * 4) * (0.05 + wave * 0.2);
      if (at(a, 0.15) || at(a, 2.4)) audio.foghorn();
      if (at(a, 1.2)) audio.toot();
      if (every(a, 0.34, 0.6, 3)) { fx.splash(x + rand(-1, 1) * S * 0.4, y0, 9, 1.1); audio.splash(); world.shake(5); }
      if (every(a, 0.5, 0.7, 2.8)) friend({ x: rand(0.1, 0.9) * w, y: h + 20, vy: -h * rand(1, 1.3), vx: rand(-0.3, 0.3) * small, fall: h * 1.5, vr: rand(-4, 4), ttl: 2.4, floor: 1e4 });
    }, tap(x, y) { audio.splash(); fx.splash(x, y, 18, 1.2); } },

    // Eats the picture itself, bite by bite, and has to burp.
    munch: { end: 3.7, step(a) {
      const eats = [[0.05, 0.12], [0.95, 0.2], [0.02, 0.5], [0.98, 0.62], [0.12, 0.9], [0.62, 0.02], [0.8, 0.95], [0.4, 1]], gap = 0.27, n = Math.floor((a - 0.15) / gap);
      if (at(a, 0)) voice() || audio.greet();
      if (n >= 0 && n < eats.length) {
        const [fx0, fy0] = eats[n], k = (a - 0.15) / gap - n, p = n ? eats[n - 1] : [0.5, 0.45];
        me.x = mix(p[0], fx0, ease(Math.min(1, k * 1.6))) * w; me.y = mix(p[1], fy0, ease(Math.min(1, k * 1.6))) * h; me.s = S * 0.86;
        face(fx0 - p[0] || -1); me.rot = Math.sin(k * Math.PI) * (me.flip ? -0.3 : 0.3); me.sy = 1 + Math.sin(k * TAU * 1.5) * 0.12;
        if (k > 0.55 && beats <= n) { beats = n + 1; bite(fx0 * w, fy0 * h, small * rand(0.36, 0.46)); }
      } else if (n >= eats.length) {
        rest(0.16); face(-1);
        const full = seg(a, 2.35, 2.8) * (1 - seg(a, 2.92, 3));
        me.sx = 1 + full * 0.22; me.sy = 1 + full * 0.06;
        if (at(a, 2.92)) { audio.burp(); world.shake(18); fx.bubbles(me.x - S * 0.2, me.y - S * 0.1, 9, 18); rings.push({ x: me.x - S * 0.15, y: me.y - S * 0.1, r: 20, t: 0, color: '#c7f5b0' }); drops.forEach(d => { d.gone = 1; }); audio.pop(); audio.whoosh(); }
      }
      for (const d of drops) d.k = d.gone ? Math.max(0, d.k - 0.09) : Math.min(1, d.k + 0.22);
    }, tap(x, y) { if (t < INTRO + 2.6) bite(x, y, small * 0.2); } },

    // Runs right into the glass and slides down it.
    squash: { end: 3.2, step(a) {
      const go = p => { me.nose = FACE[card.id] || [0.4, 0.34]; me.s = S * mix(1, 1.95, p); };
      me.nose = null;
      for (const [a0, len] of [[0.1, 1.3], [1.55, 1.25]]) {
        const p = a - a0;
        if (p < 0 || p > len) continue;
        const rush = ease(seg(p, 0, 0.16)), off = ease(seg(p, len - 0.25, len)), stuck = rush * (1 - off), slide = seg(p, 0.2, len - 0.25);
        go(stuck);
        me.x = mid.x; me.y = mid.y + slide * h * 0.16 * (1 - off);
        me.sx = 1 + stuck * 0.13 + Math.sin(p * 30) * 0.02 * stuck; me.sy = 1 - stuck * 0.1;
        me.rot = Math.sin(slide * 7) * 0.05 * stuck;
        me.fog = stuck;
        if (at(a, a0 + 0.13)) { world.shake(20); audio.splat(); audio.squeak(); fx.stars(me.x, me.y, 10, S * 0.6); voice() || audio.giggle(); }
        if (at(a, a0 + 0.55) || at(a, a0 + 0.8)) audio.squeak();
        if (at(a, a0 + len - 0.22)) { audio.pop(); fx.hearts(me.x, me.y, 8); }
      }
      if (me.nose === null) { rest(0.3); me.fog = 0; }
    }, tap(x, y) { audio.squeak(); audio.giggle(); fx.hearts(x, y, 4); } },

    // Head over heels, bonking into both sides of the screen.
    roll: { end: 3.2, step(a) {
      const legs = [[0, 0.4, 0.5, 0.17], [0.4, 0.95, 0.17, 0.83], [0.95, 1.5, 0.83, 0.17], [1.5, 2.05, 0.17, 0.83], [2.05, 2.55, 0.83, 0.5]];
      me.s = S * 0.74;
      for (const [a0, a1, x0, x1] of legs) if (a >= a0 && a < a1) { const k = seg(a, a0, a1); me.x = mix(x0, x1, k) * w; me.y = floor - me.s * 0.42 - Math.sin(k * Math.PI) * h * 0.14; me.rot += (x1 > x0 ? 1 : -1) * 0.21; face(x1 - x0); }
      if (at(a, 0) || at(a, 1.5)) voice() || audio.giggle();
      for (const [, a1, , x1] of legs.slice(0, 4)) if (at(a, a1)) { world.shake(15); audio.thud(); audio.boing(); fx.stars(x1 * w, me.y, 12, 60); audio.giggle(); }
      if (every(a, 0.09, 0, 2.5)) sparks.smoke(me.x, floor, 1, { spread: 0.1, size: small * 0.05, tint: 'dust', ttl: 0.6 });
      if (a > 2.55) { me.rot = Math.sin((a - 2.55) * 14) * 0.25 * (1 - seg(a, 2.55, 3.1)); if (at(a, 2.6)) audio.shimmer(520); if (every(a, 0.12, 2.6, 3.1)) fx.stars(me.x, me.y - me.s * 0.45, 2, 40); }
    }, tap(x, y) { audio.boing(); fx.stars(x, y, 6, 30); } },

    // Grows and grows until its head is through the clouds.
    stretch: { end: 3.3, step(a) {
      me.foot = true; me.x = mid.x; me.s = S * 0.92; me.y = floor;
      const steps = [0.2, 0.55, 0.9, 1.25], n = steps.filter(q => a >= q).length;
      if (n !== beats && a < 2) { beats = n; audio.spring(n); world.shake(6); }
      const tall = a < 2.1 ? steps.reduce((sum, q) => sum + back(seg(a, q, q + 0.3)), 0) * 0.52 : 2.08 * (1 - back(seg(a, 2.1, 2.45)));
      me.sy = 1 + tall; me.sx = 1 - Math.min(0.3, tall * 0.13); me.rot = Math.sin(a * 7) * 0.035 * tall;
      if (at(a, 0)) voice() || audio.greet();
      if (at(a, 1.6)) { audio.giggle(); fx.stars(mid.x, 60, 10, 90); }
      if (at(a, 2.1)) audio.plummet(0.3);
      if (at(a, 2.38)) { thump(1); audio.boing(); }
      if (a > 2.4) me.sy = 1 + Math.sin((a - 2.4) * 22) * 0.22 * Math.exp(-(a - 2.4) * 4);
    }, tap() { audio.spring(5); beats = -1; } },

    // Up, and down with all its weight, four times.
    stomp: { end: 3.3, step(a) {
      const xs = [0.5, 0.26, 0.74, 0.5], gap = 0.62, n = Math.min(3, Math.floor(a / gap)), k = a / gap - n, size = [0.8, 0.88, 0.96, 1.12][n];
      me.foot = true; me.s = S * size; me.x = mix(n ? xs[n - 1] : 0.5, xs[n], ease(Math.min(1, k * 2))) * w; face(n ? xs[n] - xs[n - 1] || -1 : -1);
      if (k < 0.72 && a < gap * 4) { const q = k / 0.72; me.y = floor - Math.sin(q * Math.PI * 0.5 + (q > 0.6 ? (q - 0.6) * 3.93 : 0)) * h * 0.4 * (q > 0.6 ? 1 - ((q - 0.6) / 0.4) ** 2 : 1); me.sy = 1.08; me.sx = 0.95; }
      else { const q = Math.min(1, (a - gap * n - gap * 0.72) / 0.17); me.y = floor; me.sy = 0.72 + 0.28 * back(clamp(q, 0, 1)); me.sx = 1.2 - 0.2 * clamp(q, 0, 1); if (beats <= n) { beats = n + 1; thump(1 + n * 0.3); for (let i = 0; i < less(6); i++) friend({ x: rand(0.05, 0.95) * w, y: floor, vy: -h * rand(0.5, 1), vx: rand(-0.3, 0.3) * small, vr: rand(-6, 6), fall: h * 2.4, s: small * 0.15, ttl: 1.6, floor: 1e4 }); } }
      if (at(a, 0)) voice() || audio.greet();
    }, tap(x) { audio.thud(); world.shake(10); friend({ x, y: floor, vy: -h * 1.1, fall: h * 2.2, vr: 6, s: small * 0.18, ttl: 1.8, floor: 1e4, front: true }); } },

    // Through the trees on a vine.
    swing: { end: 3.6, step(a) {
      const len = h * 0.62, wide = Math.min(1.05, Math.asin(Math.min(1, w * 0.46 / len))) * ease(seg(a, 0, 0.4)), ang = Math.sin(a * 3.6) * wide, go = seg(a, 2.62, 3.3);
      me.s = S * 0.74;
      if (go <= 0) { me.vine = 1; me.x = w / 2 + Math.sin(ang) * len; me.y = -h * 0.1 + Math.cos(ang) * len; me.rot = -ang * 0.8; face(Math.cos(a * 3.6)); if (every(a, 0.872, 0.43, 2.7)) { audio.whoosh(); voice() || audio.giggle(); fx.stars(me.x, me.y, 8, 50); world.shake(5); } } else {
        if (me.vine) { me.vine = 0; me.x0 = me.x; me.y0 = me.y; audio.spring(4); }
        me.x = mix(me.x0, mid.x, go); me.y = mix(me.y0, mid.y, go) - Math.sin(go * Math.PI) * h * 0.18; me.rot = go * TAU; me.s = S * mix(0.74, 1, go);
      }
    }, tap(x, y) { audio.giggle(); fx.stars(x, y, 6, 30); } },

    // Water, everywhere. A finger says where.
    spout: { end: 3.4, step(a, dt) {
      me.s = S * 0.9; me.y = mid.y + S * 0.16; me.x = mid.x + (card.id === 'whale' ? 0 : S * 0.08); me.rot = Math.sin(a * 5) * 0.05;
      const [nx, ny] = NOZZLE[card.id] || [0.3, 0.2], x0 = me.x + (nx - (box.l + box.r) / 2) * me.s, y0 = me.y + (ny - (box.t + box.b) / 2) * me.s;
      if (at(a, 0)) voice() || audio.glug();
      if (a < 0.4) me.sx = 1 + a * 0.4; else me.sx = mix(me.sx, 1, 0.2);
      if (a > 0.35 && a < 2.6) {
        const aim = me.aim ? Math.atan2(me.aim[1] - y0, me.aim[0] - x0) : -Math.PI / 2 + Math.sin(a * 4.2) * 0.75 - (card.id === 'elephant' ? 0.25 : 0);
        for (let i = 0; i < less(5) && drops.length < 170; i++) { const v = h * rand(1.1, 1.45), q = aim + rand(-0.13, 0.13); drops.push({ x: x0, y: y0, vx: Math.cos(q) * v, vy: Math.sin(q) * v, r: rand(4, 10) * L.u, k: 1 }); }
        if (every(a, 0.3, 0.35, 2.6)) { audio.splash(); world.shake(4); }
      }
      for (const d of drops) { d.vy += h * 2.1 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > floor && d.vy > 0) { d.k = 0; if (Math.random() < 0.12) fx.splash(d.x, floor, 3, 0.5); } if (Math.random() < 0.004) d.stuck = 1; if (d.stuck) { d.vx = 0; d.vy = 60; d.r = Math.max(d.r, 11 * L.u); } }
      drops = drops.filter(d => d.k > 0 && d.x > -30 && d.x < w + 30);
    }, tap(x, y) { me.aim = [x, y]; audio.splash(); }, move(x, y) { if (me.aim) me.aim = [x, y]; } },

    // Everybody on the bed!
    trampoline: { end: 3.7, step(a) {
      me.foot = true; me.x = mid.x; me.y = floor; me.s = Math.min(S, w * 0.96);
      const top = floor - me.s * 0.36;
      if (every(a, 0.17, 0, 1.2)) { audio.pop(); friend({ x: mid.x + rand(-0.25, 0.25) * me.s, y: -40, vx: rand(-0.12, 0.12) * small, vy: rand(0, 0.4) * h, fall: h * 2, floor: top + rand(-0.03, 0.08) * me.s, spring: 1, foot: true, s: small * 0.27, ttl: 3.4, bed: 1, vr: rand(-1, 1) }); }
      for (const c of crew) if (c.hit) { c.hit = 0; audio.trampoline(beats++ % 7); c.vy = -h * rand(0.95, 1.35); c.vr = pick([-1, 0, 1]) * rand(6, 8); c.vx = (mid.x - c.x) * 0.9 + rand(-0.2, 0.2) * small; me.press = 1; world.shake(3); fx.stars(c.x, c.floor, 3, 24); }
      me.press = (me.press || 0) * 0.8; me.sy = 1 - me.press * 0.12; me.sx = 1 + me.press * 0.05;
      if (at(a, 1.3) || at(a, 2.3)) audio.giggle();
      if (at(a, 3)) { audio.whoosh(); crew.forEach(c => { c.spring = 0; c.floor = 1e4; c.vy = -h * 1.9; c.vr = 9; }); }
    }, tap() { crew.forEach(c => { c.vy = -h * 1.4; c.vr = 8; }); audio.trampoline(6); me.press = 1; } },

    // How many can there be in there?
    burst: { end: 3.6, step(a) {
      me.foot = true; me.x = mid.x; me.y = floor - (L.tall ? h * 0.1 : 0); me.s = S * 0.9;
      const top = me.y - (box.b - box.t) * me.s * 0.86;
      if (at(a, 0)) { card.id === 'house' ? audio.bell(4) : audio.shimmer(660); }
      if (at(a, 0.2) && card.id === 'house') audio.bell(2);
      me.sx = 1 + Math.sin(a * 34) * 0.035 * (a < 2.7 ? 1 : 0); me.sy = 1 - Math.sin(a * 34) * 0.05 * (a < 2.7 ? 1 : 0);
      if (every(a, 0.13, 0.35, 2.5)) { audio.puff(beats++ % 8); friend({ x: me.x + rand(-0.12, 0.12) * me.s, y: top, vx: rand(-0.75, 0.75) * small, vy: -h * rand(0.75, 1.3), fall: h * 1.9, vr: rand(-7, 7), spring: 0.55, foot: false, s: small * rand(0.22, 0.34), ttl: 2.6, front: Math.random() < 0.4 }); fx.stars(me.x, top, 4, 40); }
      if (at(a, 0.8) || at(a, 1.7)) { audio.giggle(); world.shake(6); }
    }, tap(x, y) { for (let i = 0; i < 3; i++) friend({ x, y, vx: rand(-0.6, 0.6) * small, vy: -h * rand(0.6, 1), fall: h * 1.9, vr: rand(-7, 7), spring: 0.55, s: small * 0.26, ttl: 2.2, front: true }); audio.puff(3); } },

    // Chomp, chomp, chomp. All gone! No: there is another one.
    bite: { end: 3.6, step(a) {
      me.x = mid.x; me.y = mid.y; me.s = S;
      if (!me.food) { const c = document.createElement('canvas'); c.width = pic.big.width; c.height = pic.big.height; c.getContext('2d').drawImage(pic.big, 0, 0); me.food = c; }
      const plan = [[0.82, 0.24], [0.16, 0.34], [0.88, 0.58], [0.2, 0.72], [0.58, 0.1], [0.66, 0.86], [0.4, 0.3], [0.62, 0.5], [0.38, 0.62]], n = Math.floor((a - 0.05) / 0.25);
      if (n >= 0 && n < plan.length && beats <= n) { beats = n + 1; const [px, py] = plan[n]; eat(me.x + (px - 0.5) * S * 0.8, me.y + (py - 0.5) * S * 0.8, 0.13 + n * 0.012); }
      me.kick = (me.kick || 0) * 0.86; me.rot = Math.sin(t * 40) * 0.07 * me.kick; me.sx = 1 - me.kick * 0.08;
      if (at(a, 2.45)) { audio.burp(); world.shake(8); me.food = null; me.whole = 1; me.hide = true; }
      if (a > 2.45) { me.hide = a < 2.75; me.whole = 1; me.s = S * back(seg(a, 2.75, 3.15)); me.rot = 0; me.sx = 1; if (at(a, 2.75)) { audio.pop(); audio.chime(); fx.burst(me.x, me.y, FLESH[card.id] || '#ffd45e', S * 0.4, 18); } }
    }, tap(x, y) { if (me.food) eat(x, y, 0.14); } },

    // Flowers come up everywhere at once.
    bloom: { end: 3.6, step(a) {
      me.x = mid.x; me.y = mid.y - h * 0.03; me.s = S * 0.92; me.rot = Math.sin(a * 2.4) * 0.22;
      if (every(a, 0.1, 0.1, 2)) { const deep = Math.random(); audio.bell(beats++ % 12); add({ x: rand(0.03, 0.97) * w, y: mix(h * 0.7, h + 12, deep), foot: true, grow: 1, s: small * mix(0.34, 0.72, deep), art: deep > 0.6 ? pic.big : pic.little, front: deep > 0.45, sway: rand(2, 4), floor: 1e4, ttl: 3.2 }); }
      if (every(a, 0.07, 0.3, 2.9)) fx.flower(rand(0, w), rand(0, h * 0.7));
      if (at(a, 0)) audio.sprout();
      if (at(a, 1.4)) audio.shimmer(700);
      if (at(a, 2.8)) crew.forEach(c => { c.shrink = 1; });
    }, tap(x, y) { audio.sprout(); add({ x, y: Math.max(y + small * 0.2, h * 0.6), foot: true, grow: 1, s: small * 0.42, front: true, sway: 3, floor: 1e4, ttl: 2.4 }); } },

    // The whole sky lights up, and somebody finds it too bright.
    shine: { end: 3.6, step(a) {
      me.x = mid.x; me.y = mid.y; me.s = S * (1 + 0.06 * Math.sin(a * 5)); me.rot = a * 0.5;
      me.glow = seg(a, 0, 0.4) * (1 - seg(a, 3.1, 3.6)); me.mood = a < 0.9 ? 'smile' : 'laugh';
      me.shades = a < 0.9 ? 0 : back(seg(a, 0.9, 1.25));
      if (at(a, 0)) audio.shimmer(520);
      if (at(a, 1.2)) { audio.bell(9); fx.stars(me.x, me.y, 12, S * 0.4); }
      if (at(a, 1.5) || at(a, 2.4)) audio.giggle();
      if (every(a, 0.12, 0.2, 3)) fx.stars(rand(0, w), rand(0, h), 1, 30);
    }, tap(x, y) { audio.giggle(); fx.stars(x, y, 10, 60); me.shades = 0.6; } },

    // Night falls, and stars fall with it.
    night: { end: 3.9, step(a, dt) {
      me.x = mid.x; me.y = mid.y + Math.sin(a * 2) * 8; me.s = S * 0.95; me.rot = Math.sin(a * 1.6) * 0.1;
      me.dark = ease(seg(a, 0, 0.5)) * (1 - ease(seg(a, 3.3, 3.9))); me.mood = a < 0.7 ? 'smile' : a < 1.3 ? 'oh' : a < 3 ? 'sleep' : 'laugh';
      if (at(a, 0.7)) audio.sleepyCoo();
      if (every(a, 0.3, 0.1, 3)) { audio.bell([9, 7, 5, 7, 4, 5, 2, 4, 0, 2][beats++ % 10]); fall(rand(0.2, 1.1) * w, rand(-0.05, 0.4) * h); }
      for (const d of drops) { d.x += d.vx * dt; d.y += d.vy * dt; d.k -= dt * 1.1; }
      drops = drops.filter(d => d.k > 0);
      if (at(a, 3)) audio.chime();
    }, tap(x, y) { fall(x, y); audio.shimmer(800); } },

    // It rains them, and they bounce.
    rain: { end: 3.5, step(a) {
      me.x = mid.x; me.y = mid.y; me.s = S * (0.9 + 0.08 * Math.sin(a * 9)); me.rot = Math.sin(a * 3) * 0.4;
      if (every(a, 0.055, 0.05, 2.3)) add({ x: rand(0, w), y: -50, vx: rand(-0.16, 0.16) * small, vy: h * rand(0.3, 0.7), fall: h * 1.4, vr: rand(-6, 6), spring: 0.66, s: small * rand(0.13, 0.3), ttl: 2.6, front: Math.random() < 0.5 });
      for (const c of crew) if (c.hit) { c.hit = 0; if (Math.random() < 0.5) audio.bell(beats++ % 14); }
      if (every(a, 0.1, 0, 3)) fx.stars(rand(0, w), rand(0, h), 2, 30);
      if (at(a, 0)) audio.shimmer(600);
      if (at(a, 1.2)) { sparks.burst(w * 0.25, h * 0.25, 'star', small * 0.24); sparks.burst(w * 0.75, h * 0.3, 'star', small * 0.24); }
    }, tap(x, y) { audio.bell(beats++ % 14); for (let i = 0; i < 4; i++) add({ x, y, vx: rand(-0.7, 0.7) * small, vy: -h * rand(0.3, 0.9), fall: h * 1.6, vr: rand(-8, 8), spring: 0.66, s: small * 0.2, ttl: 2, front: true }); } },

    // Off it goes, past the tents, and past again so close that it blows your hair.
    drive: { end: 4.2, step(a) {
      const horn = { car: 'honk', bus: 'honk', train: 'toot', bicycle: 'ringRing' }[card.id] || 'honk';
      me.foot = true;
      const pass = (a0, a1, dir, y, size) => { const k = seg(a, a0, a1); if (a < a0 || a >= a1) return; const e = S * size * 0.8; me.x = dir > 0 ? mix(-e, w + e, k) : mix(w + e, -e, k); me.y = y - Math.abs(Math.sin(a * 26)) * 5 * size; me.s = S * size; me.rot = 0; face(dir); if (every(a, 0.05, a0, a1)) sparks.smoke(me.x - dir * me.s * 0.4, me.y, 2, { spread: 0.05, size: small * 0.07 * size, tint: 'dust', ttl: 0.7 }); };
      if (at(a, 0)) audio[horn]();
      if (a < 0.5) { const k = a / 0.5; me.y = floor; me.x = mid.x + (k < 0.5 ? k * w * 0.16 : (0.08 - (k - 0.5) ** 2 * 6) * w); me.rot = k < 0.5 ? k * 0.16 : -0.14; me.s = S; face(-1); if (at(a, 0.26)) { audio.turbo(); audio.squeak(); } }
      // Small and far off, with a somersault; then back, chasing everybody; then huge.
      pass(0.5, 1.55, 1, L.ground - 24 * L.u, 0.56); pass(1.55, 2.4, -1, floor - 10 * L.u, 0.95); pass(2.4, 3.1, 1, h + S * 0.12, 1.75);
      const flip = seg(a, 0.75, 1.32);
      if (flip > 0 && flip < 1) { me.y -= Math.sin(flip * Math.PI) * h * 0.3; me.rot = -flip * TAU; me.foot = false; me.y -= me.s * 0.3; }
      if (at(a, 0.75)) audio.boing();
      if (at(a, 1.32)) { audio.thud(); world.shake(10); fx.stars(me.x, me.y, 8, 50); }
      if (at(a, 1.55)) for (let i = 0; i < less(5); i++) friend({ x: w * 0.72 + rand(-0.2, 0.2) * w, y: floor - rand(10, 40) * L.u, vx: -w * rand(1.3, 1.9), vy: -rand(200, 420), vr: rand(-3, 3), s: small * rand(0.2, 0.3), fall: 1500, floor: floor - 14 * L.u, ttl: 1.4, front: true });
      if (at(a, 0.5) || at(a, 1.55)) audio.whoosh();
      if (at(a, 1.8)) { audio[horn](); audio.giggle(); }
      if (at(a, 2.4)) { audio.turbo(); audio.whoosh(); }
      if (at(a, 2.7)) world.shake(24);
      if (a >= 3.1) { const k = seg(a, 3.1, 3.6); face(-1); me.y = floor; me.s = S; me.x = mix(w + S * 0.7, mid.x, 1 - (1 - k) ** 3); me.rot = k < 1 ? 0.12 * k : 0.12 * Math.exp(-(a - 3.6) * 6) * Math.cos((a - 3.6) * 22); if (at(a, 3.15)) audio.squeak(); if (at(a, 3.62)) { audio[horn](); fx.stars(me.x, me.y - S * 0.3, 10, 90); } }
    }, tap() { audio[{ train: 'toot', bicycle: 'ringRing' }[card.id] || 'honk'](); } },

    // Off every wall, faster and faster.
    bounce: { end: 3.4, step(a, dt) {
      if (at(a, 0)) { me.vx = small * 1.5; me.vy = -h * 0.6; me.r = 0.32; audio.boing(); }
      const r = me.s * 0.46;
      me.s = mix(me.s, S * 0.52, 0.1);
      if (a < 2.8) {
        me.vy += h * 1.5 * dt; me.x += me.vx * dt; me.y += me.vy * dt; me.rot += me.vx / r * dt * 0.8;
        let hit = 0;
        if (me.x < r && me.vx < 0) { me.x = r; me.vx = Math.abs(me.vx) * 1.04; hit = 1; me.sx = 0.75; }
        if (me.x > w - r && me.vx > 0) { me.x = w - r; me.vx = -Math.abs(me.vx) * 1.04; hit = 1; me.sx = 0.75; }
        if (me.y > floor - r && me.vy > 0) { me.y = floor - r; me.vy = -h * rand(1.2, 1.5); hit = 1; me.sy = 0.7; }
        if (me.y < r && me.vy < 0) { me.y = r; me.vy = Math.abs(me.vy) * 0.8; hit = 1; me.sy = 0.7; }
        if (hit) { audio.trampoline(beats++ % 8); world.shake(6); fx.burst(me.x, me.y, pick(RAINBOW), r, 8); for (let i = 0; i < 2; i++) add({ x: me.x, y: me.y, vx: rand(-1, 1) * small, vy: -h * rand(0.3, 0.9), fall: h * 1.7, vr: rand(-8, 8), spring: 0.8, s: small * rand(0.14, 0.26), ttl: 2.4 }); }
        me.sx = mix(me.sx, 1, 0.14); me.sy = mix(me.sy, 1, 0.14);
      } else rest(0.16);
    }, tap(x, y) { me.vx = Math.sign(me.x - x || 1) * small * 2.2; me.vy = -h * 1.1; audio.boing(); } },

    // One on top of the other on top of the other. It cannot end well.
    tower: { end: 4, step(a) {
      const size = Math.min(S * 0.52, h * 0.3), up = (card.id === 'book' ? 0.4 : 0.56) * size, count = Math.min(9, Math.floor((floor - h * 0.1) / up));
      me.foot = true;
      const gap = 2 / count, n = Math.floor(a / gap), wob = a < 2.5 ? Math.sin(a * 5) * (0.02 + a * 0.05) : 0;
      if (a < 2.45) {
        if (n > beats && beats < count - 1) { beats++; audio.thud(); audio.bell(beats); world.shake(4); crew.forEach(c => { c.dip = 1; }); add({ level: beats, x: mid.x, y: -size, foot: true, s: size, art: pic.big, floor: 1e4, ttl: 9, flip: beats % 2 === 1 }); }
        for (const c of crew) if (c.level !== undefined) { c.y = Math.max(c.y, -size); c.y = Math.min(floor - c.level * up, c.y + h * 0.09); c.x = mid.x + Math.sin(wob) * c.level * up; c.rot = wob * c.level * 0.16; }
        me.s = size; me.y = Math.min(floor - (beats + 1) * up, me.y + h * 0.06); me.x = mid.x + Math.sin(wob) * (beats + 1) * up; me.rot = wob * beats * 0.16;
        if (at(a, 0)) { me.y = -size; beats = -1; }
        if (at(a, 1.9)) audio.squeak();
      } else {
        if (at(a, 2.45)) { audio.plummet(0.5); crew.forEach(c => { c.level = undefined; c.foot = false; c.y -= size * 0.4; c.fall = h * 2; c.floor = floor - size * 0.3; c.spring = 0.5; c.vx = rand(-0.9, 0.9) * small; c.vy = -h * rand(0.1, 0.6); c.vr = rand(-7, 7); c.ttl = c.age + 1.5; }); }
        if (at(a, 2.75)) { audio.boom(); world.shake(24); audio.giggle(); }
        const k = seg(a, 2.45, 3.2);
        me.x = mid.x; me.y = k < 1 ? mix(h * 0.1, floor, k * k) : floor; me.s = mix(size, S * 0.9, k); me.rot = (1 - k) * 5;
        if (at(a, 3.2)) { thump(1); } if (a > 3.2) { me.sy = 1 - 0.25 * Math.exp(-(a - 3.2) * 8) * Math.cos((a - 3.2) * 24); }
      }
    }, tap(x, y) { audio.squeak(); fx.stars(x, y, 6, 30); world.shake(6); } },

    // A spoon is for hitting things. Everything has another sound.
    drum: { end: 3.4, step(a) {
      const hits = [[0.25, 0.3], [0.75, 0.26], [0.3, 0.62], [0.72, 0.66], [0.5, 0.2], [0.24, 0.5], [0.76, 0.46], [0.5, 0.76]], times = [0.1, 0.4, 0.7, 1, 1.18, 1.36, 1.54, 1.95], n = times.filter(q => a >= q).length;
      me.s = S * 0.82;
      const goal = me.hit && t - me.hit.t < 0.25 ? me.hit : n < hits.length ? { x: hits[n][0] * w, y: hits[n][1] * h } : { x: mid.x, y: mid.y };
      const next = n < times.length ? times[n] : 9, soon = next - a;
      me.x = mix(me.x, goal.x + S * 0.18, 0.24); me.y = mix(me.y, goal.y + S * 0.12, 0.24); me.rot = mix(me.rot, soon < 0.12 ? -0.5 : 0.42, 0.45);
      for (let i = 0; i < times.length; i++) if (at(a, times[i])) knock(hits[i][0] * w, hits[i][1] * h, i);
      if (a > 2.3) { rest(0.16); if (at(a, 2.35)) { audio.tada(); fx.stars(mid.x, mid.y, 16, S * 0.5); } }
    }, tap(x, y) { me.hit = { x, y, t }; knock(x, y, Math.floor(rand(0, 8))); } },
  };

  function knock(x, y, i) {
    audio.bell(i * 2 % 13); i % 2 ? audio.thud() : audio.boom();
    world.shake(i === 7 ? 22 : 9);
    rings.push({ x, y, r: 14, t: 0, color: RAINBOW[i % 6] });
    fx.burst(x, y, RAINBOW[i % 6], small * 0.13, 10);
    friend({ x, y, vx: rand(-0.5, 0.5) * small, vy: -h * rand(0.5, 0.9), fall: h * 1.8, vr: rand(-6, 6), s: small * 0.24, ttl: 2, floor: 1e4 });
  }
  function bite(x, y, r) {
    if (drops.length > 16) return;
    drops.push({ x, y, r, k: 0, seed: rand(0, 6) });
    audio.chomp(); world.shake(13);
    fx.crumbs(x, y, '#a9e1fb', 9); fx.crumbs(x, y, '#93d47f', 7);
  }
  function eat(x, y, part) {
    const f = me.food, p = f.getContext('2d'), n = f.width, px = ((x - me.x) / me.s + (box.l + box.r) / 2) * n, py = ((y - me.y) / me.s + (box.t + box.b) / 2) * n, r = part * n;
    p.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9; i++) { const q = i / 9 * TAU; p.beginPath(); p.arc(px + Math.cos(q) * r * 0.62, py + Math.sin(q) * r * 0.62, r * 0.42, 0, 7); p.fill(); }
    p.beginPath(); p.arc(px, py, r * 0.75, 0, 7); p.fill();
    p.globalCompositeOperation = 'source-over';
    me.kick = 1;
    audio.crunch(); audio.chomp();
    world.shake(7);
    fx.crumbs(x, y, FLESH[card.id] || '#fff3c9', 14); fx.crumbs(x, y, card.id === 'apple' ? '#e0483f' : '#f5cf3a', 7);
  }
  const fall = (x, y) => drops.push({ x, y, vx: -w * 0.9, vy: h * 0.5, k: 1, r: rand(5, 9) * L.u });

  /* ---- the clock ---- */

  const act = ACTS[name], length = INTRO + act.end;
  const self = {
    name, over: false,
    get pose() { return { x: me.x, y: me.foot ? me.y - (box.b - box.t) * me.s * me.sy / 2 : me.y, s: me.s, rot: 0, flip: me.flip }; },
    get t() { return t; },
    get left() { return length - t; },
    update(dt) {
      t += dt;
      const a = t - INTRO;
      if (a < 0) {
        // Bigger! Bigger!
        const k = back(seg(t, 0.05, 0.5));
        me.x = mix(from.x, mid.x, k); me.y = mix(from.y, mid.y, k); me.s = mix(from.s, S, k);
        me.rot = Math.sin(t * 22) * 0.12 * (1 - seg(t, 0.4, INTRO)); face(-1);
      } else {
        act.step(a, dt);
        was = a;
      }
      for (const c of crew) {
        c.age += dt;
        c.vy += c.fall * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
        if (c.vy > 0 && c.y > c.floor - (c.foot ? 0 : c.s * 0.3)) { c.y = c.floor - (c.foot ? 0 : c.s * 0.3); c.vy *= -c.spring; c.vr *= 0.7; c.hit = 1; if (c.foot && !c.bed) c.rot = 0; }
      }
      crew = crew.filter(c => c.age < c.ttl && c.x > -w * 0.5 && c.x < w * 1.5 && c.y < h + small && !(c.shrink && c.shrink++ > 24));
      for (const r of rings) r.t += dt;
      rings = rings.filter(r => r.t < 0.7);
      if (t >= length) self.over = true;
    },
    // A finger while the show is on: more of whatever it is.
    tap(x, y) {
      if (t < INTRO) { fx.stars(x, y, 6, 40); audio.pop(); return; }
      if (act.tap && t < length - 0.4) act.tap(x, y); else { audio.boing(); fx.stars(x, y, 6, 40); }
    },
    move(x, y) { if (act.move) act.move(x, y); },
    draw(g) {
      const sun = seg(t, 0, 0.3) * (1 - seg(t, INTRO + 0.1, INTRO + 0.6));
      if (sun > 0) { g.globalAlpha = Math.min(1, sun * 1.6) * 0.94; g.fillStyle = '#ffdf6b'; g.beginPath(); g.arc(mid.x, mid.y, Math.hypot(w, h) * 0.62 * sun, 0, 7); g.fill(); rays(g, mid.x, mid.y, sun, t * 0.7, '#fff3b8', '#ffd04a'); g.globalAlpha = 1; }
      if (me.glow) { g.fillStyle = `rgba(255, 236, 150, ${0.55 * me.glow})`; g.fillRect(0, 0, w, h); rays(g, me.x, me.y, me.glow, t * 0.8, 'rgba(255, 255, 230, 0.7)', 'rgba(255, 196, 60, 0.55)'); }
      if (me.dark) drawNight(g);
      if (trail.length > 1) drawTrail(g);
      drawSea(g, false);
      if (me.vine) drawVine(g);
      drawRings(g, true);
      for (const c of crew) if (!c.front) drawOne(g, c);
      if (!me.hide) star(g);
      if (name === 'spout') drawDrops(g);
      drawSea(g, true);
      for (const c of crew) if (c.front) drawOne(g, c);
      if (name === 'munch' && drops.length) drawBites(g);
      drawRings(g, false);
    },
  };

  function drawRings(g, under) {
    for (const r of rings) { if (!!r.under !== under) continue; const k = r.t / 0.7; g.strokeStyle = r.color; g.globalAlpha = (1 - k) * 0.85; g.lineWidth = (1 - k) * 20 * L.u; g.beginPath(); g.arc(r.x, r.y, r.r + ease(k) * Math.max(w, h) * 0.55, 0, 7); g.stroke(); g.globalAlpha = 1; }
  }

  function star(g) {
    const art = me.food || pic.big;
    if (me.nose) {
      // Grows around its nose, which stays where the glass is.
      const [nx, ny] = me.nose, s = me.s;
      g.save(); g.translate(me.x, me.y); g.rotate(me.rot); g.scale((me.flip ? -1 : 1) * me.sx, me.sy);
      g.drawImage(art, -nx * s - (0.5 - nx) * S, -ny * s - (0.5 - ny) * S, s, s); g.restore();
      if (me.fog > 0.5) { g.fillStyle = `rgba(255, 255, 255, ${0.3 * me.fog})`; g.beginPath(); g.ellipse(me.x - (0.5 - nx) * S * (me.flip ? -1 : 1), me.y - (0.5 - ny) * S + s * 0.07, s * 0.2, s * 0.12, 0, 0, 7); g.fill(); }
      return;
    }
    put(g, art, box, me.x, me.y, me.s, me);
    if (me.mood) {
      const r = me.s * (name === 'night' ? 0.26 : 0.15);
      g.save(); g.translate(me.x, me.y); g.rotate(name === 'night' ? me.rot : Math.sin(t * 5) * 0.06);
      if (name === 'night') drawFace(g, 0, 0, r, { mood: me.mood, look: [0, 0.3] });
      else {
        drawFace(g, 0, 0, r, { mood: me.mood });
        if (me.shades) { const y = -r * 0.2 - (1 - me.shades) * h * 0.4; g.fillStyle = '#2d2748'; g.strokeStyle = '#ff6b8a'; g.lineWidth = r * 0.09; for (const q of [-1, 1]) { g.beginPath(); g.roundRect(q * r * 0.46 - r * 0.4, y - r * 0.32, r * 0.8, r * 0.62, r * 0.24); g.fill(); g.stroke(); } g.beginPath(); g.moveTo(-r * 0.1, y - r * 0.1); g.lineTo(r * 0.1, y - r * 0.1); g.stroke(); g.strokeStyle = 'rgba(255, 255, 255, 0.7)'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * r * 0.46 - r * 0.2, y + r * 0.1); g.lineTo(q * r * 0.46 + r * 0.02, y - r * 0.18); g.stroke(); } }
      }
      g.restore();
    }
  }
  function drawOne(g, c) {
    const k = Math.min(1, (c.ttl - c.age) * 4) * (c.grow ? back(seg(c.age, 0, 0.4)) : 1) * (c.shrink ? 1 - c.shrink / 26 : 1);
    const jump = c.hop ? Math.abs(Math.sin(c.age * c.hop)) * c.s * 0.13 : 0, tilt = c.hop ? Math.sin(c.age * c.hop) * 0.1 : c.wag ? Math.sin(c.age * 9) * 0.12 : c.sway ? Math.sin(c.age * c.sway) * 0.12 : 0;
    put(g, c.art, c.box, c.x, c.y - jump, c.s * k, { rot: c.rot + tilt, flip: c.flip, foot: c.foot || !!c.hop });
  }
  function rays(g, x, y, k, turn, a, b) {
    const R = Math.hypot(w, h) * k;
    for (const [c, off, n] of [[a, 0, 12], [b, Math.PI / 12, 12]]) {
      g.fillStyle = c; g.beginPath();
      for (let i = 0; i < n; i++) { const q = turn + off + i / n * TAU; g.moveTo(x, y); g.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); g.lineTo(x + Math.cos(q + 0.2) * R, y + Math.sin(q + 0.2) * R); }
      g.fill();
    }
  }
  function drawTrail(g) {
    g.lineCap = g.lineJoin = 'round';
    RAINBOW.forEach((c, i) => {
      g.strokeStyle = c; g.globalAlpha = 0.8; g.lineWidth = small * 0.03; g.beginPath();
      trail.forEach(([x, y], n) => { const [px, py] = trail[Math.max(0, n - 1)], q = Math.atan2(y - py, x - px) + Math.PI / 2, o = (i - 2.5) * small * 0.028; n ? g.lineTo(x + Math.cos(q) * o, y + Math.sin(q) * o) : g.moveTo(x, y + o); });
      g.stroke();
    });
    g.globalAlpha = 1;
  }
  function drawVine(g) {
    g.strokeStyle = '#5a8f45'; g.lineWidth = 11 * L.u; g.lineCap = 'round';
    const top = [w / 2, -h * 0.1], end = [me.x + Math.sin(me.rot) * -me.s * 0.2, me.y - me.s * 0.34];
    g.beginPath(); g.moveTo(...top); g.quadraticCurveTo((top[0] + end[0]) / 2 + Math.sin(t * 3) * 12, (top[1] + end[1]) / 2 + 20, ...end); g.stroke();
    g.fillStyle = '#7dbd66';
    for (let i = 1; i < 7; i++) { const k = i / 7, x = mix(top[0], end[0], k), y = mix(top[1], end[1], k); g.beginPath(); g.ellipse(x + (i % 2 ? 16 : -16) * L.u, y + 8, 18 * L.u, 8 * L.u, i % 2 ? 0.5 : 2.6, 0, 7); g.fill(); }
  }
  function drawDrops(g) {
    g.fillStyle = '#6fc4f7'; g.beginPath();
    for (const d of drops) { g.moveTo(d.x + d.r, d.y); g.ellipse(d.x, d.y, d.r * (d.stuck ? 1 : 0.8), d.r * 1.2, 0, 0, 7); }
    g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.8)'; g.beginPath();
    for (const d of drops) { g.moveTo(d.x, d.y - d.r * 0.4); g.arc(d.x - d.r * 0.25, d.y - d.r * 0.4, d.r * 0.26, 0, 7); }
    g.fill();
  }
  // Where the picture has been eaten there is only night behind it.
  function drawBites(g) {
    for (const pass of [0, 1]) {
      g.fillStyle = pass ? '#2a2358' : '#fff6e8'; g.beginPath();
      for (const d of drops) { const r = d.r * d.k * (pass ? 1 : 1.07); if (r < 1) continue; g.moveTo(d.x + r, d.y); g.arc(d.x, d.y, r * 0.86, 0, 7); for (let i = 0; i < 11; i++) { const q = d.seed + i / 11 * TAU; g.moveTo(d.x + Math.cos(q) * r * 0.8 + r * 0.25, d.y + Math.sin(q) * r * 0.8); g.arc(d.x + Math.cos(q) * r * 0.8, d.y + Math.sin(q) * r * 0.8, r * 0.25, 0, 7); } }
      g.fill();
    }
    if (!me.hide) star(g);
  }
  function drawNight(g) {
    g.fillStyle = `rgba(22, 22, 70, ${0.82 * me.dark})`; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff6c8';
    for (let i = 0; i < 46; i++) { const x = (i * 97.3 % 100) / 100 * w, y = (i * 61.7 % 100) / 100 * h, r = (1.5 + i % 3) * L.u * (0.6 + 0.4 * Math.sin(t * 5 + i * 2)); g.globalAlpha = me.dark; g.beginPath(); g.arc(x, y, Math.max(0.4, r), 0, 7); g.fill(); }
    g.lineCap = 'round';
    for (const d of drops) { g.globalAlpha = Math.max(0, d.k) * me.dark; g.strokeStyle = '#fff3b0'; g.lineWidth = d.r; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + w * 0.2, d.y - h * 0.11); g.stroke(); g.beginPath(); g.arc(d.x, d.y, d.r * 1.5, 0, 7); g.fillStyle = '#ffffff'; g.fill(); g.fillStyle = '#fff6c8'; }
    g.globalAlpha = 1;
  }
  return self;
}
