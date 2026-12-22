// Everybody's hiding place: a lid that flies off, an animal on a spring that
// shoots out with the lid on its head, and a plate of food once it has found
// its other half.

import { rasterize } from '../../engine/storybook.js';
import { randFloat as rand } from '../../engine/rand.js';
import { LIDS } from './cast.js';
import { hideout } from './art.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

const images = new Map();
export function imageOf(who) {
  if (!images.has(who.id)) { const img = new Image(); img.src = who.art; images.set(who.id, img); }
  return images.get(who.id);
}
// An animal painted once at the size it is needed, or as its own shadow.
export async function cutout(who, size, dpr, shadow = false) {
  const img = imageOf(who), c = document.createElement('canvas');
  try { await img.decode(); } catch (e) { return null; }
  c.width = c.height = Math.max(8, Math.round(size * dpr));
  const p = c.getContext('2d');
  p.imageSmoothingQuality = 'high';
  p.drawImage(img, 0, 0, c.width, c.height);
  if (shadow) { p.globalCompositeOperation = 'source-in'; p.fillStyle = '#4d4570'; p.fillRect(0, 0, c.width, c.height); }
  return c;
}

// Draws an animal standing on (x, foot), turned and squashed around `pivot`:
// 0 at its feet, 0.5 in its middle.
export function stand(g, art, x, foot, size, { rot = 0, sx = 1, sy = 1, pivot = 0 } = {}) {
  if (!art) return;
  g.save();
  g.translate(x, foot - size * pivot);
  g.rotate(rot);
  g.scale(sx, sy);
  g.drawImage(art, -size / 2, -size * (0.96 - pivot), size, size);
  g.restore();
}

export async function createBoxes(world, L, { who, kind }) {
  const { audio } = world, k = L.s / 100, lids = LIDS.slice(0, Math.max(8, who.length)).sort(() => Math.random() - 0.5);
  const list = await Promise.all(who.map(async (one, i) => {
    const place = hideout(kind, lids[i]), spot = L.spots[i], size = spot.s * 1.14 * (one.scale || 1);
    const [back, front, lid, art] = await Promise.all([
      rasterize(place.back, k * world.dpr), place.front && rasterize(place.front, k * world.dpr), rasterize(place.lid, k * world.dpr),
      cutout(one.who, size, world.dpr, one.shadow),
    ]);
    return {
      i, who: one.who, small: (one.scale || 1) < 0.9, shadow: !!one.shadow, rim: place.rim / 100 * spot.s, back, front, lidArt: lid, art, color: lids[i][0], size,
      x: spot.x, y: spot.y, s: spot.s, state: 'empty', out: 0, vout: 0, lean: 0, vlean: 0, hop: 0, vhop: 0, kick: null, shiver: 0, blink: 0,
      lid: { on: 'away', x: 0, y: -world.h, vx: 0, vy: 0, rot: 0, vr: 0 }, seen: false, cream: 0, spin: 0, puffed: 0, peep: 0, food: null, foodUp: 0, bob: rand(0, 6), away: false,
    };
  }));

  // Where the top of the head is, from the foot of the box: the lid's place.
  const crown = b => {
    const y = -b.rim + (1 - b.out) * b.s * 0.34 - b.out * b.s * 0.2, tall = b.size * (0.96 - b.who.face[1] * 0.35) * grown(b);
    return { x: (b.who.face[0] - 0.5) * b.size * grown(b) + Math.sin(b.lean) * tall, y: y - tall * Math.cos(b.lean) };
  };
  const grown = b => 0.4 + 0.6 * clamp(b.out, 0, 1);

  const self = {
    list,
    // Off with the lid, up with the animal.
    open(b) {
      b.state = 'out';
      b.vout = 9.5;
      b.vlean = rand(3.4, 5) * (Math.random() < 0.5 ? -1 : 1);
      b.peep = 0;
      self.toss(b, 1);
      b.vhop = Math.min(b.vhop, -world.h * 0.12);
    },
    toss(b, power) {
      const l = b.lid;
      if (l.on === 'box') Object.assign(l, { x: 0, y: -b.rim, rot: 0 });
      Object.assign(l, { on: 'air', vx: rand(-40, 40), vy: -world.h * (0.85 + power * 0.42), vr: rand(9, 15) * (Math.random() < 0.5 ? -1 : 1) });
    },
    // Looks out for a moment and is gone again.
    peek(b) { if (b.state !== 'shut') return; b.peep = 0.75; b.vout = 5; self.toss(b, -0.35); },
    shut(b) {
      if (b.state !== 'out' && b.state !== 'in') return;
      b.state = 'shut';
      b.peep = b.cream = b.spin = b.puffed = 0;
      if (b.lid.on === 'away') Object.assign(b.lid, { on: 'air', x: 0, y: -world.h * 0.5, vx: 0, vy: world.h * 0.5, vr: 0, rot: 0 });
    },
    // Falls out of the sky, animal and all.
    drop(b) { b.state = 'in'; b.out = 1; b.hop = -world.h * 1.05; b.vhop = world.h * 0.4; },
    // The lid sails off for good, and there is lunch where the box was.
    clear(b, food) {
      if (b.lid.on !== 'gone') Object.assign(b.lid, { on: 'gone', vx: rand(-1, 1) * world.w * 0.7, vy: -world.h * 1.15, vr: rand(10, 18), age: 0 });
      b.state = 'found'; b.food = food; b.foodUp = 0; b.out = b.vout = 0; b.cream = b.spin = b.puffed = 0;
    },
    foot: b => b.y + world.cloth.at(b.x) * 0.92 + b.hop,
    // The middle of whoever is out, or of the box.
    middle(b) {
      if (b.state === 'found') return { x: b.x, y: self.foot(b) - b.size * 0.5 };
      return b.out > 0.3 ? { x: b.x + Math.sin(b.lean) * b.size * 0.5, y: self.foot(b) - b.rim - b.s * 0.2 - b.size * 0.5 } : { x: b.x, y: self.foot(b) - b.s * 0.4 };
    },
    face(b) { const m = self.middle(b); return { x: m.x + (b.who.face[0] - 0.5) * b.size, y: m.y + (b.who.face[1] - 0.45) * b.size }; },
    update(dt) {
      const G = world.h * 3.6;
      for (const b of list) {
        if (b.kick && (b.kick.wait -= dt) <= 0) { b.vhop = Math.min(b.vhop, -b.kick.v); b.kick = null; }
        if (b.hop < 0 || b.vhop < 0) {
          b.vhop += G * dt; b.hop += b.vhop * dt;
          if (b.hop >= 0) {
            b.hop = 0;
            if (b.vhop > world.h * 0.5) { world.cloth.poke(b.x, b.vhop * 0.012, 0.07); b.vhop *= -0.28; if (b.state === 'in') { audio.thud(); b.vout = 4; b.vlean = rand(-3, 3); } } else b.vhop = 0;
          }
        }
        b.shiver = Math.max(0, b.shiver - dt);
        b.bob += dt;
        if (b.food) b.foodUp = Math.min(1, b.foodUp + dt * 5);
        const want = b.state === 'out' || b.state === 'in' ? 1 : b.peep > 0 ? 0.62 : 0;
        b.peep = Math.max(0, b.peep - dt);
        if (b.state === 'found') continue;
        const stiff = want ? 230 : 330, drag = want ? 8.5 : 34;
        for (let left = dt; left > 0; left -= 0.008) {
          const h = Math.min(0.008, left);
          b.vout += ((want - b.out) * stiff - b.vout * drag) * h; b.out += b.vout * h;
          b.vlean += (-b.lean * 150 - b.vlean * 3.2) * h; b.lean += b.vlean * h;
        }
        if (b.out < 0) { b.out = 0; b.vout = 0; }
        if (want === 0) b.vlean *= 0.8;
        const l = b.lid;
        if (l.on === 'air') {
          l.vy += G * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.vr * dt;
          const top = b.out > 0.25 ? crown(b) : { x: 0, y: -b.rim };
          if (l.vy > 0 && l.y >= top.y) {
            if (b.out > 0.25 || want) { l.on = 'head'; l.rot = rand(-0.5, 0.5); b.vlean += rand(-2, 2); audio.pluck(); }
            else self.lidDown(b);
          }
        } else if (l.on === 'head' && b.out < 0.12) self.lidDown(b);
      }
      for (const b of list) if (b.lid.on === 'gone') { const l = b.lid; l.vy += world.h * 2.4 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.vr * dt; }
    },
    lidDown(b) {
      Object.assign(b.lid, { on: 'box', x: 0, y: -b.rim, rot: 0 });
      b.vhop = Math.min(b.vhop, -world.h * 0.06);
      audio.click(); audio.thud();
      world.fx.crumbs(b.x, self.foot(b) - b.rim, '#fff6e0', 4);
    },
    draw(g, b, foodArt) {
      if (b.state === 'empty') return;
      const foot = self.foot(b), k = b.s / 100, put = (art, x = 0, y = 0) => art && g.drawImage(art.canvas, x + art.vb[0] * k, y + art.vb[1] * k, art.vb[2] * k, art.vb[3] * k);
      g.save();
      g.translate(b.x, foot);
      if (b.state === 'found') {
        g.fillStyle = 'rgba(70, 40, 60, 0.18)';
        g.beginPath(); g.ellipse(0, -b.hop, b.s * 0.42, b.s * 0.09, 0, 0, 7); g.fill();
        if (!b.away) {
          const beat = Math.sin(b.bob * 7) * 0.035, air = clamp(-b.hop / b.s, 0, 1);
          stand(g, b.art, 0, 0, b.size, { sx: 1 + beat - air * 0.1, sy: 1 - beat + air * 0.14, rot: Math.sin(b.bob * 3.5) * 0.05 });
        }
        const art = foodArt[b.food];
        if (art) { const f = b.s * 0.46 * (1 + Math.sin(b.foodUp * Math.PI) * 0.5) * b.foodUp; g.translate(b.s * 0.3, -f * 0.36); g.rotate(Math.sin(b.bob * 7) * 0.08); g.drawImage(art.canvas, -f / 2, -f / 2, f, f); }
        g.restore();
        return;
      }
      if (b.shiver > 0) { g.rotate(Math.sin(world.time * 46) * 0.075 * Math.min(1, b.shiver * 3)); g.translate(0, -Math.abs(Math.sin(world.time * 23)) * 5 * k); }
      g.fillStyle = 'rgba(70, 40, 60, 0.18)';
      g.beginPath(); g.ellipse(0, 1 - b.hop, b.s * 0.5, b.s * 0.1, 0, 0, 7); g.fill();
      put(b.back);
      if (b.out > 0.03) {
        const y = -b.rim + (1 - b.out) * b.s * 0.34 - b.out * b.s * 0.2, size = b.size * grown(b), long = clamp(1 + (b.out - 1) * 0.55, 0.8, 1.5) * (1 + b.puffed * 0.16);
        // The spring under its feet.
        g.lineCap = g.lineJoin = 'round';
        const from = -b.rim + 7 * k, turns = 5;
        if (y < from) {
          g.beginPath(); g.moveTo(-13 * k, from);
          for (let i = 1; i <= turns * 2; i++) g.lineTo((i % 2 ? 13 : -13) * k + Math.sin(b.lean) * 10 * k * i / turns, from + (y - from) * i / (turns * 2));
          g.strokeStyle = '#5a5272'; g.lineWidth = 8 * k; g.stroke();
          g.strokeStyle = '#d5dbea'; g.lineWidth = 4 * k; g.stroke();
        }
        stand(g, b.art, 0, y, size, { rot: b.lean, sx: (b.spin > 0 ? Math.cos(world.time * 17) : 1) / Math.sqrt(long) * (1 + b.puffed * 0.2), sy: long });
        if (b.cream > 0) {
          g.save(); g.translate(0, y); g.rotate(b.lean); g.scale(1 / Math.sqrt(long), long);
          const x = (b.who.face[0] - 0.5) * size, fy = -(0.96 - b.who.face[1]) * size, r = size * 0.2 * Math.min(1, b.cream * 6);
          g.fillStyle = '#fffaf2'; g.strokeStyle = '#ecd3dc'; g.lineWidth = 2.5 * k;
          g.beginPath();
          for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, q = r * (1 + Math.sin(a * 7 + b.i) * 0.14); g.lineTo(x + Math.cos(a) * q * 1.1, fy + Math.sin(a) * q); }
          g.closePath(); g.fill(); g.stroke();
          g.beginPath(); g.ellipse(x - r * 0.2, fy + r * 1.1, r * 0.17, r * 0.5, 0, 0, 7); g.ellipse(x + r * 0.45, fy + r * 0.95, r * 0.14, r * 0.42, 0, 0, 7); g.fill();
          // Two eyes blink out of it.
          g.fillStyle = '#3a3357';
          const open = Math.sin(world.time * 9) > -0.3 ? 1 : 0.15;
          for (const side of [-1, 1]) { g.beginPath(); g.ellipse(x + side * r * 0.36, fy - r * 0.12, r * 0.13, r * 0.17 * open, 0, 0, 7); g.fill(); }
          g.restore();
        }
      }
      put(b.front);
      g.restore();
    },
    drawLid(g, b) {
      const l = b.lid, k = b.s / 100;
      if (l.on === 'away' || (l.on === 'gone' && l.y > world.h)) return;
      const foot = self.foot(b);
      let { x, y, rot } = l, size = 1;
      if (l.on === 'head') { const top = crown(b); x = top.x; y = top.y; rot = b.lean + l.rot * 0.4 + Math.sin(world.time * 6 + b.i) * 0.06; size = 0.74; }
      if (l.on === 'box') y = -b.rim;
      g.save();
      g.translate(b.x + x, foot + y);
      g.rotate(rot + (l.on === 'box' && b.shiver > 0 ? Math.sin(world.time * 46) * 0.11 : 0));
      g.scale(size, size);
      g.drawImage(b.lidArt.canvas, b.lidArt.vb[0] * k, b.lidArt.vb[1] * k, b.lidArt.vb[2] * k, b.lidArt.vb[3] * k);
      g.restore();
    },
  };
  return self;
}
