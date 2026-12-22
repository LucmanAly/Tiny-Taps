// Step one: the animal jumps into the tub covered in mud. The sponge takes
// mud off exactly where it goes, in its own shape. Then the shower comes down
// and waits: it only pours while a finger holds it, and rinses what it is over.

import { shower, sponge } from './art.js';
import { drawing } from '../../engine/storybook.js';

const SPLATS = [5, 7, 9];      // by level
const GRID = 80;               // mud and suds are tracked on this many cells a side
const SPONGE = { rx: 0.15, ry: 0.12 };   // what it wipes, as shares of the animal
const TAP = 1.2;               // a tap presses the sponge flatter and wider
const SPLAT_DONE = 0.93;       // of a splat's mud; the last specks then melt
const RINSED = 0.92;           // of all the suds
const TAP_POUR = 900;          // ms a quick tap keeps the water running

export function createWash(W) {
  const { audio, fx, root } = W;
  const tool = document.createElement('div');
  tool.className = 'care-sponge';
  tool.appendChild(drawing(sponge(), 130));
  const head = document.createElement('div');
  head.className = 'care-shower';
  head.appendChild(drawing(shower(), 200));
  root.append(tool, head);

  let mud = null, suds = null, art = null;   // canvases stacked on the animal
  let splats = [];
  let cells = [];           // every muddy cell: { x, y, splat, clean }
  let soapy = new Map();    // cell number -> how long it has been under water
  let mostSoap = 0;
  let solid = () => false;  // is this fraction of the square part of the animal?
  let phase = 'off';        // off | scrub | rinse
  const fingers = new Map();   // pointer id -> where it last was
  let nozzle = { x: 0, y: 0 };
  let pouring = false, pourUntil = 0;
  let lastSound = 0;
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
    for (let y = 2; y < 41; y++) {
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
          chosen.push({ x: s[0], y: s[1], r: 0.082 + Math.random() * 0.035, total: 0, left: 0, done: false });
        }
      }
    }
    return chosen;
  }

  // Reads back the painted mud, so what counts is exactly what can be seen:
  // every muddy cell above the foam, each belonging to its nearest splat.
  function readMud() {
    const probe = canvas(GRID).getContext('2d', { willReadFrequently: true });
    probe.drawImage(mud, 0, 0, GRID, GRID);
    const alpha = probe.getImageData(0, 0, GRID, GRID).data;
    const { tubH, size } = W.m.wash;
    const foamLine = 0.95 - 0.35 * tubH / size;
    cells = [];
    for (let j = 0; j < GRID * foamLine; j++) {
      for (let i = 0; i < GRID; i++) {
        if (alpha[(j * GRID + i) * 4 + 3] < 110) continue;
        const x = (i + 0.5) / GRID, y = (j + 0.5) / GRID;
        let splat = null, best = Infinity;
        for (const s of splats) {
          const d = Math.hypot(s.x - x, s.y - y) / s.r;
          if (d < best) { best = d; splat = s; }
        }
        splat.total++;
        cells.push({ x, y, splat, clean: false });
      }
    }
    splats = splats.filter(s => s.total > 3);
    for (const s of splats) s.left = s.total;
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

  // Wipes the path a sponge takes between two points (fractions).
  function erase(from, to, power) {
    const g = mud.getContext('2d'), n = mud.width, squash = SPONGE.ry / SPONGE.rx;
    g.save();
    g.scale(1, squash);
    g.globalCompositeOperation = 'destination-out';
    g.lineCap = 'round';
    for (const [width, alpha] of [[2, 0.4], [1.84, 1]]) {      // a slightly soft edge
      g.globalAlpha = alpha;
      g.lineWidth = SPONGE.rx * power * n * width;
      g.beginPath();
      g.moveTo(from.x * n, from.y * n / squash);
      g.lineTo(to.x * n + 0.01, to.y * n / squash);
      g.stroke();
    }
    g.restore();
  }

  function foam(x, y, spread, count) {
    const g = suds.getContext('2d'), n = suds.width;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 7, d = Math.sqrt(Math.random()) * spread;
      const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d * 0.8;
      if (!solid(bx, by)) continue;
      const br = 0.014 + Math.random() * 0.026;
      g.fillStyle = Math.random() < 0.3 ? '#e3f5ff' : '#ffffff';
      g.strokeStyle = 'rgba(150, 205, 232, 0.9)';
      g.lineWidth = n * 0.003;
      g.beginPath(); g.arc(bx * n, by * n, br * n, 0, 7); g.fill(); g.stroke();
      for (const [cx, cy] of [[bx, by], [bx - br, by], [bx + br, by], [bx, by - br], [bx, by + br]]) {
        soapy.set(Math.floor(cy * GRID) * GRID + Math.floor(cx * GRID), 0);
      }
    }
    mostSoap = Math.max(mostSoap, soapy.size);
  }

  // Client coordinates as fractions of the animal, as it stands right now.
  function onAnimal(x, y) {
    const r = mud.getBoundingClientRect();
    return { x: (x - r.left) / r.width, y: (y - r.top) / r.height };
  }

  // Rubs from one client point to another; true if it touched the animal.
  function scrub(ax, ay, bx, by, power) {
    const from = onAnimal(ax, ay), to = onAnimal(bx, by);
    if (to.x < -0.1 || to.x > 1.1 || to.y < -0.1 || to.y > 0.9) return false;
    erase(from, to, power);
    foam(to.x, to.y, SPONGE.rx * power * 0.85, 4);
    // Which muddy cells did the sponge pass over? (Distance to the path, with
    // height stretched so that the sponge's oval becomes a circle.)
    const k = SPONGE.rx / SPONGE.ry, reach = SPONGE.rx * power;
    const vx = to.x - from.x, vy = (to.y - from.y) * k, len = vx * vx + vy * vy;
    let hit = false;
    for (const c of cells) {
      if (c.clean) continue;
      const px = c.x - from.x, py = (c.y - from.y) * k;
      const t = len ? Math.max(0, Math.min(1, (px * vx + py * vy) / len)) : 0;
      if (Math.hypot(px - vx * t, py - vy * t) > reach) continue;
      c.clean = true;
      c.splat.left--;
      hit = true;
    }
    if (hit) {
      for (const s of splats) if (!s.done && 1 - s.left / s.total >= SPLAT_DONE) finishSplat(s);
      root.dataset.mud = String(splats.filter(s => !s.done).length);
    }
    return true;
  }

  // Only specks are left of this splat: they melt, and it goes with a pop.
  function finishSplat(s) {
    s.done = true;
    const specks = cells.filter(c => c.splat === s && !c.clean);
    for (const c of specks) c.clean = true;
    const g = mud.getContext('2d'), n = mud.width;
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (const c of specks) { g.beginPath(); g.arc(c.x * n, c.y * n, n * 1.6 / GRID, 0, 7); g.fill(); }
    g.restore();
    const r = mud.getBoundingClientRect();
    const x = r.left + s.x * r.width, y = r.top + s.y * r.height;
    fx.bubbles(x, y, 5, 15);
    fx.stars(x, y, 4, 40);
    audio.pop();
    if (splats.every(q => q.done)) readyToRinse();
  }

  function sound(name, gap) {
    const now = performance.now();
    if (now - lastSound < gap) return;
    lastSound = now;
    audio[name]();
  }

  const holdSponge = (x, y) => {
    tool.classList.add('show');
    tool.classList.remove('resting');
    tool.style.transform = `translate(${x}px, ${y}px) translate(-50%, -52%)`;
  };

  // With no finger on it, the sponge rubs some mud that is left to show how.
  function restSponge() {
    const left = cells.filter(c => !c.clean && !c.splat.done);
    if (!left.length || !W.actor) { tool.classList.remove('show'); return; }
    const target = left[0].splat, own = left.filter(c => c.splat === target);
    const mid = { x: own.reduce((n, c) => n + c.x, 0) / own.length, y: own.reduce((n, c) => n + c.y, 0) / own.length };
    const spot = own.reduce((a, c) => (Math.hypot(c.x - mid.x, c.y - mid.y) < Math.hypot(a.x - mid.x, a.y - mid.y) ? c : a));
    const p = W.actor.point([spot.x, spot.y]);
    tool.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -52%)`;
    tool.classList.add('show', 'resting');
  }

  /* ---- the shower ---- */

  const headSize = () => ({ w: W.actor.size * 0.5, h: W.actor.size * 0.5 * (190 / 180) });

  // The nozzle follows the finger sideways and stays above the animal.
  function aim(x, y) {
    const { h } = headSize();
    const lowest = W.m.wash.foot - W.m.wash.size * 0.86;
    nozzle = { x, y: Math.max(h * 0.45, Math.min(y + h * 0.4, lowest)) };
    head.style.transform = `translate(${nozzle.x}px, ${nozzle.y}px) translate(-50%, -88%)`;
  }

  // Where the suds are thickest: the middle of the best strip one pour wide.
  function soapiest() {
    const strip = new Array(GRID).fill(0);
    for (const k of soapy.keys()) strip[k % GRID]++;
    const half = Math.round(GRID * 0.2);
    let best = 0.5, most = 0;
    for (let c = half; c < GRID - half; c++) {
      let n = 0;
      for (let i = c - half; i <= c + half; i++) n += strip[i];
      if (n > most) { most = n; best = (c + 0.5) / GRID; }
    }
    return best;
  }

  // Waits there, swaying, until somebody takes it.
  function restShower() {
    aim(W.actor.point([soapiest(), 0]).x, Infinity);
    head.classList.remove('held');
    head.classList.add('show');
  }

  function readyToRinse() {
    phase = 'rinse';
    fingers.clear();
    tool.classList.remove('show');
    root.dataset.wash = 'rinse';
    mud.classList.add('care-melt');
    restShower();
    audio.greet();
  }

  function takeShower(e) {
    head.classList.add('held');
    aim(e.clientX, e.clientY);
    pourUntil = performance.now() + TAP_POUR;
    if (!pouring) { pouring = true; audio.trickle(); pour(round, 0); }
  }

  function pour(mine, tick) {
    if (mine !== round || phase !== 'rinse') { pouring = false; return; }
    if (!fingers.size && performance.now() > pourUntil) { pouring = false; restShower(); return; }
    const { w } = headSize(), half = w * 0.42;
    fx.rain(nozzle.x - half, nozzle.x + half, nozzle.y, 4);
    sound('trickle', 130);
    if (tick > 2) rinseUnder(half, tick);      // the first drops are still falling
    W.later(60, () => pour(mine, tick + 1));
  }

  function rinseUnder(half, tick) {
    const r = suds.getBoundingClientRect(), n = suds.width;
    const a = (nozzle.x - half - r.left) / r.width, b = (nozzle.x + half - r.left) / r.width;
    const g = suds.getContext('2d');
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.32;
    // Wet all through the middle, fading out where the spray ends.
    const from = (a - 0.05) * n, to = (b + 0.05) * n, spray = g.createLinearGradient(from, 0, to, 0);
    for (const [at, k] of [[0, 0], [0.16, 1], [0.84, 1], [1, 0]]) spray.addColorStop(at, `rgba(0, 0, 0, ${k})`);
    g.fillStyle = spray;
    g.fillRect(from, 0, to - from, n);
    g.restore();
    for (const [k, wet] of soapy) {
      const x = (k % GRID + 0.5) / GRID;
      if (x < a || x > b) continue;
      if (wet >= 5) soapy.delete(k);
      else soapy.set(k, wet + 1);
    }
    if (tick % 3 === 0 && b > 0 && a < 1) fx.splash(nozzle.x, r.top + r.height * 0.3, 3, 0.45);
    root.dataset.suds = String(soapy.size);
    if (soapy.size <= mostSoap * (1 - RINSED)) allClean();
  }

  function allClean() {
    phase = 'off';
    const mine = round;
    suds.classList.add('care-melt');
    W.later(350, () => {
      if (mine !== round) return;
      head.classList.remove('show', 'held');
      const p = W.actor.point([0.5, 0.4]);
      W.actor.react('shake');
      fx.splash(p.x, p.y, 26, 1.1);
      fx.stars(p.x, p.y, 12, W.actor.size * 0.4);
      audio.sparkle();
      W.actor.say();
      finished(p);
    });
  }

  /* ---- touches: a finger holds the sponge, then the shower ---- */

  function press(e) {
    if (phase === 'off') return false;
    if (e.isPrimary) fingers.clear();    // a new touch: forget any lost lift
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (phase === 'rinse') { takeShower(e); return true; }
    holdSponge(e.clientX, e.clientY);
    tool.classList.add('pressed');
    W.later(160, () => tool.classList.remove('pressed'));
    if (scrub(e.clientX, e.clientY, e.clientX, e.clientY, TAP)) {
      fx.bubbles(e.clientX, e.clientY, 3, 12);
      sound('squeak', 190);
      return true;
    }
    return false;       // a tap on the tub or the garden has its own fun
  }

  function move(e) {
    const from = fingers.get(e.pointerId);
    if (!from) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (phase === 'rinse') { aim(e.clientX, e.clientY); return; }
    if (phase !== 'scrub') return;
    holdSponge(e.clientX, e.clientY);
    if (scrub(from.x, from.y, e.clientX, e.clientY, 1)) {
      sound('squeak', 190);
      if (Math.random() < 0.25) fx.bubbles(e.clientX, e.clientY, 1, 11);
    }
  }

  function release(e) {
    if (fingers.delete(e.pointerId)) W.later(500, () => { if (!fingers.size && phase === 'scrub') restSponge(); });
  }

  function layout() {
    const size = W.actor ? W.actor.size : W.m.wash.size;
    W.place(tool, 0, 0, size * 0.32);
    W.place(head, 0, 0, size * 0.5);
    if (phase === 'scrub' && !fingers.size) restSponge();
    if (phase === 'rinse' && !fingers.size) restShower();
  }

  return {
    async begin(level, done) {
      const mine = ++round;
      phase = 'off';
      pouring = false;
      fingers.clear();
      soapy = new Map();
      mostSoap = 0;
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
      readMud();
      root.dataset.wash = 'scrub';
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
        phase = 'scrub';
        restSponge();
      });
    },
    hint() {
      fingers.clear();
      if (phase === 'scrub') { restSponge(); W.actor.react('hop'); audio.squeak(); }
      if (phase === 'rinse') { restShower(); head.classList.remove('call'); void head.offsetWidth; head.classList.add('call'); audio.greet(); }
    },
    end() {
      round++;
      phase = 'off';
      W.press = W.move = W.release = W.layout = null;
      tool.classList.remove('show', 'resting');
      head.classList.remove('show', 'held', 'call');
      if (mud) { mud.remove(); suds.remove(); mud = suds = null; }
      for (const key of ['mud', 'suds', 'wash']) delete root.dataset[key];
    },
  };
}
