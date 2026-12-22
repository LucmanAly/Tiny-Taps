// The train. The rails are missing, so the child draws them: wherever a finger
// goes, track appears and the train follows it, any way at all. Everybody it
// meets gets a wagon of their own. At the end the track draws itself, in a
// great loop through the sky.

import { put } from '../../../engine/cutouts.js';
import { leafyTree, palm, pine } from '../../../engine/scenery.js';
import { flowerHead, ink, painted, rng } from '../../../engine/storybook.js';
import { clamp, drawSomeone, hill, mix, moveSomeone, rand, someone } from './kit.js';

const WAGONS = ['#ffb83d', '#ff7eb6', '#5fcf8a', '#b182f0', '#4fb0f5', '#ff6b6b'];
const wagonArt = color => ({ vb: [-72, -70, 144, 76], body: painted(`<path d="M-86,-22 H86" stroke="#4d4560" stroke-width="7" stroke-linecap="round"/><path d="M-62,-62 H62 L54,-18 H-54 Z" fill="${color}" ${ink(4)}/><path d="M-66,-62 H66" stroke="#fff6e8" stroke-width="11" stroke-linecap="round"/><path d="M-22,-54 L-20,-20 M22,-54 L20,-20" stroke="#fff" stroke-width="5" opacity=".6"/>${[-34, 34].map(x => `<circle cx="${x}" cy="-14" r="14" fill="#4d4560" ${ink(3)}/><circle cx="${x}" cy="-14" r="6" fill="#ffd45e"/>`).join('')}`) });
const horizon = L => L.top + (L.ground - L.top) * (L.tall ? 0.16 : 0.24);
const meadow = place => place.snow ? '#f4faff' : place.dark ? '#3c7672' : place.id === 'sunset' ? '#e9bf74' : '#93d67e';
function meadowArt(L, place) {
  const top = horizon(L), u = L.u, w = L.w, h = L.h - top + 20, r = rng(21), tree = (x, y, s) => place.snow ? pine(x, y, s * 1.5) : place.id === 'sunset' ? palm(x, y, 110 * s, 8 * s, s) : leafyTree(x, y, s * 0.8, r, place.dark ? ['#3f7a78', '#4a8a84', '#356a6c'] : undefined);
  const g1 = meadow(place), g2 = place.snow ? '#e4f0fb' : place.dark ? '#34696a' : place.id === 'sunset' ? '#dfae68' : '#82ca70';
  let bits = '';
  for (let i = 0; i < 5; i++) { const y = top + h * (0.16 + i * 0.19); bits += `<path d="M${-10 * u},${y} Q${w * 0.3},${y - 34 * u * (i % 2 ? 1 : -1)} ${w * 0.62},${y} T${w + 10 * u},${y - 8 * u} V${y + 46 * u} Q${w * 0.6},${y + 70 * u} ${w * 0.3},${y + 44 * u} T${-10 * u},${y + 50 * u} Z" fill="${g2}" opacity=".75"/>`; }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = top + 40 * u + r() * (h - 70 * u); bits += r() < 0.5 ? flowerHead(x, y, 4.6 * u, ['#ffffff', '#ffd6e0', '#fff0a8', '#e3d0ff'][Math.floor(r() * 4)]) : `<path d="M${x},${y} q${-4 * u},${-9 * u} ${-8 * u},${-11 * u} M${x},${y} q0,${-11 * u} ${u},${-15 * u} M${x},${y} q${4 * u},${-9 * u} ${9 * u},${-10 * u}" fill="none" stroke="${place.snow ? '#b9d3e8' : place.dark ? '#5a9a90' : '#5fae52'}" stroke-width="${3 * u}" stroke-linecap="round"/>`; }
  return { vb: [-20 * u, top - 130 * u, w + 40 * u, h + 130 * u], body: painted(`${tree(w * 0.06, top + 14 * u, 0.7 * u)}${tree(w * 0.94, top + 18 * u, 0.86 * u)}<path d="M${-30 * u},${top + h} V${top + 8 * u} Q${w * 0.25},${top - 22 * u} ${w * 0.55},${top + 6 * u} T${w + 30 * u},${top} V${top + h} Z" fill="${g1}" ${ink(3 * u, 0.5)}/>${bits}`, { wobble: false }) };
}

export const track = {
  friends: level => [3, 4, 6][level - 1],
  art: (L, place) => ({ meadow: [meadowArt(L, place), 1], ...Object.fromEntries(WAGONS.map((c, i) => [`wagon${i}`, [wagonArt(c), L.small / 390 * 1.1]])) }),
  create(world, { art, pics, place, L }) {
    const { audio, fx, sparks } = world, u = L.u, top = horizon(L), S = world.small * 0.2, K = world.small / 390 * (L.tall ? 0.5 : 0.46), GAP = 5 * u, long = 250 * K, wag = 156 * K;
    const area = { x0: S * 0.6, x1: L.w - S * 0.6, y0: top + S * 1.15, y1: L.ground - 6 * u };
    // Everybody has a patch of meadow to themselves, away from the first train.
    const grid = L.tall ? [[0.72, 0.62], [0.24, 0.34], [0.78, 0.2], [0.26, 0.04], [0.5, 0.46], [0.9, 0.42]] : [[0.62, 0.72], [0.84, 0.24], [0.44, 0.16], [0.18, 0.3], [0.94, 0.78], [0.66, 0.1]];
    const waiting = pics.map((p, i) => someone(p, mix(area.x0, area.x1, clamp(grid[i][0] + rand(-0.05, 0.05), 0, 1)), mix(area.y0, area.y1, clamp(grid[i][1] + rand(-0.03, 0.03), 0, 1)), S));
    const park = { x: L.w * (L.tall ? 0.34 : 0.24), y: L.ground - 4 * u, k: K };
    let pts = [], head = 0, wagons = [], over = 0, line = null, turned = 1, giant = null, fast = 0;
    for (let x = -L.w * 0.9; x <= park.x + long * 0.6; x += GAP) pts.push([x, park.y]);
    head = pts.length - 1 - (long * 0.6) / GAP;
    const job = {
      park, focus: { x: L.w / 2, y: mix(area.y0, area.y1, 0.45), r: Math.min(L.w * 0.52, L.h * 0.42) }, live: false, done: false, ending: false, left: pics.length,
      start(rig) { job.rig = rig; audio.toot(); },
      targets: () => waiting.filter(o => !o.gone).map(o => ({ x: o.x, y: o.y - S * 0.4, r: S * 0.6 })),
      down(x, y, f) {
        if (job.ending) return false;
        const o = waiting.find(q => !q.gone && Math.hypot(q.x - x, q.y - S * 0.45 - y) < S * 0.7);
        line = f; lay(...(o ? [o.x, o.y] : inside(x, y)));
        audio.clack(6);
        return true;
      },
      move(x, y, f) { if (!job.ending && line === f) lay(...inside(x, y), true); },
      up(x, y, f) { if (line === f) line = null; },
      update(dt) {
        for (const o of waiting) if (!o.gone) moveSomeone(o, dt, world);
        for (const o of wagons) { o.t = Math.min(1, o.t + dt / 0.55); if (o.t === 1 && !o.in) { o.in = true; audio.thud(); } }
        if (!job.live) return;
        const { rig } = job, ahead = pts.length - 1 - head, room = ahead * GAP;
        let v = job.ending ? 0 : clamp(room * 1.5, 0, 300 * u + room * 1.1);
        if (job.ending) { over += dt; fast = Math.min(1150 * u, fast + 900 * u * dt); v = fast; }
        head = Math.min(pts.length - 1, head + v * dt / GAP);
        rig.speed = v / K; ride(rig, head);
        rig.look = [0.8, 0]; rig.wild = v > 20 ? 0.8 : 0;
        if (v > 30) { world.pulse('chuff', clamp(70 * u / v, 0.09, 0.4), () => { const [x, y] = rig.at(...rig.v.chimney); sparks.smoke(x, y, 1, { spread: 0.06, up: 0.05, size: 17 * u, ttl: 0.9 }); audio.footstep(); }); }
        else world.pulse('idle', 1.1, () => { const [x, y] = rig.at(...rig.v.chimney); sparks.smoke(x, y, 1, { spread: 0.05, up: 0.08, size: 14 * u, ttl: 0.9 }); });
        if (!job.ending) { const [hx, hy] = at(head); for (const o of waiting) if (!o.gone && Math.hypot(o.x - hx, (o.y - hy) * 0.9) < S * 0.78) board(o); trim(); }
        else finale(dt);
      },
      draw(g, rig, coming) {
        if (coming) hill(g, L, top + 14 * u, meadow(place), 'rgba(90, 70, 60, 0.25)');
        if (art.meadow) g.drawImage(art.meadow.canvas, ...art.meadow.vb);
        if (giant) { pass(g, rig); return; }
        rails(g);
        const all = waiting.filter(o => !o.gone).map(o => ({ y: o.y, paint: () => drawSomeone(g, o, world) }));
        if (rig) {
          wagons.forEach((o, i) => { const s = head - (long * 0.6 + wag * (i + 0.5)) / GAP; if (s > 0) all.push({ y: at(s)[1] - 1, paint: () => wagon(g, o, s) }); });
          all.push({ y: at(head)[1], paint: () => rig.draw(g) });
        }
        all.sort((a, b) => a.y - b.y).forEach(o => o.paint());
      },
    };
    const inside = (x, y) => [clamp(x, area.x0 * 0.6, L.w - area.x0 * 0.6), clamp(y + 10 * u, top + 34 * u, L.ground)];
    const at = s => { const i = clamp(s, 0, pts.length - 1), a = pts[Math.floor(i)], b = pts[Math.min(pts.length - 1, Math.floor(i) + 1)], k = i - Math.floor(i); return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; };
    const heading = s => { const [x0, y0] = at(s - 5), [x1, y1] = at(s + 5); return Math.atan2(y1 - y0, x1 - x0); };
    // New rails from the end of the old ones to (x, y), in a gentle bend.
    function lay(x, y, follow = false) {
      const [ex, ey] = pts[pts.length - 1], d = Math.hypot(x - ex, y - ey);
      if (d < GAP * (follow ? 2 : 1)) return;
      const a = heading(pts.length - 1), n = Math.max(1, Math.round(d * (follow ? 1 : 1.2) / GAP)), pull = d * (follow ? 0.25 : 0.55);
      const x1 = ex + Math.cos(a) * pull, y1 = ey + Math.sin(a) * pull;
      for (let i = 1; i <= n; i++) { const k = i / n, q = 1 - k; pts.push([q * q * ex + 2 * q * k * x1 + k * k * x, clamp(q * q * ey + 2 * q * k * y1 + k * k * y, top + 26 * u, L.ground)]); }
      world.pulse('rails', 0.09, () => { audio.clack(Math.round(rand(2, 12))); fx.stars(x, y, 2, 20); });
    }
    function trim() { const tail = Math.floor(head - (long * 2 + wag * (wagons.length + 1)) / GAP); if (tail > 80) { pts.splice(0, tail); head -= tail; } }
    // Puts something on wheels on the rails at s, never upside down.
    function lean(s) {
      let a = heading(s);
      const back = Math.cos(a) < -0.02;
      if (back) a = a > 0 ? a - Math.PI : a + Math.PI;
      return [a, back];
    }
    function ride(rig, s) {
      const [x, y] = at(s), [a, back] = lean(s), m = 62 * K;
      turned = mix(turned, back ? -1 : 1, 0.35); rig.flip = Math.abs(turned) < 0.2 ? (turned < 0 ? -0.2 : 0.2) : turned; rig.rot = a;
      rig.x = x + Math.sin(a) * m; rig.y = y - Math.cos(a) * m + m;
    }
    function wagon(g, o, s) {
      const [x, y] = at(s), [a, back] = lean(s), pop = o.t < 1 ? o.t * (1.8 - 0.8 * o.t) : 1, hop = Math.abs(Math.sin(world.time * 8 + o.i)) * 4 * u;
      o.turn = mix(o.turn, back ? -1 : 1, 0.35);
      g.save(); g.translate(x, y); g.rotate(a); g.scale(o.turn, 1); g.scale(pop, pop);
      if (o.in) put(g, o.pic.little, o.pic.box, 0, -24 * K - hop, S * 0.92, { foot: true });
      world.paint(g, art[`wagon${o.i % 6}`], 0, 0, K);
      g.restore();
      if (!o.in) put(g, o.pic.little, o.pic.box, mix(o.x, x, o.t), mix(o.y - S * 0.5, y - S * 0.6, o.t) - Math.sin(o.t * Math.PI) * 120 * u, S * (1 + Math.sin(o.t * Math.PI) * 0.7), { rot: o.t * Math.PI * 2 });
    }
    function rails(g) {
      const n = pts.length, tie = Math.max(3, Math.round(13 * u / GAP));
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(107, 70, 40, 0.9)'; g.lineWidth = 5 * u; g.beginPath();
      for (let i = 0; i < n; i += tie) { const [x, y] = pts[i], a = heading(i), nx = -Math.sin(a) * 9 * u, ny = Math.cos(a) * 9 * u; g.moveTo(x - nx, y - ny); g.lineTo(x + nx, y + ny); }
      g.stroke();
      for (const [c, w] of [['#5d5674', 5], ['#d5d0e6', 2.4]]) for (const side of [-1, 1]) {
        g.strokeStyle = c; g.lineWidth = w * u; g.beginPath();
        for (let i = 0; i < n; i += 2) { const [x, y] = pts[i], a = heading(i), px = x - Math.sin(a) * 5 * u * side, py = y + Math.cos(a) * 5 * u * side; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
        g.stroke();
      }
    }
    function board(o) {
      o.gone = true; job.left--;
      wagons.push({ pic: o.pic, x: o.x, y: o.y, t: 0, i: wagons.length, turn: 1, in: false });
      audio.spring(wagons.length * 2); audio.bell(wagons.length * 2); world.voiceOf(o.pic.card) || audio.giggle();
      fx.stars(o.x, o.y - S * 0.5, 12, S * 0.7); fx.hearts(o.x, o.y - S * 0.9, 3);
      job.rig.squash(0.8); job.rig.feel('laugh', 0.8); job.rig.call();
      if (!job.left) world.after(900, loop);
    }
    // The rails run on by themselves: up, twice around and away.
    function loop() {
      job.ending = true; over = 0; line = null; fast = 260 * u;
      const c = [L.w / 2, L.top + (L.ground - L.top) * 0.5], R = Math.min(L.w * 0.4, (L.ground - L.top) * 0.4), [ex, ey] = pts[pts.length - 1], a0 = heading(pts.length - 1);
      const from = [c[0] - R * 0.2, c[1] + R], pull = Math.hypot(from[0] - ex, from[1] - ey) * 0.6, free = (x, y) => pts.push([x, y]);
      const n = Math.max(20, Math.round(pull * 2 / GAP));
      for (let i = 1; i <= n; i++) { const k = i / n, q = 1 - k; free(q ** 3 * ex + 3 * q * q * k * (ex + Math.cos(a0) * pull) + 3 * q * k * k * (from[0] - pull) + k ** 3 * from[0], q ** 3 * ey + 3 * q * q * k * (ey + Math.sin(a0) * pull) + 3 * q * k * k * from[1] + k ** 3 * from[1]); }
      const turns = 2.1, m = Math.round(turns * 6.283 * R / GAP);
      for (let i = 1; i <= m; i++) { const q = Math.PI / 2 + 0.2 - i / m * turns * 6.283; free(c[0] + Math.cos(q) * R * (1 - 0.18 * i / m), c[1] + Math.sin(q) * R * (1 - 0.18 * i / m)); }
      const [lx, ly] = pts[pts.length - 1], b = heading(pts.length - 1);
      for (let i = 1; i < 420; i++) free(lx + Math.cos(b - i * 0.0012) * i * GAP, ly + Math.sin(b - i * 0.0012) * i * GAP);
      audio.turbo(); audio.shimmer(520); world.shake(10);
    }
    function finale(dt) {
      const { rig } = job;
      if (giant) {
        giant.t += dt / 1.9;
        const span = 262 * giant.k + 176 * giant.k * wagons.length + L.w;
        rig.flip = 1; rig.rot = Math.sin(world.time * 26) * 0.012; rig.k = giant.k; rig.x = -140 * giant.k + giant.t * span; rig.y = L.ground + 10 * u; rig.speed = 1700;
        world.shake(12);
        world.pulse('huge', 0.08, () => { const [x, y] = rig.at(...rig.v.chimney); sparks.smoke(x, y, 2, { spread: 0.3, up: 0.1, size: 60 * u, ttl: 1.3 }); });
        if (giant.t >= 1) { rig.riders = wagons.slice(0, 5).map((o, i) => ({ pic: o.pic, t: 1, sway: i })); rig.rot = 0; job.done = true; }
        return;
      }
      world.pulse('bang', world.quiet ? 0.7 : 0.34, () => { const [x, y] = at(head); sparks.firework(x, y, rand(0.12, 0.88) * L.w, rand(0.12, 0.6) * L.h, ['ball', 'rings', 'star', 'heart'][Math.floor(rand(0, 4))], world.small * rand(0.18, 0.3)); });
      if (over > 6 || at(head - (long + wag * wagons.length) / GAP)[1] < -60 * u || head >= pts.length - 4) { giant = { t: 0, k: Math.min(L.w * 1.15 / 262, L.h * 0.62 / 170) }; audio.toot(); audio.rumble(); world.after(500, () => audio.toot()); }
    }
    // One last time, as big as can be.
    function pass(g, rig) {
      if (!rig) return;
      wagons.forEach((o, i) => {
        const x = rig.x - (214 + i * 176) * giant.k; if (x < -120 * giant.k || x > L.w + 120 * giant.k) return;
        put(g, o.pic.little, o.pic.box, x, rig.y - 26 * giant.k - Math.abs(Math.sin(world.time * 9 + i)) * 12 * u, 150 * giant.k, { foot: true });
        world.paint(g, art[`wagon${o.i % 6}`], x, rig.y, giant.k * 1.12);
      });
      rig.draw(g);
    }
    return job;
  },
};
