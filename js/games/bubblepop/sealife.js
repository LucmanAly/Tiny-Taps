// Everybody in the sea who is not eating: the treasure chest, the crab, the
// whale, the waving seaweed, and the friends who tumble out of bubbles.

import { rasterize, blit } from '../../engine/storybook.js';
import { SEA, chestArt, crabArt } from './art.js';
import { WHALE } from './cast.js';

const lerp = (a, b, k) => a + (b - a) * k;

export function picture(src) {
  const img = new Image();
  img.src = src;
  return img;
}

export function createSealife(sea) {
  const { audio, fx } = sea;
  const art = {};
  for (const [name, def] of [['shut', chestArt(false)], ['open', chestArt(true)], ['crab', crabArt(false)], ['snap', crabArt(true)]]) {
    rasterize(def, 1.2).then(s => { art[name] = s; });
  }
  const whaleImg = picture(WHALE);
  const chest = { x: 0, y: 0, s: 1, open: 0, hop: 0 };
  const crab = { x: 0, y: 0, s: 1, jump: 0, vy: 0, dir: 1, t: 0, snap: 0 };
  let whale = null, friends = [], weeds = [], brush = null;

  function place() {
    const { w, h, R } = sea, k = Math.sqrt(w * h) / 1000;
    chest.s = R * 2.5 / 240;
    chest.x = w > h ? w * 0.36 : (190 * k + w - 250 * k) / 2;
    chest.y = h - R * 0.2 - 82 * chest.s;
    crab.s = R * 2 / 250;
    crab.floor = h - R * 0.12 - 50 * crab.s;
    crab.y = crab.floor;
    crab.x = crab.x || w * 0.7;
    weeds = [[0.015, 1.5], [0.1, 1], [0.29, 0.8], [0.74, 0.9], [0.86, 1.25], [0.985, 1.55]].map(([x, tall], i) => ({ x: x * w, h: tall * R * 3, i, push: 0 }));
  }

  function update(dt) {
    chest.open = Math.max(0, chest.open - dt);
    chest.hop = Math.max(0, chest.hop - dt * 3);
    crab.t += dt;
    crab.snap = Math.max(0, crab.snap - dt);
    if (crab.y < crab.floor || crab.vy) {
      crab.vy += sea.h * 3.4 * dt;
      crab.y += crab.vy * dt;
      if (crab.y >= crab.floor) { crab.y = crab.floor; crab.vy = 0; audio.thud(); fx.crumbs(crab.x, crab.floor + 20, '#f6deaa', 8); }
    } else if (Math.sin(crab.t * 0.7) > -0.35) {
      crab.x += crab.dir * sea.R * 0.8 * dt;
      if (crab.x > sea.w - sea.R * 1.2) crab.dir = -1;
      if (crab.x < sea.R * 1.2) crab.dir = 1;
    }
    for (const weed of weeds) weed.push = lerp(weed.push, brush && Math.abs(brush.x - weed.x) < sea.R * 1.6 && brush.y > sea.h * 0.5 ? Math.sign(weed.x - brush.x || 1) : 0, 1 - Math.exp(-5 * dt));
    brush = null;
    if (whale) {
      whale.t += dt;
      whale.x -= (sea.w + whale.size) / 11 * dt;
      if (!whale.blew && whale.x < sea.w * 0.62) { whale.blew = true; spout(); }
      if (whale.x < -whale.size * 0.6) whale = null;
    }
    friends = friends.filter(f => f.t < 4.5 && f.x > -f.size && f.x < sea.w + f.size && f.y > -f.size);
    for (const f of friends) {
      f.t += dt;
      f.spin = Math.max(0, f.spin - dt * 1.6);
      f.size = lerp(f.size, f.full, 1 - Math.exp(-9 * dt));
      if (f.t > 1.1) { f.vx += f.dir * sea.w * 0.5 * dt; f.vy = Math.sin(f.t * 6) * sea.h * 0.1 - sea.h * 0.04; }
      else { f.vx *= 1 - dt * 3; f.vy += (-sea.h * 0.03 - f.vy) * Math.min(1, dt * 4); }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.trail -= dt;
      if (f.trail < 0) { f.trail = 0.16; fx.bubbles(f.x - f.dir * f.size * 0.3, f.y, 1, 8); }
    }
  }

  /* ---- drawing ---- */

  // Long leaves with a pointed tip and wavy edges, swaying with the water.
  function drawWeeds(g) {
    const [front, back] = SEA[sea.mood].weed;
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(80, 58, 52, .7)';
    g.lineWidth = 3;
    for (const { x, h, i, push } of weeds) {
      for (const k of [-1, 1, 0]) {
        const tall = h * (1 - Math.abs(k) * 0.3 + (k > 0 ? 0.1 : 0)), px = x + k * sea.R * 0.36, base = sea.h + 12, wide = sea.R * 0.25;
        const edge = (u, side) => {
          const lean = (Math.sin(sea.time * 1.2 + i + k - u * 2.2) * 0.13 + push * 0.42 + k * 0.1) * h * u * u;
          const half = wide * Math.sin(Math.min(1, u * 1.35 + 0.35) * Math.PI / 2) * (1 - u ** 3) * (1 + 0.24 * Math.sin(u * 19 + side));
          return [px + lean + side * half, base - tall * u];
        };
        g.beginPath();
        for (let n = 0; n <= 14; n++) g.lineTo(...edge(n / 14, -1));
        for (let n = 13; n >= 0; n--) g.lineTo(...edge(n / 14, 1));
        g.closePath();
        g.fillStyle = k ? back : front;
        g.fill();
        g.stroke();
      }
    }
  }

  function drawBack(g) {
    if (whale && whaleImg.complete && whaleImg.naturalWidth) {
      g.save();
      g.translate(whale.x, whaleY());
      g.rotate(Math.sin(whale.t * 1.1) * 0.05 + (whale.roll || 0));
      g.globalAlpha = 0.94;
      g.drawImage(whaleImg, -whale.size / 2, -whale.size / 2, whale.size, whale.size);
      g.restore();
    }
    drawWeeds(g);
    g.save();
    g.translate(chest.x, chest.y);
    g.scale(chest.s * (1 + Math.sin(chest.hop * 9) * chest.hop * 0.12), chest.s * (1 - Math.sin(chest.hop * 9) * chest.hop * 0.12));
    blit(g, chest.open ? art.open : art.shut);
    g.restore();
  }

  function drawFront(g) {
    for (const f of friends) {
      g.save();
      g.translate(f.x, f.y);
      g.rotate(f.spin * f.spin * Math.PI * 4 + Math.sin(f.t * 7) * 0.12);
      if (f.t > 1.1 && f.dir > 0) g.scale(-1, 1);
      if (f.img.complete && f.img.naturalWidth) g.drawImage(f.img, -f.size / 2, -f.size / 2, f.size, f.size);
      g.restore();
    }
    g.save();
    g.translate(crab.x, crab.y);
    g.rotate(crab.vy ? Math.sin(crab.t * 20) * 0.2 : Math.sin(crab.t * 9) * 0.05);
    g.scale(crab.s, crab.s);
    blit(g, crab.vy || crab.snap ? art.snap : art.crab);
    g.restore();
  }

  /* ---- what a finger does ---- */

  const whaleY = () => sea.h * 0.6 + Math.sin(whale.t * 1.4) * sea.h * 0.03;

  // A tall column of bubbles out of the top of the whale's head.
  function spout() {
    const at = () => ({ x: whale.x - whale.size * 0.2, y: whaleY() - whale.size * 0.24 });
    audio.foghorn();
    fx.splash(at().x, at().y, 16, 1.2);
    for (let i = 0; i < 7; i++) {
      sea.later(i * 75, () => {
        if (!whale) return;
        const { x, y } = at();
        audio.trickle();
        fx.bubbles(x, y, 3, 14);
        sea.launch(x, y, (Math.random() - 0.5) * sea.w * 0.75, -sea.h * (0.55 + Math.random() * 0.5));
      });
    }
  }

  function touch(x, y) {
    const friend = friends.find(f => Math.hypot(x - f.x, y - f.y) < f.size * 0.5);
    if (friend) { friend.spin = 1; friend.cry(); fx.hearts(friend.x, friend.y - friend.size * 0.3, 4); return 'friend'; }
    if (Math.hypot(x - crab.x, (y - crab.y) * 1.1) < sea.R * 1.05) {
      if (!crab.vy) crab.vy = -sea.h * 1.15;
      crab.snap = 0.6;
      audio.squeak(); audio.clapClap();
      sea.launch(crab.x, crab.y - sea.R, (Math.random() - 0.5) * 120, -sea.h * 0.7);
      return 'crab';
    }
    if (Math.abs(x - chest.x) < sea.R * 1.3 && Math.abs(y - chest.y) < sea.R * 1.2) {
      chest.open = 1.6;
      chest.hop = 1;
      audio.sparkle();
      fx.stars(chest.x, chest.y - sea.R * 0.6, 8, sea.R);
      for (let i = 0; i < 5; i++) sea.later(i * 70, () => sea.launch(chest.x, chest.y - sea.R * 0.4, (Math.random() - 0.5) * sea.w * 0.8, -sea.h * (0.6 + Math.random() * 0.5)));
      return 'chest';
    }
    if (whale && Math.hypot((x - whale.x) / (whale.size * 0.42), (y - whaleY()) / (whale.size * 0.24)) < 1) { spout(); return 'whale'; }
    return null;
  }

  return {
    place, update, drawBack, drawFront, touch,
    brush(x, y) { brush = { x, y }; },
    callWhale() {
      if (whale) return;
      const size = Math.min(sea.w * 1.25, sea.h * 1.1, 1100);
      whale = { size, x: sea.w + size * 0.55, t: 0, blew: false };
    },
    // Somebody is free: a somersault, a hello, and away they swim.
    free(b, cry) {
      cry();
      friends.push({ img: b.img, x: b.x, y: b.y, vx: 0, vy: -sea.h * 0.35, size: b.r * 1.5, full: sea.R * 3.9, dir: b.x < sea.w / 2 ? 1 : -1, t: 0, spin: 1, trail: 0, cry });
    },
    get whale() { return whale; },
  };
}
