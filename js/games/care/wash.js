// Step one: the animal jumps into the tub covered in mud. Rubbing (or just
// tapping) with the sponge clears it splat by splat, then a shower rinses
// off the suds.

import { drawing } from '../../engine/storybook.js';
import { shower, sponge } from './art.js';

const SPLATS = [5, 7, 9];      // by level
const DOTS = 14;               // test points per splat
const CLEAN_ENOUGH = 0.5;      // share of a splat's points; the rest melts away
const BRUSH = 0.135;           // sponge radius, as a share of the animal

export function createWash(W) {
  const { audio, fx, root } = W;
  const tool = drawing(sponge(), 130, 'care-sponge');
  const head = drawing(shower(), 200, 'care-shower');
  root.append(tool, head);

  let mud = null, suds = null, art = null;   // canvases stacked on the animal
  let splats = [];
  let solid = () => false;  // is this fraction of the square part of the animal?
  let busy = true;
  const fingers = new Map();   // pointer id -> where it last rubbed
  let lastSqueak = 0;
  let finished = null;
  let round = 0;

  const canvas = (size, className) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    if (className) c.className = className;
    return c;
  };

  function readShape() {
    const p = canvas(64).getContext('2d', { willReadFrequently: true });
    p.drawImage(art, 0, 0, 64, 64);
    const alpha = p.getImageData(0, 0, 64, 64).data;
    solid = (x, y) => x >= 0 && y >= 0 && x < 1 && y < 1 && alpha[(Math.floor(y * 64) * 64 + Math.floor(x * 64)) * 4 + 3] > 128;
  }

  // Splats sit on the animal (never on its face, never under the water).
  function chooseSplats(a, count) {
    const spots = [];
    for (let y = 2; y < 45; y++) {
      for (let x = 2; x < 62; x++) {
        const fx0 = x / 64, fy = y / 64;
        const clearOfFace = Math.hypot(fx0 - a.face[0], fy - a.face[1]) > 0.2 && Math.hypot(fx0 - a.mouth[0], fy - a.mouth[1]) > 0.18;
        if (clearOfFace && solid(fx0, fy)) spots.push([fx0, fy]);
      }
    }
    const chosen = [];
    // Keep splats apart; relax the spacing for slim animals.
    for (let apart = 0.24; chosen.length < count && apart > 0.05; apart *= 0.8) {
      for (let tries = 0; tries < 60 && chosen.length < count; tries++) {
        const s = spots[Math.floor(Math.random() * spots.length)];
        if (s && chosen.every(c => Math.hypot(c.x - s[0], c.y - s[1]) > apart)) {
          chosen.push({ x: s[0], y: s[1], r: 0.082 + Math.random() * 0.035, done: false });
        }
      }
    }
    for (const c of chosen) {
      c.dots = [];
      for (let i = 0; i < DOTS; i++) {
        const angle = i * 2.4, d = c.r * Math.sqrt((i + 0.5) / DOTS);
        const x = c.x + Math.cos(angle) * d, y = c.y + Math.sin(angle) * d;
        if (solid(x, y)) c.dots.push({ x, y, clean: false });
      }
    }
    return chosen.filter(c => c.dots.length > 2);
  }

  function paintMud() {
    const g = mud.getContext('2d'), n = mud.width;
    g.clearRect(0, 0, n, n);
    for (const s of splats) {
      const cx = s.x * n, cy = s.y * n, r = s.r * n;
      const lobe = (i, d, k) => { g.beginPath(); g.arc(cx + Math.cos(i * 0.9) * r * d, cy + Math.sin(i * 0.9) * r * d, r * k, 0, 7); g.fill(); };
      g.fillStyle = '#553720';
      for (let i = 0; i < 7; i++) lobe(i, 0.74, 0.46 + (i % 3) * 0.07);
      g.fillStyle = '#7c5432';
      g.beginPath(); g.arc(cx, cy, r * 0.86, 0, 7); g.fill();
      for (let i = 0; i < 7; i++) lobe(i, 0.72, 0.38 + (i % 3) * 0.07);
      g.fillStyle = 'rgba(178, 134, 90, 0.75)';
      g.beginPath(); g.ellipse(cx - r * 0.3, cy - r * 0.38, r * 0.34, r * 0.18, -0.6, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(art, 0, 0, n, n);
    g.globalCompositeOperation = 'source-over';
  }

  function dab(ctx2, x, y, r) {
    const g = ctx2, soft = g.createRadialGradient(x, y, r * 0.45, x, y, r);
    soft.addColorStop(0, 'rgba(0,0,0,1)'); soft.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = soft;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.globalCompositeOperation = 'source-over';
  }

  function foam(x, y, r, count) {
    const g = suds.getContext('2d'), n = suds.width;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 7, d = Math.random() * r;
      const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d;
      if (!solid(bx / n, by / n)) continue;
      const br = n * (0.014 + Math.random() * 0.026);
      g.fillStyle = Math.random() < 0.3 ? '#e3f5ff' : '#ffffff';
      g.strokeStyle = 'rgba(150, 205, 232, 0.9)';
      g.lineWidth = n * 0.003;
      g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.stroke();
    }
  }

  // Washes a round spot at client (x, y); returns true if it hit the animal.
  function scrub(x, y, power) {
    const r = W.actor.el.getBoundingClientRect();
    const fx0 = (x - r.left) / r.width, fy = (y - r.top) / r.height;
    if (fx0 < -0.08 || fy < -0.08 || fx0 > 1.08 || fy > 0.86) return false;
    const n = mud.width, reach = BRUSH * power;
    dab(mud.getContext('2d'), fx0 * n, fy * n, reach * n);
    foam(fx0 * n, fy * n, reach * n * 0.85, 4);
    for (const s of splats) {
      if (s.done) continue;
      let clean = 0;
      for (const d of s.dots) {
        if (!d.clean && Math.hypot(d.x - fx0, d.y - fy) < reach) d.clean = true;
        if (d.clean) clean++;
      }
      if (clean / s.dots.length >= CLEAN_ENOUGH) wipe(s, r);
    }
    root.dataset.mud = String(splats.filter(s => !s.done).length);
    return true;
  }

  function wipe(s, r) {
    s.done = true;
    const n = mud.width;
    dab(mud.getContext('2d'), s.x * n, s.y * n, s.r * n * 2);
    foam(s.x * n, s.y * n, s.r * n, 7);
    const x = r.left + s.x * r.width, y = r.top + s.y * r.height;
    fx.bubbles(x, y, 5, 15);
    fx.stars(x, y, 4, 40);
    audio.pop();
    if (splats.every(q => q.done)) rinse();
  }

  function squeak() {
    const now = performance.now();
    if (now - lastSqueak < 190) return;
    lastSqueak = now;
    audio.squeak();
  }

  const holdSponge = (x, y) => {
    tool.classList.remove('resting');
    tool.style.transform = `translate(${x}px, ${y}px) translate(-50%, -58%)`;
  };

  // With no finger on it, the sponge rubs the next splat to show how.
  function restSponge() {
    const next = splats.find(s => !s.done);
    if (!next || !W.actor) { tool.classList.remove('show'); return; }
    const p = W.actor.point([next.x, next.y]);
    tool.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -58%)`;
    tool.classList.add('show', 'resting');
  }

  function press(e) {
    if (busy) return false;
    if (e.isPrimary) fingers.clear();    // a new touch: forget any lost lift
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    holdSponge(e.clientX, e.clientY);
    if (scrub(e.clientX, e.clientY, 1.3)) {
      W.actor.react('squash');
      fx.bubbles(e.clientX, e.clientY, 3, 12);
      squeak();
      return true;
    }
    return false;       // a tap on the tub or the garden has its own fun
  }

  function move(e) {
    const from = fingers.get(e.pointerId);
    if (!from || busy) return;
    holdSponge(e.clientX, e.clientY);
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    const steps = Math.floor(Math.hypot(dx, dy) / (W.actor.size * BRUSH * 0.6));
    if (!steps) return;
    let hit = false;
    for (let i = 1; i <= steps && !busy; i++) hit = scrub(from.x + dx * i / steps, from.y + dy * i / steps, 1) || hit;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (hit) {
      squeak();
      if (Math.random() < 0.35) fx.bubbles(e.clientX, e.clientY, 1, 11);
    }
  }

  function release(e) {
    if (fingers.delete(e.pointerId)) W.later(900, () => { if (!fingers.size && !busy) restSponge(); });
  }

  function rinse() {
    busy = true;
    const mine = round;
    tool.classList.remove('show');
    mud.classList.add('care-melt');
    W.later(350, () => {
      if (mine !== round) return;
      head.classList.add('show');
      suds.classList.add('care-rinse');
      const pour = left => {
        if (!left || mine !== round) return;
        const r = W.actor.el.getBoundingClientRect(), s = head.getBoundingClientRect();
        fx.rain(s.left + s.width * 0.15, s.left + s.width * 0.85, s.bottom, 7);
        if (left % 2) fx.splash(r.left + r.width * (0.3 + Math.random() * 0.4), r.top + r.height * 0.3, 5, 0.5);
        audio.trickle();
        W.later(110, () => pour(left - 1));
      };
      pour(12);
    });
    W.later(1750, () => {
      if (mine !== round) return;
      head.classList.remove('show');
      const p = W.actor.point([0.5, 0.4]);
      W.actor.react('shake');
      fx.splash(p.x, p.y, 26, 1.1);
      fx.stars(p.x, p.y, 12, W.actor.size * 0.4);
      audio.sparkle();
      W.actor.say();
      finished(p);
    });
  }

  function layout() {
    const { m } = W;
    const s = W.actor ? W.actor.size : m.wash.size;
    W.place(tool, 0, 0, s * 0.34);
    W.place(head, m.wash.x - s * 0.24, 0, s * 0.48);
    if (!busy && !fingers.size) restSponge();
  }

  return {
    async begin(level, done) {
      const mine = ++round;
      busy = true;
      fingers.clear();
      finished = done;
      const actor = W.actor;
      await actor.img.decode().catch(() => {});
      if (!W.alive || mine !== round) return;
      art = actor.img;
      const n = Math.min(720, Math.round(W.m.wash.size * Math.min(window.devicePixelRatio || 1, 2)));
      mud = canvas(n, 'care-mud');
      suds = canvas(n, 'care-suds');
      actor.layers.append(mud, suds);
      readShape();
      splats = chooseSplats(actor.animal, SPLATS[level - 1]);
      paintMud();
      root.dataset.mud = String(splats.length);
      W.setStep('wash');
      W.showTub(true);
      W.press = press; W.move = move; W.release = release; W.layout = layout;
      layout();
      // In it jumps, from the side, with a great splash.
      actor.moveTo(() => W.m.wash, { ms: 760 });
      actor.react('leap');
      audio.whoosh();
      W.later(700, () => {
        if (mine !== round) return;
        const { x, tubBottom, tubH, tubW } = W.m.wash;
        fx.splash(x - tubW * 0.2, tubBottom - tubH * 0.75, 14, 1.1);
        fx.splash(x + tubW * 0.2, tubBottom - tubH * 0.75, 14, 1.1);
        fx.mud(x, tubBottom - tubH, 10);
        audio.splash();
        actor.say();
        busy = false;
        restSponge();
      });
    },
    hint() { if (!busy) { fingers.clear(); restSponge(); W.actor.react('hop'); audio.squeak(); } },
    end() {
      round++;
      W.press = W.move = W.release = W.layout = null;
      tool.classList.remove('show', 'resting');
      if (mud) { mud.remove(); suds.remove(); mud = suds = null; }
      delete root.dataset.mud;
    },
  };
}
