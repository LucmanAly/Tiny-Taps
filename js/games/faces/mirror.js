// The dressing room: one big face in a mirror, every part there is in a tray,
// and all the time in the world. Tap a part and it goes where it belongs; drag
// it, or anything already on the face, to any place at all; back on the tray it
// comes off. The face is kept for this child and is the first star of the show.

import { quietMotion } from '../../engine/calm.js';
import { createFx } from '../../engine/fx.js';
import { wholeFace } from './cast.js';
import { createFace } from './face.js';
import { HEADS } from './heads.js';
import { drawPart, feeling, KINDS, PART, partsOf } from './parts.js';
import { createPen, INK } from './pen.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SOUND = { eyes: 'squeak', nose: 'honk', mouth: 'raspberry', hat: 'boing', extra: 'pop' };
const SIGN = { eyes: 'eyes-googly', nose: 'nose-clown', mouth: 'mouth-grin', hat: 'hat-top', extra: 'extra-glasses' };
const DICE = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="8" cy="8" r="1.7" fill="${INK}"/><circle cx="16" cy="8" r="1.7" fill="${INK}"/><circle cx="12" cy="12" r="1.7" fill="${INK}"/><circle cx="8" cy="16" r="1.7" fill="${INK}"/><circle cx="16" cy="16" r="1.7" fill="${INK}"/></svg>`;
const SWAP = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="9" r="6" fill="#7ed67e" stroke="${INK}" stroke-width="1.800"/><circle cx="16" cy="15" r="6" fill="#ffdcbf" stroke="${INK}" stroke-width="1.800"/><circle cx="14" cy="14" r="1" fill="${INK}"/><circle cx="18" cy="14" r="1" fill="${INK}"/><path d="M14 17Q16 18.800 18 17" fill="none" stroke="${INK}" stroke-width="1.300" stroke-linecap="round"/></svg>`;

export function openMirror(ctx, book) {
  const { stage, audio, setReprompt } = ctx;
  const shell = document.createElement('div');
  shell.className = 'fc-room';
  shell.innerHTML = `
    <div class="fc-glass"><canvas role="img" aria-label="Silly face"></canvas>
      <div class="fc-tools"><button class="fc-tool fc-swap" type="button" aria-label="Change head">${SWAP}</button><button class="fc-tool fc-dice" type="button" aria-label="Surprise face">${DICE}</button></div>
    </div>
    <div class="fc-tray-wrap"><div class="fc-kinds"></div><div class="fc-tray"></div></div>`;
  stage.append(shell);
  const glass = shell.querySelector('.fc-glass'), canvas = glass.querySelector('canvas'), g = canvas.getContext('2d');
  const kindsEl = shell.querySelector('.fc-kinds'), tray = shell.querySelector('.fc-tray'), wrap = shell.querySelector('.fc-tray-wrap');
  const world = { time: 0, w: 1, h: 1, dpr: Math.min(window.devicePixelRatio || 1, 2) }, fx = createFx(shell), holds = new Map(), timers = new Set();
  let alive = true, kind = 'eyes', face = createFace(world, book.own());
  const later = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); };
  const save = () => book.save(face.save());

  function size() {
    world.w = glass.clientWidth; world.h = glass.clientHeight;
    canvas.width = Math.max(1, Math.floor(world.w * world.dpr)); canvas.height = Math.max(1, Math.floor(world.h * world.dpr));
    const s = Math.min(world.w / 226, world.h / 282);
    Object.assign(face, { s, x: world.w / 2, y: world.h - 114 * s, limbs: 0 });
    fx.resize();
  }
  const local = ev => { const b = canvas.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; };
  const over = (box, ev) => { const r = box.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; };

  function put(id, u, v) {
    const [x, y] = face.toScreen(u, v), b = canvas.getBoundingClientRect(), s = shell.getBoundingClientRect();
    face.stick(id, clamp(u, -10, 210), clamp(v, -30, 226));
    face.knock(u, v, 0, 0.5, quietMotion() ? 0.3 : 0.8);
    audio.slap(); fx.stars(x + b.left - s.left, y + b.top - s.top, 6, 40);
    if (PART.get(id).kind === 'mouth') { audio.giggle(); face.laugh(0.6); } else if (PART.get(id).kind === 'eyes') face.pop = 1;
    save();
  }

  /* ---- on the face: move a part, or pull the rubber ---- */

  canvas.addEventListener('pointerdown', ev => {
    ev.preventDefault();
    const [x, y] = local(ev), p = face.partAt(x, y);
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* best effort */ }
    if (p) { const [u, v] = face.toFace(x, y); holds.set(ev.pointerId, { p, x, y, du: p.x - u, dv: p.y - v, moved: false }); return; }
    if (!face.covers(x, y, 20)) { audio.pluck(Math.floor(Math.random() * 9)); fx.stars(ev.clientX - shell.getBoundingClientRect().left, ev.clientY - shell.getBoundingClientRect().top, 4, 20); return; }
    holds.set(ev.pointerId, { grip: face.grab(x, y), step: 0 });
    face.knock(...face.toFace(x, y), 0, 0.3, 0.4);
    audio[face.head.voice.poke]();
  });
  canvas.addEventListener('pointermove', ev => {
    const h = holds.get(ev.pointerId);
    if (!h) return;
    const [x, y] = local(ev);
    if (h.grip) { face.pull(h.grip, x, y); const step = Math.floor(face.pulled / 18); if (step > h.step) audio.strain(step * 3); h.step = step; return; }
    if (Math.hypot(x - h.x, y - h.y) > 8) h.moved = true;
    if (!h.moved) return;
    const [u, v] = face.toFace(x, y);
    h.p.x = clamp(u + h.du, -10, 210); h.p.y = clamp(v + h.dv, -30, 226);
    h.p.big = over(wrap, ev) ? 0.6 : 1.1;
  });
  const end = ev => {
    const h = holds.get(ev.pointerId);
    holds.delete(ev.pointerId);
    if (!h) return;
    if (h.grip) { if (face.letGo(h.grip) > 30) { audio.twang(); audio.giggle(); face.laugh(0.7); } return; }
    h.p.big = 1;
    if (!h.moved) { if (ev.type === 'pointerup') { face.react(h.p); audio[SOUND[PART.get(h.p.id).kind]](); } return; }
    if (ev.type === 'pointerup' && over(wrap, ev)) { face.remove(h.p); audio.pop(); } else { audio.slap(); face.knock(h.p.x, h.p.y, 0, 0.4, 0.5); }
    save();
  };
  for (const e of ['pointerup', 'pointercancel']) canvas.addEventListener(e, end);

  /* ---- the tray ---- */

  function picture(id, px) {
    const c = document.createElement('canvas'), k = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = Math.round(px * k); c.setAttribute('aria-hidden', 'true');
    drawPart(c.getContext('2d'), PART.get(id), c.width / 2, c.height / 2, c.width * 0.86, feeling({ t: 0.4 }));
    return c;
  }
  function kinds() {
    kindsEl.replaceChildren(...KINDS.map(k => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'fc-kind' + (k === kind ? ' selected' : ''); b.setAttribute('aria-label', `Show ${k}`);
      b.append(picture(SIGN[k], 54));
      b.addEventListener('pointerdown', () => { if (kind === k) return; kind = k; audio.pop(); kinds(); items(); });
      return b;
    }));
  }
  function items() {
    tray.scrollTo(0, 0);
    tray.replaceChildren(...partsOf(kind).map((part, n) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'fc-item pop-in'; b.style.animationDelay = `${n * 0.04}s`; b.setAttribute('aria-label', 'Put this on the face');
      b.append(picture(part.id, 96));
      let press = null, ghost = null;
      b.addEventListener('pointerdown', ev => { press = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }; try { b.setPointerCapture(ev.pointerId); } catch (e) { /* best effort */ } });
      b.addEventListener('pointermove', ev => {
        if (!press || ev.pointerId !== press.id) return;
        if (!ghost && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 12) { ghost = document.createElement('div'); ghost.className = 'fc-ghost'; const px = Math.max(90, part.w * face.s), c = picture(part.id, px); c.style.width = c.style.height = `${px}px`; ghost.append(c); document.body.append(ghost); }
        if (ghost) { ghost.style.left = `${ev.clientX}px`; ghost.style.top = `${ev.clientY}px`; }
      });
      const up = ev => {
        if (!press || ev.pointerId !== press.id) return;
        const dragged = !!ghost;
        press = null; if (ghost) ghost.remove(); ghost = null;
        if (!alive || ev.type !== 'pointerup') return;
        if (!dragged) put(part.id, ...part.at); else if (over(canvas, ev)) put(part.id, ...face.toFace(...local(ev)));
      };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      return b;
    }));
  }

  shell.querySelector('.fc-swap').addEventListener('pointerdown', () => {
    face.base = HEADS[(HEADS.findIndex(h => h.id === face.base) + 1) % HEADS.length].id;
    face.jelly(8); audio.whoosh(); audio[face.head.voice.poke](); save();
  });
  // A whole surprise face, part by part.
  shell.querySelector('.fc-dice').addEventListener('pointerdown', () => {
    const { base, parts } = wholeFace(['eyes', 'nose', 'mouth', ...(Math.random() < 0.8 ? ['hat'] : []), ...(Math.random() < 0.6 ? ['extra'] : [])]), mine = {};
    face.parts.length = 0; face.base = Math.random() < 0.6 ? base : face.base; face.jelly(8); face.roll = mine;
    audio.rattleShake();
    parts.forEach((p, i) => later(140 + i * 140, () => { if (face.roll === mine) put(p.id, p.x, p.y); }));
  });

  let last = performance.now(), frame = 0;
  function tick(now) {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const dt = clamp((now - last) / 1000, 0, 0.05), { w, h, dpr } = world;
    last = now; world.time += dt;
    const f = [...holds.values()].find(o => o.p);
    face.look = f ? face.toScreen(f.p.x, f.p.y) : null;
    face.update(dt);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    // The mirror, with light bulbs around it.
    const u = Math.min(w, h) / 340, cx = w / 2, cy = h * 0.52, rx = Math.min(w * 0.49, h * 0.52) - 9 * u, ry = h * 0.47 - 6 * u, p = createPen(g);
    p.ell(cx, cy, rx, ry, '#ffcf4a', INK, 4 * u); p.ell(cx, cy, rx - 13 * u, ry - 13 * u, '#dff3ff', INK, 3 * u);
    g.save(); g.globalAlpha = 0.7; g.strokeStyle = '#ffffff'; g.lineWidth = 15 * u; g.lineCap = 'round'; g.beginPath(); g.ellipse(cx, cy, rx - 34 * u, ry - 34 * u, 0, 3.5, 4.1); g.stroke(); g.restore();
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832 + 0.2; p.ell(cx + Math.cos(a) * (rx - 6 * u), cy + Math.sin(a) * (ry - 6 * u), 5.4 * u, 5.4 * u, (Math.floor(world.time * 1.6) + i) % 2 ? '#fff8d8' : '#ffffff', INK, 1.8 * u); }
    face.draw(g);
  }

  kinds(); items(); size();
  const watch = new ResizeObserver(() => { if (alive) size(); });
  watch.observe(glass);
  frame = requestAnimationFrame(tick);
  setReprompt(null);   // free play: it never nags
  shell.look = () => { const b = canvas.getBoundingClientRect(); return { face: face.save(), parts: face.parts.map(p => { const [x, y] = face.toScreen(p.x, p.y); return { id: p.id, x: x + b.left, y: y + b.top }; }) }; };

  return () => {
    alive = false;
    cancelAnimationFrame(frame); watch.disconnect(); timers.forEach(clearTimeout); timers.clear();
    fx.stop(); document.querySelectorAll('.fc-ghost').forEach(n => n.remove()); shell.remove();
  };
}
