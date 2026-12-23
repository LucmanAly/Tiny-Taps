// It steals the crayon and runs, scribbling all over the screen. Catch it! Every
// touch sends it flying; after five it is so dizzy that it falls flat on its back.

import { randFloat as rand } from '../../../engine/rand.js';
import { crayon } from '../paints.js';
import { drawCut } from '../cutout.js';

const RAINBOW = ['#ff4d4d', '#ff9a2e', '#ffe03a', '#57cf5c', '#3fa4ff', '#a05cf0'], ENOUGH = 5, LONG = 17;

export function createChase(world, me) {
  const { audio, fx, sparks, L } = world, { u } = L, { cut } = me, s = Math.min(world.small * 0.68, L.floor * 0.46), stolen = me.crayon();
  const p = { ...me.at, rot: 0, flip: false, sq: 0, vsq: 0 }, pen = { x: stolen.x, y: stolen.y };
  let state = 'grab', t = 0, run = 0, caught = 0, goal = null, rest = 0, last = null, from = null, tint = 0, alone = 0, img = null;
  const picture = new Image(); picture.onload = () => { img = picture; }; picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(crayon(stolen.color).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="184" '))}`;
  stolen.el.classList.add('stolen');
  const enter = n => { state = n; t = 0; };
  const x0 = s * 0.42, x1 = world.w - s * 0.42, y0 = L.page.y0 + s * 0.4, y1 = L.floor - s * 0.42;
  function away() { let best = null; for (let i = 0; i < 9; i++) { const q = { x: rand(x0, x1), y: rand(y0, Math.max(y0 + 1, y1)) }, d = Math.hypot(q.x - p.x, q.y - p.y); if (!best || d > best.d) best = { ...q, d }; } return best; }
  const color = () => RAINBOW[tint % 6];
  const hand = () => ({ x: p.x + (p.flip ? -1 : 1) * s * cut.fx * 0.46, y: p.y + s * 0.12 });
  function scribble() {
    const q = hand(), k = { x: q.x + Math.sin(world.time * 31) * 11 * u, y: q.y + 34 * u + Math.cos(world.time * 27) * 11 * u };
    if (last) world.mess(g => { g.strokeStyle = color(); g.lineWidth = 12 * u; g.lineCap = 'round'; g.globalAlpha = 0.92; g.beginPath(); g.moveTo(last.x, last.y); g.lineTo(k.x, k.y); g.stroke(); });
    last = k;
  }
  function gotcha() {
    caught++; tint++; alone = 0; world.band.rate = 1 + caught * 0.07; last = null; me.call(1, 1 + caught * 0.06); audio.boing(); audio.pop(); world.sing(3); world.shake(9);
    fx.stars(p.x, p.y, 10, s * 0.5); world.spray(p.x, p.y, me.colors, 14, 1.1); p.vsq = 8;
    if (caught >= ENOUGH) { enter('dizzy'); audio.plummet(1.1); return; }
    const to = away(); from = { x: p.x, y: p.y, to, turn: p.x < to.x ? 1 : -1 }; enter('fly'); audio.whoosh();
  }
  const near = (f, k) => Math.hypot(f.x - p.x, f.y - p.y) < s * k;
  const self = {
    done: false, exit: null,
    down(f) {
      if (state === 'run' || state === 'rest') { if (near(f, 0.62)) { gotcha(); return true; } world.splat(f.x, f.y, color(), 26 * u); audio.splat(); audio.giggle(); p.vsq = 5; rest = 0; tint++; if (state === 'rest') { goal = away(); enter('run'); } return true; }
      if (state === 'flat' || state === 'dizzy') { p.vsq = 7; audio.squeak(); fx.stars(f.x, f.y, 5, 40 * u); return true; }
      return false;
    },
    move(f) { if ((state === 'run' || state === 'rest') && t > 0.35 && near(f, 0.45)) gotcha(); },
    up() {},
    help() { alone = 6; },
    update(dt) {
      t += dt; p.vsq += (-190 * p.sq - 10 * p.vsq) * dt; p.sq = Math.max(-0.34, Math.min(0.34, p.sq + p.vsq * dt));
      if (state === 'grab') {
        const k = Math.min(1, t / 0.8), e = k * k * (3 - 2 * k); p.s = me.at.s + (s - me.at.s) * e; p.y = me.at.y - Math.sin(k * 3.14) * 60 * u; const q = hand(); pen.x = stolen.x + (q.x - stolen.x) * e; pen.y = stolen.y + (q.y - stolen.y) * e - Math.sin(k * 3.14) * 90 * u;
        if (k === 1) { goal = away(); enter('run'); audio.raspberry(0.5); me.call(0.7, 1.15); }
        return;
      }
      if (state === 'run' || state === 'rest') { run += dt; alone += dt; if (run > LONG) { enter('dizzy'); audio.plummet(1.1); return; } }
      if (state === 'run') {
        const dx = goal.x - p.x, dy = goal.y - p.y, d = Math.hypot(dx, dy), v = (alone > 5 ? 0.6 : 1.15) * world.small * 1.25;
        if (d < v * dt + 4) { rest = alone > 5 ? 1.6 : 0.75; enter('rest'); audio.skid(); if (Math.random() < 0.6) audio.raspberry(0.35); else audio.giggle(); p.vsq = -5; return; }
        p.x += dx / d * v * dt; p.y += dy / d * v * dt; p.flip = dx < 0; scribble(); world.pulse('scratch', 0.16, () => audio.scratch(4 + Math.random() * 4)); world.pulse('step', 0.17, () => audio.footstep());
      } else if (state === 'rest') { if (t > rest) { goal = away(); tint++; enter('run'); } } else if (state === 'fly') {
        const k = Math.min(1, t / 0.6), { to } = from; p.x = from.x + (to.x - from.x) * k; p.y = from.y + (to.y - from.y) * k - Math.sin(k * 3.14) * 120 * u; p.rot = k * 12.566 * from.turn;
        if (k === 1) { p.rot = 0; p.vsq = -7; audio.thud(); rest = 0.5; enter('rest'); }
      } else if (state === 'dizzy') {
        const k = Math.min(1, t / 1.5); p.x += (world.w / 2 - p.x) * dt * 3; p.y += (L.floor * 0.52 - p.y) * dt * 3; p.rot = Math.sin(t * 9) * 0.5 * (1 - k) + k * k * 6.283 * 2;
        if (k === 1) { p.rot = 0; enter('flat'); audio.thud(); audio.boom(); world.shake(14); p.vsq = -9; sparks.smoke(p.x, p.y + s * 0.4, 10, { spread: 0.8 }); stolen.el.classList.remove('stolen'); audio.spring(3); }
      } else if (state === 'flat' && t > 1.25) { self.done = true; self.exit = { x: p.x, y: p.y, s: p.s, rot: 0 }; }
    },
    draw(g) {
      const hop = state === 'run' ? Math.abs(Math.sin(t * 15)) * 20 * u : 0, wag = state === 'rest' ? Math.sin(t * 20) * 0.14 : state === 'run' ? Math.sin(t * 15) * 0.12 : 0;
      drawCut(g, cut, p.x, p.y - hop, p.s * 1.04, { rot: p.rot + wag, sx: 1 - p.sq * 0.6 + (state === 'flat' ? 0.14 : 0), sy: 1 + p.sq - (state === 'flat' ? 0.2 * Math.max(0, 1 - t) : 0), flip: p.flip, lift: 7 * u + hop * 0.4 });
      if (img && !['dizzy', 'flat'].includes(state)) { const q = state === 'grab' ? pen : hand(); g.save(); g.translate(q.x, q.y - hop); g.rotate(3.14 + Math.sin(world.time * 22) * 0.25); g.drawImage(img, -20 * u, -30 * u, 40 * u, 61 * u); g.restore(); }
      if (state === 'dizzy' || state === 'flat') for (let i = 0; i < 5; i++) { const a = world.time * 5 + i * 1.257; g.save(); g.translate(p.x + Math.cos(a) * s * 0.42, p.y - s * 0.44 + Math.sin(a) * s * 0.1); g.fillStyle = '#ffe14a'; g.strokeStyle = '#3a3357'; g.lineWidth = 2 * u; g.beginPath(); for (let j = 0; j < 10; j++) { const b = j / 10 * 6.283 - 1.57 + a, r = (j % 2 ? 6 : 13) * u; g.lineTo(Math.cos(b) * r, Math.sin(b) * r); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
    },
    look: () => ({ state, x: p.x, y: p.y, count: caught, busy: ['run', 'rest'].includes(state) }),
    stop() { stolen.el.classList.remove('stolen'); },
  };
  return self;
}
