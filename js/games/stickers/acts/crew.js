// Who takes part in a surprise: everybody who is stuck on the page, and, so that it
// is never a lonely one, more of the child's own stickers who come running.

import { randFloat as rand, shuffle } from '../../../engine/rand.js';
import { kindOf } from '../cast.js';

// At least `few` and at most `many`. Those who stay out keep still at home.
export function crew(world, life, cuts, owned, { few = 10, many = 16 } = {}) {
  const { L } = world;
  for (const b of life.list) { Object.assign(b, { run: null, busy: false, held: null, eaten: 0, away: 0, front: false, alpha: 1, h: 0, vh: 0, dizzy: 0 }); b.rot %= 6.283; }
  const people = life.list.slice(-many), here = new Set(people.map(b => b.id));
  const guests = shuffle(owned.filter(id => !here.has(id) && kindOf(id) !== 'treat')).concat(shuffle(owned.filter(id => !here.has(id) && kindOf(id) === 'treat')));
  while (people.length < few && guests.length) {
    const side = people.length % 2 ? -1 : 1, x = rand(0.1, 0.9) * world.w, y = L.top + rand(0.35, 0.9) * (L.floor - L.top);
    people.push(life.add(guests.shift(), { x: side > 0 ? world.w + L.s : -L.s, y, hx: x, hy: y, guest: true }));
  }
  people.forEach(b => { b.act = true; b.kind === 'treat' || cuts.load(b.id); });
  return people;
}
// Everybody goes home; guests hop off the page again.
export function release(world, life, people) {
  const { L } = world;
  people.forEach((b, i) => {
    b.act = null; b.front = true; b.alpha = 1; b.rot %= 6.283; b.cool = 0;
    if (!b.guest) { life.goHome(b, { time: rand(0.45, 0.8), up: rand(90, 220), spin: rand(-1, 1) > 0 ? 6.283 : 0 }); return; }
    const out = b.x > world.w / 2 ? world.w + L.s * 2 : -L.s * 2;
    life.play(b, [life.wait(0.05 * i), life.arc(out, L.floor * rand(0.4, 0.9), { time: 0.6, up: 200, spin: 6.283, k: 1.2, land: q => world.after(0, () => life.remove(q)) }), life.wait(1)], true);
  });
}
// A sticker nobody holds any more: it flies, falls and spins.
export function fling(b, vx, vy, vr = 0) { b.vx = vx; b.vy = vy; b.vr = vr; }
export function fall(b, dt, g) { b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; }
