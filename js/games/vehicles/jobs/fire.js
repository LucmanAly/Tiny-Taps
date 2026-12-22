// The fire engine. Naughty little flames dance in the windows; water goes
// wherever a finger is and they fizzle out, or hop to the next window. Then
// their big daddy comes out on the roof. At the end the hose goes wild and the
// fire engine flies away on its own jet of water.

import { drawFace } from '../../../engine/face.js';
import { ink, painted } from '../../../engine/storybook.js';
import { drawSomeone, fountain, mix, moveSomeone, rainbow, rand, someone, step } from './kit.js';

function measureFlats(L) {
  const cols = L.tall ? 2 : 4, rows = L.tall ? 4 : 2, wide = L.w * (L.tall ? 0.6 : 0.48), x = L.tall ? L.w * 0.36 : L.w * 0.42;
  const top = L.tall ? Math.max(L.top + 96 * L.u, L.ground - L.h * 0.64) : L.top + 74 * L.u, high = L.kerb + 8 * L.u - top;
  const door = L.tall ? 0.13 : 0.2, cw = wide / cols, ch = high * (1 - door) / rows, windows = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) windows.push({ x: x + (c + 0.5) * cw, y: top + 6 * L.u + (r + 0.5) * ch, w: cw * 0.66, h: ch * 0.74 });
  return { x, top, wide, high, windows };
}

function flatsArt(L, place) {
  const { x, top, wide, high, windows } = measureFlats(L), u = L.u, foot = top + high;
  let bricks = '';
  for (let i = 0; i < 34; i++) bricks += `<rect x="${x + 8 * u + (i * 73.7 % 100) / 100 * (wide - 40 * u)}" y="${top + 10 * u + (i * 37.3 % 100) / 100 * (high - 30 * u)}" width="${20 * u}" height="${8 * u}" rx="${2 * u}" fill="#c9695a" opacity=".5"/>`;
  const wall = place.dark ? '#a5668a' : '#ef9a7d';
  return { vb: [x - 22 * u, top - 34 * u, wide + 44 * u, high + 40 * u], body: painted(`<rect x="${x}" y="${top}" width="${wide}" height="${high}" fill="${wall}" ${ink(4 * u)}/>${bricks}
    <path d="M${x - 14 * u},${top} H${x + wide + 14 * u} V${top - 18 * u} H${x - 14 * u} Z" fill="#7a5fb8" ${ink(4 * u)}/>
    ${windows.map(o => `<rect x="${o.x - o.w / 2 - 5 * u}" y="${o.y - o.h / 2 - 5 * u}" width="${o.w + 10 * u}" height="${o.h + 10 * u}" rx="${8 * u}" fill="#fff6e8" ${ink(3 * u)}/><rect x="${o.x - o.w / 2}" y="${o.y - o.h / 2}" width="${o.w}" height="${o.h}" rx="${5 * u}" fill="#4a3f6b"/><rect x="${o.x - o.w / 2 - 9 * u}" y="${o.y + o.h / 2 + 4 * u}" width="${o.w + 18 * u}" height="${8 * u}" rx="${3 * u}" fill="#c98d55" ${ink(2.5 * u)}/>`).join('')}
    <path d="M${x + wide / 2 - 18 * u},${foot} v${-34 * u} q${18 * u},${-18 * u} ${36 * u},0 v${34 * u} Z" fill="#5f8fd8" ${ink(3 * u)}/>`) };
}

function flame(g, x, y, s, time, seed, face) {
  const q = n => Math.sin(time * 11 + seed + n * 1.9) * 0.09 * s;
  for (const [color, k] of [['#ff6f2e', 1], ['#ffae35', 0.76], ['#ffe46b', 0.5]]) {
    const a = s * k;
    g.fillStyle = color;
    g.beginPath(); g.moveTo(x - 0.44 * a, y + 0.2 * a);
    g.bezierCurveTo(x - 0.66 * a, y - 0.2 * a, x - 0.36 * a + q(0), y - 0.4 * a, x - 0.34 * a + q(1), y - 0.74 * a);
    g.quadraticCurveTo(x - 0.12 * a, y - 0.52 * a, x + q(2), y - 1.08 * a);
    g.quadraticCurveTo(x + 0.14 * a, y - 0.56 * a, x + 0.36 * a + q(3), y - 0.72 * a);
    g.bezierCurveTo(x + 0.36 * a, y - 0.4 * a, x + 0.66 * a, y - 0.2 * a, x + 0.44 * a, y + 0.2 * a);
    g.quadraticCurveTo(x, y + 0.46 * a, x - 0.44 * a, y + 0.2 * a);
    g.fill();
    if (k === 1) { g.strokeStyle = 'rgba(150, 50, 30, 0.75)'; g.lineWidth = Math.max(2, s * 0.035); g.stroke(); }
  }
  if (face) drawFace(g, x, y - 0.04 * s, s * 0.4, face);
}

export const fire = {
  friends: level => level === 3 ? 3 : 2,
  art: (L, place) => ({ flats: [flatsArt(L, place), 1] }),
  create(world, { art, pics, level, L }) {
    const { audio, fx, sparks } = world, { windows, x, top, wide } = measureFlats(L), u = L.u;
    const order = windows.map((o, i) => [o, Math.random() + (i % 3) * 0.01]).sort((a, b) => a[1] - b[1]).map(([o]) => o);
    const people = pics.map((p, i) => ({ ...someone(p, order[i].x, order[i].y + order[i].h / 2, Math.min(order[i].w * 1.25, order[i].h * 1.3)), home: order[i] }));
    const free = order.slice(pics.length), count = [3, 4, 5][level - 1];
    let hops = [0, 1, 3][level - 1], boss = null, aim = null, linger = 0, wet = 0, over = 0, jet = 0;
    const flames = free.slice(0, count).map(o => ({ at: o, x: o.x, y: o.y + o.h * 0.18, s: Math.min(o.w, o.h) * 0.95, hp: 1, seed: Math.random() * 9, mood: 'laugh', t: 0 }));
    const park = { x: L.w * (L.tall ? 0.36 : 0.2), y: L.ground, k: L.park };
    const nozzle = rig => { const a = -rig.ladder, [lx, ly] = [-122 + Math.cos(a) * 164, -112 + Math.sin(a) * 164]; return rig.at(lx, ly); };
    const total = count + 1;

    const job = {
      park, focus: { x: x + wide / 2, y: windows[0].y + (windows[windows.length - 1].y - windows[0].y) * (L.tall ? 0.42 : 0.5), r: Math.min(wide * (L.tall ? 0.72 : 0.5), L.h * 0.44) },
      live: false, done: false, ending: false, left: total,
      start(rig) { job.rig = rig; rig.siren = true; audio.siren(); },
      targets: () => (boss ? [boss] : flames.filter(f => f.hp > 0)).map(f => ({ x: f.x, y: f.y, r: f.s * 0.6 })),
      down(px, py) { aim = { x: px, y: py }; linger = 0.75; jet = Math.max(jet, 0.4); return true; },
      move(px, py) { aim = { x: px, y: py }; linger = 0.75; },
      update(dt) {
        const { rig } = job;
        for (const p of people) if (!p.gone) moveSomeone(p, dt, world, 0.8);
        for (const f of [...flames, ...(boss ? [boss] : [])]) {
          f.t += dt;
          if (f.jump) { f.jump.k = Math.min(1, f.jump.k + dt / 0.5); f.x = mix(f.jump.x, f.at.x, f.jump.k); f.y = mix(f.jump.y, f.at.y + f.at.h * 0.18, f.jump.k) - Math.sin(f.jump.k * Math.PI) * 70 * u; if (f.jump.k === 1) f.jump = null; }
        }
        if (!job.live) return;
        rig.siren = !job.ending;
        // The ladder turns the nozzle toward the finger.
        const on = !job.ending && aim && (world.fingers.size || linger > 0);
        linger -= dt;
        jet = on ? Math.min(1, jet + dt * 7) : Math.max(0, jet - dt * 5);
        if (!job.ending) rig.ladder += ((aim ? Math.max(0.42, Math.min(1.25, Math.atan2(park.y - aim.y, Math.abs(aim.x - park.x) + 60 * u))) : 0.55) - rig.ladder) * Math.min(1, dt * 9);
        rig.wild = on ? 1.2 : 0;
        if (on && jet > 0.55) {
          world.pulse('hose', 0.13, () => audio.hose());
          world.pulse('drops', 0.07, () => fx.splash(aim.x, aim.y, 3, 0.8));
          rig.look = [0.7, -1];
          for (const f of [...flames, ...(boss ? [boss] : [])]) if (f.hp > 0 && !f.jump && Math.hypot(f.x - aim.x, f.y - f.s * 0.2 - aim.y) < f.s * 0.62 + 26 * u) soak(f, dt);
          for (const p of people) if (!p.gone && Math.hypot(p.x - aim.x, p.y - p.s * 0.45 - aim.y) < p.s * 0.55) world.pulse('tickle', 0.7, () => { audio.giggle(); p.vhop = 340 * u; fx.splash(p.x, p.y - p.s * 0.5, 10, 1); });
        }
        if (job.ending) finale(dt);
      },
      draw(g, rig) {
        g.save();
        const { vb, canvas } = art.flats || {};
        if (canvas) g.drawImage(canvas, ...vb);
        for (const p of people) if (!p.gone) { const o = p.home; g.save(); g.beginPath(); g.rect(o.x - o.w / 2 - 12 * u, o.y - o.h * 0.95, o.w + 24 * u, o.h * 1.45); g.clip(); drawSomeone(g, p, world); g.restore(); }
        for (const f of flames) if (f.hp > 0) flame(g, f.x, f.y, f.s * (0.5 + f.hp * 0.5) * (1 + Math.sin(world.time * 7 + f.seed) * 0.05), world.time, f.seed, { mood: f.mood, look: [Math.sin(world.time * 2 + f.seed), 0] });
        if (boss && boss.hp > 0) flame(g, boss.x, boss.y, boss.s * (0.32 + boss.hp * 0.68) * Math.min(1, boss.t * 2.4), world.time, 3, { mood: boss.wet > 0 ? 'oh' : 'laugh', look: [Math.sin(world.time * 3), 0.4] });
        if (rainAt() > 0) rainbow(g, L.w * 0.5, L.kerb, Math.min(L.w * 0.78, L.h * 0.6), 17 * u, rainAt(), 0.9);
        if (rig) {
          if (job.ending && jet > 0) column(g, rig);
          rig.draw(g);
          if (!job.ending && jet > 0.02 && aim) stream(g, ...nozzle(rig), aim.x, aim.y, jet);
        }
        g.restore();
      },
    };

    function soak(f, dt) {
      f.hp -= dt * (f === boss ? 0.42 : [1.25, 1.05, 0.95][level - 1]); f.wet = 0.2; f.mood = 'oh';
      world.pulse('steam', 0.12, () => sparks.smoke(f.x, f.y - f.s * 0.5, 1, { spread: 0.12, up: 0.35, size: 26 * u, ttl: 0.9 }));
      world.pulse('sizzle', 0.4, () => audio.sizzle());
      if (f !== boss && hops > 0 && f.hp < 0.45 && !f.hopped) {
        const taken = flames.filter(o => o.hp > 0).map(o => o.at), room = windows.filter(o => !taken.includes(o) && !people.some(p => p.home === o));
        if (room.length) { hops--; f.hopped = true; f.hp = 0.9; f.jump = { x: f.x, y: f.y, k: 0 }; f.at = room[Math.floor(Math.random() * room.length)]; f.mood = 'laugh'; audio.giggle(); audio.boing(); }
      }
      if (f.hp <= 0) out(f);
    }
    function out(f) {
      f.hp = 0; job.left--;
      audio.pop(); audio.bell((total - job.left) * 2);
      sparks.smoke(f.x, f.y, 8, { spread: 0.3, up: 0.2, size: f.s * 0.42, ttl: 1.2 });
      fx.stars(f.x, f.y, 12, f.s); fx.splash(f.x, f.y, 14, 1.2);
      job.rig.feel('laugh', 0.8);
      if (f === boss) { boss = null; job.ending = true; over = 0; audio.chime(); world.shake(12); return; }
      if (flames.every(o => o.hp <= 0)) {
        world.after(420, () => {
          boss = { x: x + wide / 2, y: top - 26 * u, s: Math.min(wide * 0.92, L.tall ? L.h * 0.27 : L.h * 0.36), hp: 1, seed: 3, t: 0, wet: 0 };
          audio.ignite(0.6); audio.roar(0.8); world.shake(18);
          sparks.smoke(boss.x, boss.y, 9, { spread: 0.4, size: 36 * u });
          people.forEach(p => { p.vhop = 380 * u; });
        });
      }
    }

    const rainAt = () => job.ending ? step(over, 0.3, 2) : 0;
    function finale(dt) {
      const { rig } = job, was = over;
      over += dt;
      people.forEach((p, i) => { const at = 0.25 + i * 0.42; if (was < at && over >= at) { p.gone = true; rig.take(p.pic, p.x, p.y - p.s * 0.4, p.s); world.voiceOf(p.pic.card) || audio.giggle(); } });
      const lift = 0.7 + people.length * 0.42;
      rig.ladder += (0 - rig.ladder) * Math.min(1, dt * 6);
      if (over > lift) {
        const k = over - lift;
        if (was <= lift) { audio.blast(); rig.squash(1.4); rig.feel('oh', 3); world.shake(20); }
        jet = Math.min(1, k * 3);
        rig.y = L.ground - Math.max(0, k - 0.25) ** 2 * L.h * 0.42; rig.x = park.x + Math.sin(k * 5) * 26 * u * Math.min(1, k) + k * k * 14 * u; rig.rot = Math.sin(k * 6) * 0.13;
        world.pulse('hose', 0.12, () => audio.hose());
        world.pulse('fountain', 0.06, () => { fx.splash(rig.x + rand(-60, 60) * u, L.ground, 5, 1.5); fx.rain(0, L.w, 0, 3); });
        if (rig.y < -30 * u) job.done = true;
      }
    }
    function column(g, rig) {
      if (over < 0.7 + people.length * 0.42) return;
      const [cx, cy] = rig.at(0, -14);
      fountain(g, cx, L.ground + 10 * u, cx, cy, 78 * u * jet, world.time, u);
    }
    function stream(g, x0, y0, x1, y1, k) {
      const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - Math.abs(x1 - x0) * 0.22 - 24 * u, ex = mix(x0, x1, k), ey = mix(y0, y1, k);
      g.lineCap = 'round';
      for (const [c, w] of [['#5fb6ee', 25], ['#9ad8fb', 18], ['#e9f8ff', 7]]) { g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mix(x0, mx, k), mix(y0, my, k), ex, ey); g.stroke(); }
      g.setLineDash([14 * u, 26 * u]); g.lineDashOffset = -world.time * 900 * u; g.strokeStyle = '#ffffff'; g.lineWidth = 5 * u;
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mix(x0, mx, k), mix(y0, my, k), ex, ey); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#e9453c'; g.beginPath(); g.arc(x0, y0, 9 * u, 0, 7); g.fill();
      g.fillStyle = 'rgba(233, 248, 255, 0.9)'; for (let i = 0; i < 6; i++) { const a = i * 1.05 + world.time * 9; g.beginPath(); g.arc(ex + Math.cos(a) * 15 * u, ey + Math.sin(a) * 13 * u, (8 + 4 * Math.sin(world.time * 25 + i)) * u, 0, 7); g.fill(); }
    }
    return job;
  },
};
