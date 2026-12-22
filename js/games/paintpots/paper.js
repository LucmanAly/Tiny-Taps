// Finger painting: one big sheet of paper, four pots of paint and as many
// fingers as there are. Wherever two paints meet they mix right there, under
// the finger: yellow over red turns orange. The sponge makes a new sheet.

import { quietMotion } from '../../engine/calm.js';
import { createFx } from '../../engine/fx.js';
import { rasterize } from '../../engine/storybook.js';
import { tinArt } from './art.js';
import { COLORS, mixOf } from './cast.js';
import { createCreature } from './creature.js';
import { measure } from './layout.js';

const PAINTS = ['red', 'yellow', 'blue', 'white'];
const NOTES = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
// What each spot of paper looks like: 5 kinds of first paint times 5 of second.
const LOOK = Array.from({ length: 25 }, (_, i) => {
  const a = PAINTS[Math.floor(i / 5) - 1], b = PAINTS[i % 5 - 1];
  return a ? rgb(COLORS[b ? mixOf(a, b) : a].color) : null;
});

export function openPaper(ctx) {
  const { stage, audio, setReprompt } = ctx;
  const root = document.createElement('div');
  root.className = 'pp pp-paper';
  const canvas = document.createElement('canvas');
  canvas.className = 'pp-play';
  root.append(canvas);
  stage.append(root);
  const g = canvas.getContext('2d'), sheet = document.createElement('canvas'), q = sheet.getContext('2d', { willReadFrequently: true });
  const fingers = new Map();
  let alive = true, pots = [], tins = {}, chosen = 'red', wet = null, cols = 0, rows = 0, scale = 1, wiping = 0, strokes = 0, hint = 0, sponge = { x: 0, y: 0, r: 40 }, L = null, visit = 0;
  const world = {
    w: 0, h: 0, small: 1, time: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), quiet: quietMotion(), audio, L: null,
    paint(p, sprite, x, y, k = 1) { if (!sprite) return; const [vx, vy, vw, vh] = sprite.vb; p.drawImage(sprite.canvas, x + vx * k, y + vy * k, vw * k, vh * k); },
    finger: () => [...fingers.values()].pop() || null,
    toward: (from, f) => { const d = Math.hypot(f.x - from.x, f.y - from.y) || 1; return [(f.x - from.x) / d, (f.y - from.y) / d]; },
  };
  const fx = world.fx = createFx(root);

  async function size() {
    const mine = ++visit;
    world.w = stage.clientWidth; world.h = stage.clientHeight; world.small = Math.min(world.w, world.h);
    canvas.width = Math.floor(world.w * world.dpr); canvas.height = Math.floor(world.h * world.dpr);
    const pad = getComputedStyle(root), px = side => parseFloat(pad[`padding${side}`]) || 0;
    L = world.L = measure(world.w, world.h, { top: px('Top'), bottom: px('Bottom'), left: px('Left'), right: px('Right') });
    // One spot of paper is a little smaller than a pixel of a small phone.
    scale = Math.min(1.5, Math.sqrt(1.1e6 / (world.w * world.h)));
    cols = Math.ceil(world.w * scale); rows = Math.ceil(world.h * scale);
    sheet.width = cols; sheet.height = rows; wet = new Uint8Array(cols * rows);
    const r = Math.min(40 * L.u, (world.w - 20 * L.u) / 5 / 2.4), y = world.h - L.pad.bottom - r - 6 * L.u, gap = Math.min((world.w - 12 * L.u) / 5, r * 3), x0 = world.w / 2 - gap * 2;
    const got = await Promise.all(PAINTS.map(id => rasterize(tinArt(id), r * world.dpr)));
    if (!alive || mine !== visit) return;
    tins = Object.fromEntries(PAINTS.map((id, i) => [id, got[i]]));
    pots = PAINTS.map((id, i) => { const c = createCreature(world, id, { x: x0 + i * gap, y }, r, tins[id]); c.welcome(0.1 + i * 0.12); return c; });
    sponge = { x: x0 + 4 * gap, y: y + r * 0.2, r: r * 0.9 };
  }

  // A wet dab. Paint stays what it is on white paper, mixes once with another,
  // and covers a mixture it has nothing to do with.
  function dab(x, y, r, id) {
    const c = PAINTS.indexOf(id) + 1, cx = x * scale, cy = y * scale, R = r * scale;
    const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(cols, Math.ceil(cx + R)), y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(rows, Math.ceil(cy + R));
    if (x1 <= x0 || y1 <= y0) return null;
    const img = q.getImageData(x0, y0, x1 - x0, y1 - y0), d = img.data;
    let made = id;
    for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
      const far = Math.hypot(px - cx, py - cy) / R;
      if (far > 1) continue;
      const i = py * cols + px, was = wet[i], a = Math.floor(was / 5), b = was % 5;
      const now = !a ? c * 5 : a === c || b === c ? was : b ? c * 5 : was + c;
      if (now !== was) wet[i] = now;
      const [R0, G0, B0] = LOOK[now], k = ((py - y0) * (x1 - x0) + px - x0) * 4, grain = 1 - ((px * 7 + py * 13) % 11) * 0.004 - far * far * 0.05, edge = Math.min(255, (1 - far) * R * 200);
      d[k] = R0 * grain; d[k + 1] = G0 * grain; d[k + 2] = B0 * grain; d[k + 3] = Math.max(d[k + 3], edge);
      if (far < 0.3 && now % 5) made = mixOf(PAINTS[Math.floor(now / 5) - 1], PAINTS[now % 5 - 1]);
    }
    q.putImageData(img, x0, y0);
    return made;
  }
  function paintTo(f, x, y) {
    const r = world.small * 0.062, way = Math.hypot(x - f.x, y - f.y), n = Math.max(1, Math.ceil(way / (r * 0.4)));
    let made = null;
    for (let i = 1; i <= Math.min(n, 60); i++) made = dab(f.x + (x - f.x) * i / Math.min(n, 60), f.y + (y - f.y) * i / Math.min(n, 60), r, f.id);
    f.x = x; f.y = y; strokes++;
    // A new color says its name, once each time it turns up.
    if (made && made !== f.id && made !== f.made) { const { word } = COLORS[made]; if (word) audio.playVoice(`word:${word}`, { channel: 'word' }); fx.burst(x, y, COLORS[made].color, 20, 7); pots.forEach(c => c.giggle(1)); }
    if (made) f.made = made;
    f.way += way;
    if (f.way > world.small * 0.13) { f.way = 0; audio.note(NOTES[Math.min(7, Math.max(0, Math.floor((1 - y / world.h) * 8)))]); }
  }

  const spot = ev => { const b = canvas.getBoundingClientRect(); return [(ev.clientX - b.left) * world.w / b.width, (ev.clientY - b.top) * world.h / b.height]; };
  function down(ev) {
    ev.preventDefault();
    const [x, y] = spot(ev);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* a finger already gone */ }
    hint = 0;
    const c = pots.find(o => o.covers(x, y));
    if (c) { chosen = c.id; root.dataset.paint = chosen; c.squish(1.3); c.bounce(1.4); c.giggle(1); audio.spring(PAINTS.indexOf(c.id) * 3); fx.burst(x, y, COLORS[c.id].color, 24, 8); return; }
    if (Math.hypot(x - sponge.x, y - sponge.y) < sponge.r * 1.35) { if (!wiping) { wiping = 0.001; audio.drain(); audio.squeak(); fx.bubbles(sponge.x, sponge.y, 10, 18 * L.u); } return; }
    if (wiping) return;
    const f = { x, y, id: chosen, made: null, way: 0 };
    fingers.set(ev.pointerId, f);
    audio.puff(PAINTS.indexOf(chosen) * 3);
    paintTo(f, x, y);
  }
  function move(ev) { const f = fingers.get(ev.pointerId); if (f && !wiping) paintTo(f, ...spot(ev)); }
  function up(ev) { fingers.delete(ev.pointerId); }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  function draw() {
    const { w, h, dpr, time } = world;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#dfe8fa'; g.fillRect(0, 0, w, h);
    // A dotted sheet, a little blue so that white paint shows on it too.
    g.fillStyle = '#cbd8f3'; const step = 26 * (L ? L.u : 1); for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) g.fillRect(x, y, 2.5, 2.5);
    if (!L) return;
    g.imageSmoothingQuality = 'high';
    if (wiping) { g.globalAlpha = Math.max(0, 1 - wiping * 1.1); g.drawImage(sheet, 0, wiping * wiping * h, w, h); g.globalAlpha = 1; }
    else g.drawImage(sheet, 0, 0, w, h);
    for (const c of pots) {
      if (c.id === chosen) { g.fillStyle = 'rgba(255, 217, 60, 0.55)'; g.beginPath(); g.ellipse(c.home.x, c.home.y + c.r * 0.2, c.r * 1.35, c.r * 1.2, 0, 0, 7); g.fill(); }
      c.drawTin(g); c.draw(g);
    }
    const { x, y, r } = sponge, u = L.u;
    g.save(); g.translate(x, y); g.rotate(Math.sin(time * 1.6) * 0.06);
    g.fillStyle = '#ffd45e'; g.strokeStyle = '#b98a1c'; g.lineWidth = 3 * u; g.beginPath(); if (g.roundRect) g.roundRect(-r, -r * 0.62, r * 2, r * 1.24, r * 0.3); else g.rect(-r, -r * 0.62, r * 2, r * 1.24); g.fill(); g.stroke();
    g.fillStyle = '#e8b432'; for (const [a, b, d] of [[-0.6, -0.2, 0.13], [-0.2, 0.24, 0.1], [0.25, -0.24, 0.15], [0.62, 0.16, 0.1], [-0.66, 0.3, 0.07]]) { g.beginPath(); g.ellipse(a * r, b * r, d * r, d * r * 0.8, 0, 0, 7); g.fill(); }
    g.fillStyle = '#ffffff'; g.strokeStyle = '#9ccbe8'; g.lineWidth = 2 * u; for (const [a, b, d] of [[-0.75, -0.62, 0.26], [-0.3, -0.76, 0.32], [0.24, -0.7, 0.27], [0.7, -0.6, 0.2]]) { g.beginPath(); g.arc(a * r, b * r, d * r, 0, 7); g.fill(); g.stroke(); }
    g.restore();
    if (hint > 0) { const k = (time * 0.9) % 1; g.globalAlpha = 1 - k; g.strokeStyle = '#ffd93c'; g.lineWidth = 7 * u; g.beginPath(); g.arc(w / 2, h * 0.42, world.small * 0.13 * (0.5 + k), 0, 7); g.stroke(); g.globalAlpha = 1; }
  }
  let last = performance.now(), frame = 0;
  function tick(now) {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now; world.time += dt; hint = Math.max(0, hint - dt);
    if (wiping) { wiping += dt * 1.3; if (wiping >= 1) { wiping = 0; strokes = 0; q.clearRect(0, 0, cols, rows); wet.fill(0); audio.chime(); } }
    pots.forEach(c => c.update(dt));
    draw();
  }
  let resizeTimer = 0;
  // Turned: a new sheet. A Safari toolbar only changes the height a little.
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!alive || !stage.clientWidth || (stage.clientWidth === world.w && Math.abs(stage.clientHeight / world.h - 1) < 0.16)) return;
      fingers.clear(); size(); fx.resize();
    }, 150);
  }
  window.addEventListener('resize', onResize);
  setReprompt(() => { hint = 2.4; pots.forEach(c => { c.ask = 2; c.bounce(1); }); });

  size();
  root.dataset.paint = chosen;
  frame = requestAnimationFrame(tick);
  // For the browser tests: the color of the paper at a point, and the pots.
  root.look = () => ({ pots: pots.map(c => ({ id: c.id, x: c.home.x, y: c.home.y })), sponge, strokes, wiping: wiping > 0, chosen });
  root.colorAt = (x, y) => { const v = wet[Math.floor(y * scale) * cols + Math.floor(x * scale)]; return v ? (v % 5 ? mixOf(PAINTS[Math.floor(v / 5) - 1], PAINTS[v % 5 - 1]) : PAINTS[v / 5 - 1]) : null; };

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
    audio.stopPlayback();
    fx.stop();
    root.remove();
  };
}
