// The helicopter. Somebody is stuck on the clock tower, in a tree, even on a
// cloud. The hook hangs where the finger is; whoever it touches holds on tight,
// and the next one holds on to them, until the whole chain dangles through
// town. Then the helicopter spins, and they all fly.

import { put } from '../../../engine/cutouts.js';
import { cloud, leafyTree, pine } from '../../../engine/scenery.js';
import { ink, painted, rng } from '../../../engine/storybook.js';
import { limb } from '../fleet.js';
import { clamp, drawSomeone, mix, moveSomeone, rand, someone, step } from './kit.js';

const towerArt = place => ({ vb: [-70, -420, 140, 430], body: painted(`<path d="M-44,0 V-330 H44 V0 Z" fill="${place.dark ? '#8f7ab8' : '#ffd9a0'}" ${ink(4)}/><path d="M-58,-330 H58 V-352 H-58 Z" fill="#d9705a" ${ink(4)}/><path d="M-44,-352 H44 L30,-384 H-30 Z" fill="#e8846c" ${ink(4)}/><rect x="-36" y="-396" width="72" height="13" rx="5" fill="#fff6e8" ${ink(3)}/>
  <circle cx="0" cy="-278" r="33" fill="#fff6e8" ${ink(4)}/><path d="M0,-278 V-300 M0,-278 L16,-268" stroke="#5a4a6b" stroke-width="6" stroke-linecap="round"/>${[0, 1, 2, 3].map(i => `<circle cx="${Math.cos(i * 1.571) * 25}" cy="${-278 + Math.sin(i * 1.571) * 25}" r="3" fill="#5a4a6b"/>`).join('')}
  <rect x="-15" y="-220" width="30" height="46" rx="15" fill="#6f8fd0" ${ink(3)}/><rect x="-15" y="-148" width="30" height="46" rx="15" fill="#6f8fd0" ${ink(3)}/><path d="M-20,0 V-48 Q0,-72 20,-48 V0 Z" fill="#a86a4a" ${ink(3)}/>`) });
const treeArt = place => ({ vb: [-100, -205, 200, 215], body: painted(place.snow ? pine(0, 0, 1.9) : leafyTree(0, 0, 1, rng(4), place.dark ? ['#3f7a78', '#4a8a84', '#356a6c'] : undefined)) });

// Perches from the easiest to the highest: [across, up, on what].
const PERCHES = {
  tall: [[0.2, 0.62, 'tree'], [0.78, 0.5, 'tower'], [0.32, 0.36, 'cloud'], [0.56, 0.74, 'tree'], [0.8, 0.27, 'cloud'], [0.16, 0.2, 'cloud']],
  wide: [[0.3, 0.6, 'tree'], [0.82, 0.42, 'tower'], [0.56, 0.4, 'cloud'], [0.68, 0.68, 'tree'], [0.4, 0.3, 'cloud'], [0.13, 0.46, 'cloud']],
};

export const lift = {
  friends: level => [4, 5, 6][level - 1],
  art: (L, place) => ({ tower: [towerArt(place), L.u], tree: [treeArt(place), L.u * 1.2], cloud: [cloud(...place.light), L.u] }),
  create(world, { art, pics, L }) {
    const { audio, fx, sparks } = world, u = L.u, S = world.small * (L.tall ? 0.25 : 0.23), gap = S * 0.66, rope = L.h * (L.tall ? 0.09 : 0.1), deep = L.ground - L.top;
    const waiting = pics.map((p, i) => { const [px, py, on] = PERCHES[L.tall ? 'tall' : 'wide'][i]; return { ...someone(p, L.w * px, L.top + deep * py, S), on }; });
    const park = { x: L.w * (L.tall ? 0.4 : 0.36), y: L.top + deep * (L.tall ? 0.2 : 0.24), k: L.park * (L.tall ? 0.72 : 0.8) };
    const pts = [], chain = [];
    let goal = null, over = 0, spin = 0, a = Math.PI / 2, flying = null;
    const job = {
      park, focus: { x: L.w * 0.5, y: L.top + deep * 0.52, r: Math.min(L.w * 0.56, deep * 0.5) }, live: false, done: false, ending: false, left: pics.length,
      start(rig) { job.rig = rig; const [bx, by] = rig.at(...rig.v.belly); for (let i = 0; i < 2; i++) pts.push({ x: bx, y: by + i * rope, px: bx, py: by + i * rope }); audio.chopChop(); },
      targets: () => waiting.filter(o => !o.gone).map(o => ({ x: o.x, y: o.y - S * 0.4, r: S * 0.6 })),
      down(x, y) { goal = { x, y }; return true; },
      move(x, y) { goal = { x, y }; },
      update(dt) {
        for (const o of waiting) if (!o.gone) { moveSomeone(o, dt, world); if (o.on === 'cloud') o.x += Math.sin(world.time * 0.7 + o.sway) * 7 * u * dt; }
        if (!job.live) return;
        const { rig } = job;
        if (flying) { freefall(dt); return; }
        world.pulse('chop', 0.95, () => audio.chopChop());
        const cx = job.ending ? L.w / 2 : goal ? goal.x - rig.v.belly[0] * rig.k * rig.flip : park.x, cy = job.ending ? L.top + deep * (L.tall ? 0.44 : 0.5) : goal ? clamp(goal.y - rope - 6 * u, L.top + 60 * u, L.ground - rope - 40 * u) : park.y;
        const dx = cx - rig.x, dy = cy - rig.y;
        rig.x += dx * Math.min(1, dt * 5.5); rig.y += dy * Math.min(1, dt * 5.5) + Math.sin(world.time * 4) * 0.4 * u;
        rig.rot = mix(rig.rot, clamp(dx * 0.0022 / u, -0.32, 0.32), Math.min(1, dt * 7));
        if (Math.abs(dx) > 24 * u && !job.ending) rig.flip = dx > 0 ? 1 : -1;
        rig.look = [0.4, 0.8];
        if (job.ending) { twirl(dt); return; }
        dangle(dt);
        // Whoever the hook, or the last one on the chain, comes near takes hold.
        for (const o of waiting) {
          if (o.gone) continue;
          const near = pts.slice(1).some(p => Math.hypot(p.x - o.x, p.y - (o.y - S * 0.55)) < S * 0.62);
          if (near) grab(o);
        }
      },
      draw(g, rig) {
        for (const o of waiting) perch(g, o);
        for (const o of waiting) if (!o.gone) drawSomeone(g, o, world);
        if (!rig) return;
        if (!flying) {
          for (let i = 0; i < pts.length - 1; i++) limb(g, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, 5 * u, '#ffd45e');
          rig.draw(g);
          const hook = pts[1];
          if (hook) { g.strokeStyle = '#6b4a3a'; g.lineWidth = 12 * u; g.beginPath(); g.arc(hook.x, hook.y + 10 * u, 13 * u, 0, 7); g.stroke(); g.strokeStyle = '#ff5f6d'; g.lineWidth = 7 * u; g.stroke(); }
          chain.forEach((o, i) => { const p = pts[i + 2], q = pts[i + 1]; if (p) put(g, o.pic.little, o.pic.box, (p.x + q.x) / 2, (p.y + q.y) / 2, S, { rot: Math.atan2(p.y - q.y, p.x - q.x) - Math.PI / 2, flip: o.flip }); });
        } else {
          rig.draw(g);
          for (const f of flying) if (!f.home) put(g, f.pic.little, f.pic.box, f.x, f.y, f.s, { rot: f.rot });
        }
      },
    };
    function perch(g, o) {
      if (o.on === 'cloud') { world.paint(g, art.cloud, o.x, o.y + 18 * u, S / 150); return; }
      const sprite = art[o.on], top = o.on === 'tower' ? 392 : 178, k = (L.kerb + 8 * u - o.y) / top;
      if (sprite) { g.save(); g.translate(o.x, L.kerb + 8 * u); g.scale(o.on === 'tower' ? Math.max(0.62 * u, Math.min(k, 1.2 * u)) : Math.min(k * 1.05, 1.3 * u), k); g.drawImage(sprite.canvas, ...sprite.vb); g.restore(); }
    }
    function grab(o) {
      o.gone = true; chain.push(o); job.left--;
      const last = pts[pts.length - 1];
      pts.push({ x: o.x, y: o.y, px: o.x - (last.x - last.px), py: o.y });
      audio.bell(chain.length * 2); audio.boing(); world.voiceOf(o.pic.card) || audio.giggle();
      fx.stars(o.x, o.y - S * 0.4, 12, S * 0.7); fx.hearts(o.x, o.y - S * 0.7, 3);
      job.rig.squash(0.9); job.rig.feel('laugh', 0.8); world.shake(5);
      if (!job.left) world.after(750, () => { job.ending = true; over = 0; job.rig.flip = 1; const e = pts[pts.length - 1], b = pts[0]; a = Math.atan2(e.y - b.y, e.x - b.x); audio.turbo(); });
    }
    // A chain under gravity: every link keeps its length.
    function dangle(dt) {
      const { rig } = job, sub = 2, h = dt / sub, long = i => i === 0 ? rope : gap;
      for (let n = 0; n < sub; n++) {
        [pts[0].x, pts[0].y] = rig.at(...rig.v.belly);
        for (let i = 1; i < pts.length; i++) { const p = pts[i], vx = (p.x - p.px) * 0.992, vy = (p.y - p.py) * 0.992; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 2300 * u * h * h; }
        for (let q = 0; q < 6; q++) for (let i = 0; i < pts.length - 1; i++) {
          const p = pts[i], o = pts[i + 1], dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) || 1, pull = (d - long(i)) / d;
          if (i) { p.x += dx * pull * 0.5; p.y += dy * pull * 0.5; o.x -= dx * pull * 0.5; o.y -= dy * pull * 0.5; } else { o.x -= dx * pull; o.y -= dy * pull; }
        }
        for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.y > L.ground) p.y = L.ground; p.x = clamp(p.x, -S, L.w + S); }
      }
    }
    // Round and round, faster and faster.
    function twirl(dt) {
      const { rig } = job;
      over += dt; spin = Math.min(15, spin + dt * 11);
      a += spin * dt;
      const [bx, by] = rig.at(...rig.v.belly);
      pts.forEach((p, i) => { const d = i === 0 ? 0 : rope + (i - 1) * gap * Math.min(1, (L.w * (L.tall ? 0.48 : 0.3)) / (rope + (pts.length - 2) * gap)), q = a - i * 0.1; p.x = bx + Math.cos(q) * d; p.y = by + Math.sin(q) * d; });
      rig.rot = Math.sin(world.time * 20) * 0.08;
      world.pulse('whirl', 0.26, () => audio.whoosh()); world.shake(4);
      if (over > 2) {
        audio.plummet(0.9); audio.tada();
        flying = chain.map((o, i) => { const p = pts[i + 2], q = a + Math.PI / 2 + rand(-0.4, 0.4), v = rand(900, 1300) * u; return { pic: o.pic, x: p.x, y: p.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v - 300 * u, s: S, rot: 0, vrot: rand(-9, 9), hits: 0 }; });
        over = 0; rig.rot = 0; rig.feel('dizzy', 1.6);
      }
    }
    // They bounce off the edges of the screen like rubber balls, then hop on.
    function freefall(dt) {
      const { rig } = job, was = over;
      over += dt;
      const grown = S * mix(1, L.tall ? 2.5 : 2.1, step(over, 0, 0.5));
      for (const f of flying) {
        if (f.home) continue;
        f.s = grown; f.vy += 900 * u * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vrot * dt;
        const r = f.s * 0.42;
        if ((f.x < r && f.vx < 0) || (f.x > L.w - r && f.vx > 0)) { f.vx *= -0.92; bump(f); }
        if (f.y < r && f.vy < 0) { f.vy *= -0.9; bump(f); }
        if (f.y > L.ground - r && f.vy > 0) { f.vy = -Math.max(700 * u, f.vy * 0.86); bump(f); }
      }
      rig.x = mix(rig.x, L.w / 2, dt * 3); rig.y = mix(rig.y, L.top + deep * 0.34, dt * 2);
      flying.forEach((f, i) => { const at = 2.3 + i * 0.3; if (was < at && over >= at) { f.home = true; rig.take(f.pic, f.x, f.y, f.s); audio.whoosh(); } });
      const end = 2.3 + flying.length * 0.3 + 0.9;
      if (was < end && over >= end) { audio.turbo(); rig.call(); rig.feel('laugh', 3); }
      if (over > end) { const k = over - end; rig.x += k * 1500 * u * dt; rig.y -= k * 500 * u * dt; rig.rot = -0.2; if (rig.x > L.w + 170 * rig.k) job.done = true; }
    }
    function bump(f) { f.vrot = rand(-10, 10); world.pulse('bump', 0.07, () => audio.boing()); fx.stars(f.x, f.y, 5, 40); }
    return job;
  },
};
