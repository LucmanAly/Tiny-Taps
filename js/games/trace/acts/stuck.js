// Somebody far too big wants a go, and gets stuck. The water piles up behind,
// the slide swells, every push moves them on a little, and then they shoot out
// of the end, over the top of the screen and back as the biggest cannonball of
// all.

import { put } from '../../../engine/cutouts.js';
import { randFloat as rand } from '../../../engine/rand.js';
import { nextHeavy } from '../cast.js';
import { createRider, drawRider } from '../rider.js';

const PUSHES = 7;

export async function createStuck(world, api) {
  const { L, water, audio, fx, w, h } = world, { u } = L, { slide } = api;
  const who = nextHeavy(), pic = await api.picture(who);
  if (who.sound) audio.load(who.voiceKey, who.sound);
  // The longest stroke is where they stick.
  const i = slide.strokes.reduce((b, s, k) => (s.total > slide.strokes[b].total ? k : b), 0), s = slide.strokes[i];
  const r = createRider(who, pic, '#ff5f7a', L.rider * 1.5);
  let state = 'come', t = 0, len = 0, push = 0, press = 0, rub = 0, vy = 0, x = w / 2, size = 1, last = 0;
  const stuckAt = s.total * 0.4;
  audio.foghorn(); slide.kick(0.8); r.flip = Math.cos(slide.at(i, 1).a) > 0;

  function shove(k = 1) {
    if (state !== 'stuck') return;
    push += k; press = Math.min(1, press + 0.12); audio.strain(Math.round(push * 1.6)); audio.squeak(); slide.kick(0.55); world.shake(4 + push); r.vsq = 5; r.sq += 0.1;
    const p = slide.at(i, len); water.spray(p.x, p.y, 0, -520 * u, 12, 1.4, 5);
    if (Math.random() < 0.4) api.call(who, 0.8);
    if (push >= PUSHES) burst();
  }
  function burst() {
    state = 'out'; t = 0; slide.bulges = []; slide.kick(1.6); slide.flow = 3;
    audio.unstick(); audio.boom(); audio.turbo(); world.shake(20);
    const p = slide.at(i, len); water.spray(p.x, p.y, 0, -900 * u, 34, 3, 7); water.soak(4); fx.stars(p.x, p.y, 12, 80 * u); api.cheer(1);
  }
  return {
    done: false,
    down() { if (state !== 'stuck') return false; shove(1); return true; },
    move(f) { rub += Math.hypot(f.dx, f.dy); if (rub > 90 * u) { rub = 0; shove(0.5); } },
    up() {},
    help() { shove(1); },
    look: () => ({ state, push, x: r.x, y: r.y }),
    update(dt) {
      t += dt;
      r.vsq += (-170 * r.sq - 9 * r.vsq) * dt; r.sq = Math.max(-0.3, Math.min(0.3, r.sq + r.vsq * dt));
      if (state === 'come') {
        len = Math.min(stuckAt, len + dt * s.total * 0.85);
        if (len >= stuckAt) { state = 'stuck'; t = 0; r.vsq = 8; slide.kick(1.2); audio.thud(); audio.squeak(); world.shake(12); api.call(who); }
      }
      if (state === 'stuck') {
        const goal = stuckAt + (s.total * 0.34) * Math.min(1, push / PUSHES);
        len += (goal - len) * (1 - Math.exp(-12 * dt)); press = Math.min(1, press + dt * 0.05);
        const wide = slide.wide;
        slide.bulges = [{ i, len, r: wide * 0.62 + Math.sin(world.time * 9) * 2 * u }, { i, len: Math.max(0, len - 26 - press * 8), r: wide * (0.12 + 0.6 * press) + Math.sin(world.time * 30) * press * 3 * u }, { i, len: Math.max(0, len - 52), r: wide * 0.42 * press }];
        world.pulse('drip', 0.1, () => { const p = slide.at(i, Math.max(0, len - 20)), a = rand(0, 6.283); water.spray(p.x, p.y, Math.cos(a) * 300 * u, Math.sin(a) * 300 * u - 160 * u, 1 + Math.round(press * 3), 0.3, 4); });
        world.shake(press * 3);
        if (t > 14) burst();
      }
      if (state === 'out') {
        len = Math.min(s.total, len + dt * s.total * 1.9);
        if (len >= s.total) { state = 'fly'; t = 0; vy = -h * 2.1; x = r.x; audio.jet(); }
      }
      if (state === 'fly') {
        r.y += vy * dt; r.rot += dt * 16; vy += h * 0.5 * dt; r.x += (w / 2 - r.x) * dt * 2;
        world.pulse('trail', 0.05, () => water.spray(r.x, r.y, 0, 300 * u, 2, 0.4, 5));
        if (r.y < -r.s * 1.5) { state = 'gone'; t = 0; slide.flow = 1; }
      }
      // A moment of nothing, then a shadow on the water.
      if (state === 'gone' && t > 0.55) { state = 'fall'; t = 0; audio.plummet(0.95); r.x = w / 2; r.rot = 0; r.flip = false; size = L.giant; r.y = -size; last = 0; }
      if (state === 'fall') {
        r.y = -size * 0.6 + (water.level + size * 0.55) * Math.min(1, t / 0.95) ** 2; r.rot = Math.sin(t * 20) * 0.12;
        if (t >= 0.95 && !last) {
          last = 1; state = 'splash'; t = 0;
          water.splash(w / 2, 4.2); water.splash(w * 0.24, 1.6, false); water.splash(w * 0.76, 1.6, false); water.soak(9); audio.crash(); audio.boom(); world.shake(34); slide.kick(1.8);
          api.swimmers.concat(api.toys, api.floats).forEach(o => api.leap(o, rand(1.1, 1.6)));
        }
      }
      if (state === 'splash') {
        // Up again, dripping and proud.
        r.y = water.level + size * 0.16 + Math.max(0, 1 - t * 1.7) * size * 0.8;
        if (t > 0.5 && last === 1) { last = 2; api.call(who, 1); fx.hearts(w / 2, h * 0.42, 6); }
        if (t > 1.7) { r.y += (t - 1.7) ** 2 * h * 2; } if (t > 2.3) this.done = true;
      }
      if (['come', 'stuck', 'out'].includes(state)) { const p = slide.at(i, len); r.x = p.x + (state === 'stuck' ? Math.sin(world.time * 34) * press * 3 * u : 0); r.y = p.y - 4 * u; r.rot += (Math.sin(world.time * (state === 'stuck' ? 7 : 20)) * 0.09 - r.rot) * (1 - Math.exp(-14 * dt)); }
    },
    draw(g) { if (['come', 'stuck', 'out'].includes(state)) drawRider(g, r, u); },
    behind(g) { if (state === 'splash') put(g, pic.big || pic.little, pic.box, r.x, r.y - size * 0.28, size * (1 + 0.04 * Math.sin(t * 14) * Math.exp(-2 * t)), { rot: Math.sin(t * 5) * 0.05 }); },
    over(g) {
      if (state === 'fly') drawRider(g, r, u);
      if (state === 'fall') { const k = t / 0.95; g.fillStyle = 'rgba(20, 20, 60, .3)'; g.beginPath(); g.ellipse(w / 2, water.level + 16 * u, size * 0.42 * k, 15 * u * k, 0, 0, 6.3); g.fill(); drawRider(g, r, u, { s: size, bare: true }); }
    },
  };
}
