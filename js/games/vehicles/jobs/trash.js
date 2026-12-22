// The garbage truck. The wind blows litter all over town, and the truck is
// hungry: whatever a finger touches flies into its big mouth. Chomp! When it
// is full it rumbles, burps, and out comes a robot made of everything it ate.

import { drawFace } from '../../../engine/face.js';
import { ink, painted } from '../../../engine/storybook.js';
import { shuffle } from '../../../engine/rand.js';
import { clamp, ease, mix, rand, roof, step } from './kit.js';

const s3 = ink(3.5);
const LITTER = {
  banana: `<path d="M-6,-34 C2,-20 2,-8 -2,2 C-20,6 -36,20 -42,36 C-22,38 -8,28 0,14 C8,28 24,38 42,34 C36,18 20,4 6,2 C10,-10 8,-22 2,-36 Z" fill="#ffd93c" ${s3}/>`,
  can: `<path d="M-20,-34 H20 V34 H-20 Z" fill="#ff5f6d" ${s3}/><ellipse cx="0" cy="-34" rx="20" ry="7" fill="#d9d4e8" ${s3}/><path d="M-20,-6 Q0,10 20,-10 V14 Q0,28 -20,14 Z" fill="#fff" opacity=".9"/>`,
  paper: `<path d="M-30,-14 L-14,-32 L8,-28 L30,-18 L34,8 L18,30 L-10,32 L-34,14 Z" fill="#fffaf0" ${s3}/><path d="M-14,-32 L-4,-6 L30,-18 M-4,-6 L-34,14 M-4,-6 L18,30" fill="none" ${ink(2.5, 0.4)}/>`,
  bottle: `<path d="M-14,-20 Q-14,-28 -8,-32 V-44 H8 V-32 Q14,-28 14,-20 V38 H-14 Z" fill="#7fd8c8" ${s3}/><rect x="-14" y="-8" width="28" height="24" fill="#fff" opacity=".85"/><rect x="-9" y="-50" width="18" height="9" rx="3" fill="#4fa5ee" ${ink(2.5)}/>`,
  bone: `<path d="M-40,0 L-24,-16 V16 Z" fill="#fff6e8" ${s3}/><path d="M-22,0 H26 M-10,-14 V14 M4,-12 V12 M17,-9 V9" stroke="#6b4a3a" stroke-width="10" stroke-linecap="round" opacity=".7"/><path d="M-22,0 H26 M-10,-14 V14 M4,-12 V12 M17,-9 V9" stroke="#fff6e8" stroke-width="6" stroke-linecap="round"/><path d="M26,0 L42,-14 V14 Z" fill="#fff6e8" ${s3}/><circle cx="-30" cy="-3" r="3" fill="#5a4a6b"/>`,
  apple: `<path d="M-22,-24 Q0,-32 22,-24 Q8,0 22,26 Q0,36 -22,26 Q-8,0 -22,-24 Z" fill="#fff1c9" ${s3}/><path d="M-22,-24 Q0,-36 22,-24 Q16,-16 0,-16 T-22,-24 Z M-22,26 Q0,38 22,26 Q14,18 0,18 T-22,26 Z" fill="#e9453c" ${ink(2.5)}/><path d="M0,-28 q2,-10 10,-14" fill="none" stroke="#8a5733" stroke-width="5" stroke-linecap="round"/><ellipse cx="0" cy="0" rx="3" ry="6" fill="#8a5733"/>`,
  sock: `<path d="M-14,-40 H12 V6 L36,20 Q44,34 28,38 H2 Q-14,36 -14,20 Z" fill="#b182f0" ${s3}/><path d="M-14,-26 H12 M-14,-10 H12" stroke="#fff" stroke-width="7"/><path d="M20,12 L36,20 Q44,34 28,38 H20 Z" fill="#ffd45e" ${ink(2.5)}/>`,
  box: `<path d="M-34,-22 H34 V30 H-34 Z" fill="#d9a46b" ${s3}/><path d="M-34,-22 L-46,-38 H-8 L0,-22 L8,-38 H46 L34,-22 Z" fill="#e8bd88" ${s3}/><path d="M-7,-22 V30 M7,-22 V30" stroke="#b9824a" stroke-width="3"/>`,
};
const NAMES = Object.keys(LITTER);
const ROBOT = {
  head: { vb: [-62, -100, 124, 116], body: painted(`<path d="M0,-66 V-86" stroke="#6b4a3a" stroke-width="7"/><circle cx="0" cy="-88" r="9" fill="#ff5f6d" ${ink(3)}/><path d="M-46,-62 H46 L38,8 H-38 Z" fill="#d9d4e8" ${ink(4)}/><path d="M-54,-62 H54" stroke="#a9a2c4" stroke-width="13" stroke-linecap="round"/><path d="M-60,-34 h14 M46,-34 h14" stroke="#a9a2c4" stroke-width="12" stroke-linecap="round"/>`) },
  body: { vb: [-66, -8, 132, 128], body: painted(`<path d="M-54,0 H54 V108 H-54 Z" fill="#d9a46b" ${ink(4)}/><path d="M-10,0 V108 M10,0 V108" stroke="#b9824a" stroke-width="3.5"/><rect x="-34" y="20" width="68" height="46" rx="8" fill="#fff6e8" ${ink(3)}/><circle cx="-16" cy="43" r="9" fill="#5ecb6b" ${ink(2.5)}/><circle cx="15" cy="43" r="9" fill="#ffd93c" ${ink(2.5)}/><path d="M-26,86 H26" stroke="#ff5f6d" stroke-width="10" stroke-linecap="round"/>`) },
  arm: { vb: [-20, -10, 40, 104], body: painted(`<rect x="-15" y="-4" width="30" height="40" rx="5" fill="#ff5f6d" ${ink(3.5)}/><path d="M-15,12 Q0,22 15,10 V24 Q0,34 -15,24 Z" fill="#fff"/><rect x="-13" y="38" width="26" height="28" rx="5" fill="#ffd45e" ${ink(3.5)}/><path d="M-9,66 L-15,86 M9,66 L15,86 M0,66 V80" stroke="#6b4a3a" stroke-width="8" stroke-linecap="round"/>`) },
  leg: { vb: [-26, -8, 56, 100], body: painted(`<path d="M-13,0 H13 V62 H-13 Z" fill="#7fd8c8" ${ink(3.5)}/><rect x="-13" y="18" width="26" height="20" fill="#fff" opacity=".85"/><path d="M-17,62 H15 Q30,64 28,84 H-17 Z" fill="#b182f0" ${ink(3.5)}/>`) },
};

export const trash = {
  friends: () => 0,
  art: L => ({ ...Object.fromEntries(NAMES.map(n => [n, [{ vb: [-52, -54, 104, 100], body: painted(LITTER[n]) }, L.small / 390 * 1.1]])), ...Object.fromEntries(Object.entries(ROBOT).map(([k, def]) => [k, [def, L.small / 390 * 1.7]])) }),
  create(world, { art, level, L }) {
    const { audio, fx, sparks } = world, u = L.u, K = world.small / 390, count = [7, 9, 12][level - 1];
    const park = { x: L.w * 0.5, y: L.ground, k: L.big * (L.tall ? 0.94 : 0.8) }, floor = L.ground - 175 * park.k, high = L.top + 40 * u;
    const kinds = [...shuffle(NAMES), ...shuffle(NAMES)], cols = L.tall ? 3 : 6, rows = Math.ceil(count / cols);
    const litter = Array.from({ length: count }, (_, i) => ({ n: kinds[i], bx: L.w * ((i % cols) + 0.5 + rand(-0.14, 0.14) + (Math.floor(i / cols) % 2 ? 0.12 : -0.1)) / cols, by: mix(high, L.tall ? floor : floor + 60 * u, (Math.floor(i / cols) + 0.4 + rand(-0.12, 0.12)) / rows), x: 0, y: 0, rot: rand(-1, 1), p: rand(0, 6), v: rand(0.6, 1.2), state: 'wind', size: rand(1.15, 1.45) * K * (L.tall ? 1 : 0.8) }));
    let lid = 0, belly = 0, over = 0, gust = 0, bits = 0, twist = 0;
    const job = {
      park, focus: { x: L.w / 2, y: mix(high, floor, 0.5), r: Math.min(L.w * 0.52, L.h * 0.4) }, live: false, done: false, ending: false, left: count,
      start(rig) { job.rig = rig; audio.grinder(); rig.feel('laugh', 1); },
      targets: () => litter.filter(o => o.state === 'wind').map(o => ({ x: o.x, y: o.y, r: 58 * K })),
      down(x, y) {
        if (job.ending) { if (over > 2) { twist = 1; audio.robot(); fx.stars(x, y, 8, 50); } return true; }
        const got = sweep(x, y, 74 * K);
        // Touching the truck makes it take a deep breath.
        if (!got && job.rig.covers(x, y)) { audio.slurp(0.5); litter.filter(o => o.state === 'wind').sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, 2).forEach(feed); return true; }
        if (!got) { gust = 1; audio.whoosh(); fx.stars(x, y, 3, 30); }
        return true;
      },
      move(x, y, f) { if (!job.ending) { const n = Math.ceil(Math.hypot(x - f.px, y - f.py) / (30 * K)) || 1; for (let i = 1; i <= n; i++) sweep(mix(f.px, x, i / n), mix(f.py, y, i / n), 60 * K); } },
      update(dt) {
        gust = Math.max(0, gust - dt * 0.8);
        for (const o of litter) {
          if (o.state === 'wind') { const t = world.time * o.v; o.x = clamp(o.bx + Math.sin(t + o.p) * 26 * u + Math.sin(world.time * 9 + o.p) * gust * 22 * u, 30 * u, L.w - 30 * u); o.y = o.by + Math.cos(t * 1.3 + o.p) * 20 * u - gust * Math.abs(Math.sin(world.time * 5 + o.p)) * 40 * u; o.y = Math.max(o.y, roof(L, o.x, 40 * K)); o.rot += dt * (0.7 + gust * 6) * (o.p > 3 ? 1 : -1); }
          else if (o.state === 'fly') {
            o.t += dt / 0.5;
            const [mx, my] = job.rig.at(-40, -112), k = Math.min(1, o.t);
            o.x = mix(o.fx, mx, ease(k)); o.y = mix(o.fy, my, k * k) - Math.sin(k * Math.PI) * 70 * u; o.rot += dt * 11; o.k = 1 - 0.45 * k;
            if (k === 1) swallow(o);
          }
        }
        if (!job.live) return;
        const { rig } = job, coming = litter.some(o => o.state === 'fly');
        if (!job.ending) {
          lid = mix(lid, coming ? 0.95 : 0.06 + Math.max(0, Math.sin(world.time * 2.2)) * 0.2, Math.min(1, dt * (coming ? 16 : 9)));
          rig.lid = lid; rig.look = [-0.6, -1];
          rig.k = park.k * (1 + belly * 0.1);
        } else finale(dt);
      },
      draw(g, rig) {
        if (rig) rig.draw(g);
        for (const o of litter) if (o.state !== 'gone') world.paint(g, art[o.n], o.x, o.y, o.size * (o.k || 1), o.rot);
        if (rig && job.ending && over > 1.25) robot(g);
      },
    };
    function sweep(x, y, r) { let any = false; for (const o of litter) if (o.state === 'wind' && Math.hypot(o.x - x, o.y - y) < r) { feed(o); any = true; } return any; }
    function feed(o) { Object.assign(o, { state: 'fly', t: 0, fx: o.x, fy: o.y }); audio.whoosh(); audio.pop(); fx.stars(o.x, o.y, 5, 34); }
    function swallow(o) {
      o.state = 'gone'; job.left--; belly += 1 / count; lid = 0; job.rig.lid = 0;
      job.rig.squash(1.3); job.rig.feel('laugh', 0.5); world.shake(6);
      audio.chomp(); audio.crunch(); audio.bell((count - job.left) % 12);
      const [x, y] = job.rig.at(-40, -112); fx.crumbs(x, y, '#ffd45e', 8);
      if (Math.random() < 0.3) world.after(260, () => { if (!job.ending) audio.burp(); });
      if (!job.left) world.after(500, () => { job.ending = true; over = 0; audio.rumble(); });
    }
    const BIRTH = 1.25;
    function finale(dt) {
      const { rig } = job, was = over;
      over += dt; twist = Math.max(0, twist - dt * 1.4);
      if (over < BIRTH) { rig.wild = 2 + over * 5; rig.feel('oh', 0.2); rig.k = park.k * (1.1 + over * 0.1); world.shake(3 + over * 5); world.pulse('gurgle', 0.3, () => audio.glug()); rig.lid = Math.max(0, Math.sin(over * 30) * 0.12); return; }
      if (was < BIRTH) {
        rig.wild = 0; rig.squash(2); audio.burp(); audio.boom(); audio.tada(); world.shake(30);
        const [x, y] = rig.at(-40, -112); sparks.smoke(x, y, 14, { spread: 0.6, up: 0.4, size: 44 * u }); fx.burst(x, y, '#ffd93c', 200 * u, 26); fx.stars(x, y, 20, 200 * u);
      }
      rig.lid = 1.05 * (1 - step(over, 2.6, 2.9)); rig.k = mix(rig.k, park.k * 0.86, Math.min(1, dt * 4));
      if (over > BIRTH && bits < 6 && over > BIRTH + 0.15 + bits * 0.14) { bits++; audio.clack(bits * 3); }
      if (over > 2.4 && over < 5.6) { world.pulse('beat', 0.38, () => { audio.note([261.6, 329.6, 392, 440, 523.3][Math.floor(rand(0, 5))]); audio.footstep(); rig.jump(0.24); }); world.pulse('bleep', 1.15, () => audio.robot()); }
      if (was < 5.6 && over >= 5.6) { audio.spring(6); audio.whoosh(); }
      if (was < 6.3 && over >= 6.3) { audio.thud(); rig.squash(1.4); rig.call(); rig.feel('laugh', 3); }
      if (over > 6.5) { const k = over - 6.5; rig.x += k * 1900 * u * dt; rig.speed = 900; if (rig.x > L.w + 170 * rig.k) { rig.riders = [{ pic: portrait(), t: 1, sway: 0, size: 1.7 }]; job.done = true; } }
    }
    // The robot as a cutout, to ride along in the parade.
    function portrait() {
      const c = document.createElement('canvas'), n = c.width = c.height = Math.round(150 * K * world.dpr), p = c.getContext('2d');
      p.translate(n / 2, n * 0.99); p.scale(n / 310, n / 310);
      figure(p, 9, 0.3, Math.PI / 5);
      return { little: c, big: c, box: { l: 0.18, t: 0, r: 0.82, b: 1 } };
    }
    // Head, body, arms and legs shoot out of the mouth and find each other.
    function robot(g) {
      const { rig } = job, t = over - BIRTH, big = Math.min(L.h * (L.tall ? 0.5 : 0.72) / 300, L.w * 0.8 / 250), [mx, my] = rig.at(-40, -112), hop = step(over, 5.6, 6.3);
      const [rx, ry] = rig.at(-34, -120), size = mix(big, big * 0.5, hop), dance = over > 2.4 && hop < 1 ? 1 : 0.3, beat = world.time * 8.2, jump = Math.abs(Math.sin(beat)) * 26 * u * dance;
      const cx = mix(L.w / 2 + Math.sin(beat / 2) * 26 * u * dance, rx, hop), foot = mix(L.top + (L.ground - L.top) * (L.tall ? 0.72 : 0.84), ry, hop) - Math.sin(hop * Math.PI) * 160 * u - jump, sx = Math.cos(twist * Math.PI * 2);
      g.save(); g.translate(cx, foot); g.scale(Math.abs(sx) < 0.15 ? 0.15 : sx, 1); g.scale(size, size);
      figure(g, t, dance, beat, [(mx - cx) / size, (my - foot) / size]);
      g.restore();
    }
    // It stands on (0, 0), about 300 high; `from` is where its parts come out.
    function figure(g, t, dance, beat, from = [0, 0]) {
      const swing = Math.sin(beat), parts = [['leg', -26, -88, swing * 0.35], ['leg', 26, -88, -swing * 0.35], ['body', 0, -196, Math.sin(beat / 2) * 0.06], ['arm', -62, -186, 0.5 + swing * 1.1], ['arm', 62, -186, -0.5 + swing * 1.1], ['head', 0, -204, Math.sin(beat / 2) * 0.16]];
      parts.forEach(([name, px, py, rot], i) => {
        const k = clamp((t - i * 0.14) / 0.42, 0, 1); if (k <= 0) return;
        const e = 1 - (1 - k) ** 3, x = mix(from[0], px, e), y = mix(from[1], py, e) - Math.sin(k * Math.PI) * 90;
        world.paint(g, art[name], x, y, 0.4 + 0.6 * e, rot * dance + (1 - e) * 9);
        if (name === 'head' && k === 1) { g.save(); g.translate(x, y); g.rotate(rot * dance); drawFace(g, 0, -24, 40, { mood: 'laugh', look: [Math.sin(world.time * 2), 0] }); g.restore(); }
      });
    }
    return job;
  },
};
