// What reacts on a page: four things on each, one file per page in things/. Every
// thing answers a tap and does something with a sticker that is dropped on it:
//
//   x, y, r              where it is touched
//   tap(x, y)            a finger touched it
//   take(b)              a sticker landed on it; false if it had no use for it
//   free(b)              somebody pulled that sticker out again before it was done
//   update(dt), draw(g)  and over(g), drawn in front of the stickers
//
// `rise` goes from 0 to 1 when the page pops up.

import { still, rasterize } from '../../engine/storybook.js';
import { THING_ART } from './art.js';
import { farm } from './things/farm.js';
import { jungle } from './things/jungle.js';
import { ocean } from './things/ocean.js';
import { space } from './things/space.js';

const MAKE = { farm, jungle, ocean, space };
export const NEEDS = {
  farm: ['barn', 'door', 'hay', 'mud', 'rays', 'sun'],
  jungle: ['cliff', 'pool', 'palm', 'stem', 'jawUp', 'jawLow'],
  ocean: ['shellUp', 'shellLow'],
  space: ['moon', 'ball', 'rim', 'alien0', 'alien1', 'alien2'],
};

export async function loadThings(page, world) {
  const { L, dpr } = world, art = {};
  await Promise.all(NEEDS[page].map(async name => { const a = await still(await rasterize(THING_ART[name], Math.min(3.4, L.k * dpr))); if (a) art[name] = a; }));
  return art;
}
export function closeThings(art) { for (const a of Object.values(art)) for (const c of [a.canvas, a.little]) if (c && c.close) c.close(); }

export function createThings(page, world, life, cuts, art) {
  const { L } = world;
  // Draws one of the pieces around the spot where it is hinged.
  const put = (g, name, x, y, { rot = 0, sx = 1, sy = 1, k = 1, alpha = 1 } = {}) => {
    const a = art[name];
    if (!a || !k) return;
    const [vx, vy, vw, vh] = a.vb, q = L.k * k;
    g.save(); if (alpha < 1) g.globalAlpha *= alpha; g.translate(x, y); g.rotate(rot); g.scale(q * sx, q * sy); g.drawImage(a.canvas, vx, vy, vw, vh); g.restore();
  };
  const spot = (tall, wide) => { const [x, y] = L.tall ? tall : wide; return { x: world.w * x, y: L.floor * y }; };
  const list = MAKE[page](world, life, { put, spot, cuts });
  list.forEach((o, i) => {
    o.rise = 0; o.vr = 0; o.wait = 0.16 + i * 0.12; o.guests = [];
    const take = o.take; o.take = b => { if (take(b) === false) return false; o.guests.push({ b, run: b.run }); return true; };
  });
  const best = (x, y, more = 0) => list.filter(o => Math.hypot(o.x - x, (o.ty ?? o.y) - y) < o.r + more).sort((a, b) => Math.hypot(a.x - x, (a.ty ?? a.y) - y) - Math.hypot(b.x - x, (b.ty ?? b.y) - y))[0];
  return {
    list,
    tap(x, y) { const o = best(x, y, 8 * L.u); if (!o) return false; o.tap(x, y); return true; },
    // What a sticker would land on there.
    at: (x, y) => best(x, y, -12 * L.u),
    // Somebody goes there without being asked.
    visit(b) { const some = list.filter(o => !o.big && !o.taken?.()), o = some[Math.floor(Math.random() * some.length)]; return !!o && o.take(b) !== false; },
    update(dt, open) {
      for (const o of list) {
        if (open) { if (o.wait > 0) o.wait -= dt; else { o.vr += ((1 - o.rise) * 190 - 11 * o.vr) * dt; o.rise = Math.max(0, o.rise + o.vr * dt); } }
        for (const q of o.guests) if (q.b.run !== q.run) { q.gone = true; if (o.free) o.free(q.b); }
        o.guests = o.guests.filter(q => !q.gone);
        o.update(dt);
      }
    },
    draw(g) { for (const o of list) if (o.rise > 0.01) o.draw(g); },
    over(g) { for (const o of list) if (o.over && o.rise > 0.01) o.over(g); },
    stop() { for (const o of list) if (o.stop) o.stop(); },
  };
}
