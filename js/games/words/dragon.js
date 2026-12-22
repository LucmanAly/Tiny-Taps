// The dragon that is a roller coaster: its neck and head in front, a car for
// every word behind it, and its tail. It says the words, follows fingers with
// its eyes, puffs, roars, and carries everybody around the ride. Where each
// part stands is somebody else's business: draw() is handed a function that
// gives a place on the track for a distance behind the head.

import { rasterize } from '../../engine/storybook.js';
import { randFloat as rand } from '../../engine/rand.js';
import { CAR_COLORS, EYES, JAW, NECK, carArt, dragonArt } from './art.js';
import { CAR, FRONT } from './layout.js';
import { put } from '../../engine/cutouts.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Everything is painted at the size of the ride, the larger of the two.
export async function paintDragon(scale) {
  const { body, head, jaw, wing, tail } = dragonArt();
  const [parts, cars] = await Promise.all([
    Promise.all([body, head, jaw, wing, tail].map(d => rasterize(d, scale))),
    Promise.all(CAR_COLORS.map(async c => { const { back, front } = carArt(c); return { back: await rasterize(back, scale), front: await rasterize(front, scale) }; })),
  ]);
  return { body: parts[0], head: parts[1], jaw: parts[2], wing: parts[3], tail: parts[4], cars };
}

export function createDragon(world, art, count) {
  const { audio, fx } = world;
  const cars = Array.from({ length: count }, (_, i) => ({ rider: null, up: 0, vup: 0, rot: 0, vrot: 0, hop: 0, vhop: 0, glow: 0, x: 0, y: 0, art: art.cars[i % art.cars.length] }));
  let t = rand(0, 9), gape = 0, wantGape = 0, talk = 0, nod = 0, vnod = 0, hop = 0, vhop = 0, blink = 0, flap = 0, look = [0.6, 0.2], mouth = { x: 0, y: 0 }, mid = { x: 0, y: 0 }, mood = '', moodFor = 0;

  const self = {
    cars, art,
    get mouth() { return mouth; },
    get middle() { return mid; },
    // Says a word: the mouth moves for as long as it lasts.
    speak(seconds) { talk = seconds; vnod -= 3; },
    roar(loud = true) { wantGape = 1; talk = 0; self.gapeFor = 0.8; vnod -= 9; vhop -= 420; if (loud) audio.roar(0.9); },
    jump(power = 1) { vhop -= 520 * power; vnod -= 6 * power; },
    feel(what, seconds) { mood = what; moodFor = seconds; },
    // Somebody lands in a car.
    seat(i, pic) { const c = cars[i]; c.rider = pic; c.up = 26; c.vup = -260; c.vhop = 260; c.glow = 1; cars.forEach((o, n) => { if (n !== i) o.vhop -= 160 / (1 + Math.abs(n - i)); }); vhop -= 200; },
    // Everybody out of their seats.
    cheer(power = 1) { for (const c of cars) if (c.rider) { c.vup += rand(330, 520) * power; c.vrot += rand(-7, 7) * power; } },
    empty() { for (const c of cars) c.rider = null; },
    // lift: how weightless the riders are, -1 to 1.
    update(dt, { target = null, lift = 0, wings = 0 } = {}) {
      t += dt;
      talk = Math.max(0, talk - dt);
      if (self.gapeFor > 0) { self.gapeFor -= dt; if (self.gapeFor <= 0) wantGape = 0; }
      if (moodFor > 0) { moodFor -= dt; if (moodFor <= 0) mood = ''; }
      const open = talk > 0 ? 0.25 + 0.5 * Math.abs(Math.sin(t * 13)) : wantGape;
      gape += (open - gape) * Math.min(1, dt * 18);
      vnod += (-nod * 150 - vnod * 9) * dt; nod += vnod * dt;
      vhop += 2300 * dt; hop += vhop * dt;
      if (hop > 0) { hop = 0; vhop *= -0.3; if (Math.abs(vhop) < 40) vhop = 0; }
      blink -= dt; if (blink < -0.12) blink = rand(1.6, 4);
      flap += dt * (3 + wings * 24);
      const [gx, gy] = target ? [clamp((target[0] - mouth.x) / 160, -1, 1), clamp((target[1] - mouth.y + 40) / 160, -1, 1)] : [0.7 + Math.sin(t * 0.7) * 0.3, Math.sin(t * 0.9) * 0.4];
      look[0] += (gx - look[0]) * Math.min(1, dt * 9); look[1] += (gy - look[1]) * Math.min(1, dt * 9);
      for (const c of cars) {
        // Riders rise off the seat on a crest and are pressed into it below.
        const rest = clamp(lift, -0.35, 1) * 70;
        c.vup += ((rest - c.up) * 90 - c.vup * 7) * dt; c.up = Math.max(-14, c.up + c.vup * dt);
        c.vrot += (-c.rot * 60 - c.vrot * 5) * dt; c.rot += c.vrot * dt;
        c.vhop += (-c.hop * 260 - c.vhop * 13) * dt; c.hop += c.vhop * dt;
        c.glow = Math.max(0, c.glow - dt * 1.4);
      }
    },
    // `place(d)` gives { x, y, rot } on the rails, d units behind the head.
    draw(g, k, place) {
      const piece = (sprite, x = 0, y = 0) => sprite && g.drawImage(sprite.canvas, sprite.vb[0] + x, sprite.vb[1] + y, sprite.vb[2], sprite.vb[3]);
      const on = (d, fn) => { const p = place(d); g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(k, k); fn(p); g.restore(); };
      on(CAR * cars.length + 62, () => { g.translate(20, -30); g.rotate(Math.sin(t * 4) * 0.09); g.translate(-20, 30); piece(art.tail); });
      for (let i = cars.length - 1; i >= 0; i--) {
        const c = cars[i];
        on(CAR * i + CAR + 10, p => {
          g.translate(0, c.hop);
          c.x = p.x; c.y = p.y - 60 * k;
          if (c.glow) { g.globalAlpha = c.glow * 0.6; g.fillStyle = '#fff3a8'; g.beginPath(); g.arc(0, -50, 90 * (1.3 - c.glow * 0.4), 0, 7); g.fill(); g.globalAlpha = 1; }
          piece(c.art.back);
          if (c.rider) put(g, c.rider.big || c.rider.little, c.rider.box, 4, -34 - c.up, 108, { rot: c.rot + Math.sin(t * 5 + i) * 0.035, flip: c.rider.card.id !== 'sparrow', foot: true });
          piece(c.art.front);
        });
      }
      on(0, p => {
        g.translate(0, hop);
        mid = { x: p.x, y: p.y - 80 * k };
        const at = (x, y) => ({ x: p.x + (Math.cos(p.rot) * x - Math.sin(p.rot) * (y + hop)) * k, y: p.y + (Math.sin(p.rot) * x + Math.cos(p.rot) * (y + hop)) * k });
        piece(art.body);
        g.save(); g.translate(-18, -58); g.rotate(-0.1 + Math.sin(flap) * 0.42); piece(art.wing); g.restore();
        g.translate(...NECK); g.rotate(nod * 0.35 - gape * 0.12 + Math.sin(t * 2.2) * 0.025);
        mouth = at(NECK[0] + 96, NECK[1] - 8);
        g.save(); g.translate(...JAW); g.rotate(-0.09 + gape * 0.52); piece(art.jaw); g.restore();
        piece(art.head);
        for (const [x, y, r] of EYES) drawEye(g, x, y, r);
      });
    },
  };

  function drawEye(g, x, y, r) {
    g.lineCap = 'round'; g.strokeStyle = '#3a3357';
    if (blink < 0 || mood === 'happy') {
      g.fillStyle = '#62c97a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.lineWidth = 4.5; g.beginPath(); mood === 'happy' ? g.arc(x, y + r * 0.35, r * 0.7, Math.PI * 1.1, Math.PI * 1.9) : g.arc(x, y - r * 0.2, r * 0.75, 0.3, 2.84); g.stroke();
      return;
    }
    g.fillStyle = '#fff'; g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
    const px = x + look[0] * r * 0.4, py = y + look[1] * r * 0.4;
    g.fillStyle = '#3a3357'; g.beginPath(); g.arc(px, py, r * 0.58, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(px + r * 0.2, py - r * 0.24, r * 0.2, 0, 7); g.fill();
  }
  self.puff = () => { const m = mouth; fx.stars(m.x + 14, m.y, 5, 22); world.sparks.smoke(m.x + 12, m.y, 4, { spread: 0.12, up: 0.4, size: world.small * 0.045, tint: 'white', ttl: 1 }); };
  self.front = FRONT;
  return self;
}
