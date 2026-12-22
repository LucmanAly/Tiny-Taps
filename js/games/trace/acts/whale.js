// A whale comes up under the slide and takes it on its fountain. The longer a
// finger holds, the harder it blows; let go and everything comes down again. A
// last breath sends it right out of the picture.

import { put } from '../../../engine/cutouts.js';
import { randFloat as rand } from '../../../engine/rand.js';
import { WHALE } from '../cast.js';
import { drawRider } from '../rider.js';

export async function createWhale(world, api) {
  const { L, water, audio, fx, w, h } = world, { u } = L, { slide, laid } = api, pic = await api.picture(WHALE);
  if (WHALE.sound) audio.load(WHALE.voiceKey, WHALE.sound);
  const S = Math.min(L.giant * 1.1, w * 0.98), pose = { y: 0, rot: 0 }, mid = (laid.span[0] + laid.span[2]) / 2, foot = laid.span[3] + slide.wide * 0.5;
  // The hole is on top of its head, which looks to the left.
  const hole = [-0.3, -0.24], x = mid - hole[0] * S;
  // Three passengers sit where the slide is highest.
  const tops = slide.strokes.map((s, i) => { const p = s.pts.reduce((a, b) => (b.Y < a.Y ? b : a)); return [i, p.len, p.X, p.Y]; }).sort((a, b) => a[3] - b[3]).slice(0, 3);
  const crew = tops.map(([, , X, Y], k) => { const r = api.guest(L.rider * 0.72); r.home = [X, Y - slide.wide * 0.3]; r.k = k; return r; });
  let state = 'rise', t = 0, v = 0, power = 0, holding = null, held = 0, lift = 0, own = 0, sound = 0;
  water.rise(L.pool - 6 * u); audio.rumble(); water.hit(x, -900 * u, w * 0.4);

  const blow = () => { holding = holding || true; };
  const self = {
    done: false, pose, bare: true,
    down(f) { if (state !== 'blow') return false; holding = f; v += 330 * u; audio.hose(); audio.whoosh(); if (Math.random() < 0.4) api.call(WHALE, 0.7); return true; },
    move() {},
    up(f) { if (holding === f || holding === true) { holding = null; if (state === 'blow' && pose.y > 60 * u) audio.plummet(0.5); } },
    help() { if (state === 'blow') { own = 1.3; v += 300 * u; blow(); } },
    look: () => ({ state, high: pose.y, held }),
    update(dt) {
      t += dt;
      lift += ((state === 'dive' ? 0 : 1) - lift) * (1 - Math.exp(-4 * dt));
      if (own > 0 && (own -= dt) <= 0 && holding === true) holding = null;
      power += ((state === 'last' || (state === 'blow' && holding) ? 1 : state === 'blow' ? 0.26 : 0) - power) * (1 - Math.exp(-9 * dt));
      if (state === 'rise' && t > 0.8) { state = 'blow'; t = 0; audio.hose(); api.call(WHALE, 0.9); v = 420 * u; crew.forEach(r => api.call(r.who, 0.4)); }
      if (state === 'blow') {
        if (holding) held += dt;
        const float = 46 * u + Math.sin(world.time * 5) * 9 * u;
        v += (holding ? 950 * u : pose.y > float ? -1500 * u : 700 * u) * dt; if (!holding) v *= Math.exp(-(pose.y < float ? 3 : 0.4) * dt); v = Math.max(-1500 * u, Math.min(900 * u, v));
        pose.y += v * dt; if (pose.y < 0) { pose.y = 0; v = Math.abs(v) * 0.35; if (v > 90 * u) { slide.kick(1); audio.boing(); water.splash(mid, 1.2); world.shake(8); } }
        const roof = h * 0.4; if (pose.y > roof) { pose.y = roof; v = Math.min(v, 0); }
        if (held > 3.2 || t > 17) { state = 'last'; t = 0; audio.jet(); audio.foghorn(); world.shake(18); api.call(WHALE, 1); water.soak(5); }
      }
      if (state === 'last') { v = Math.min(2600 * u, v + 3400 * u * dt); pose.y += v * dt; world.shake(9); if (pose.y > h * 1.5) { state = 'away'; t = 0; fx.stars(mid, L.top + 30 * u, 12, 40 * u); audio.sparkle(); } }
      if (state === 'away') { pose.y = h * 1.5; if (t > 0.7) { state = 'down'; t = 0; v = 0; audio.plummet(1); } }
      if (state === 'down') {
        const k = Math.min(1, t / 0.9); pose.y = h * 1.5 * (1 - k * k); pose.rot = Math.sin(t * 17) * 0.1;
        if (k >= 1) { state = 'dive'; t = 0; pose.rot = 0; slide.kick(2); audio.boom(); world.shake(26); water.splash(mid, 3); water.soak(4); crew.forEach(r => { r.x = r.home[0]; r.y = r.home[1]; api.shoot(r, -Math.PI / 2 + rand(-0.7, 0.7)); }); crew.length = 0; api.cheer(1.2); }
      }
      if (state === 'dive' && t > 0.8) { water.rise(L.pool); self.done = true; }
      if (state !== 'dive') pose.rot = Math.sin(world.time * 3.1) * 0.05 * Math.min(1, pose.y / (60 * u)) + (state === 'last' ? Math.sin(t * 34) * 0.04 : 0);
      if (power > 0.4) {
        slide.kick(0.3); world.shake(4 * power); world.pulse('blow', 0.2, () => audio.hose()); world.pulse('spout', 0.04, () => { const y = foot - pose.y; water.spray(mid + rand(-30, 30) * u, y, rand(-1, 1) * 420 * u, -rand(60, 360) * u, 3, 0.5, 5); });
        if ((sound += dt) > 0.75) { sound = 0; const r = crew[Math.floor(rand(0, crew.length))]; if (r) api.call(r.who, 0.7); }
      }
    },
    behind(g) {
      const y = water.at(x) + S * 0.1 + (1 - lift) * S * 0.8 + Math.sin(world.time * 2) * 4 * u, swell = 1 + power * 0.05 + Math.sin(world.time * 30) * 0.008 * power;
      // The fountain comes out of its head and spreads under the slide.
      const hy = y + hole[1] * S * swell, top = foot - pose.y, wide = slide.wide * (0.6 + power * 0.7);
      if (state !== 'rise' && state !== 'dive' && state !== 'away' && state !== 'down') {
        const { park } = water, wob = Math.sin(world.time * 24) * 3 * u, spread = wide * 1.7;
        g.lineJoin = 'round'; g.fillStyle = park.mid; g.strokeStyle = park.foam; g.lineWidth = 5 * u;
        g.beginPath(); g.moveTo(mid - wide * 0.4, hy + 10 * u); g.quadraticCurveTo(mid - wide * 0.5 + wob, (hy + top) / 2, mid - spread, top); for (let i = 0; i < 5; i++) g.arc(mid - spread * 0.8 + spread * 0.4 * i, top + Math.sin(world.time * 20 + i * 2) * 4 * u, spread * 0.2, Math.PI, 0); g.quadraticCurveTo(mid + wide * 0.5 + wob, (hy + top) / 2, mid + wide * 0.4, hy + 10 * u); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = park.light; g.lineCap = 'round'; g.lineWidth = wide * 0.24; g.setLineDash([26 * u, 22 * u]); g.lineDashOffset = world.time * 700 * u; g.beginPath(); g.moveTo(mid - wide * 0.12, hy); g.lineTo(mid - wide * 0.3, top + 8 * u); g.moveTo(mid + wide * 0.16, hy); g.lineTo(mid + wide * 0.4, top + 8 * u); g.stroke(); g.setLineDash([]);
      }
      put(g, pic.big || pic.little, pic.box, x, y, S * swell, { rot: -0.03 + power * 0.03 });
    },
    draw(g) { for (const r of crew) { drawRider(g, r, u, { x: r.home[0], y: r.home[1] - Math.abs(Math.sin(world.time * (6 + power * 8) + r.k)) * (3 + power * 9) * u }); } },
  };
  return self;
}
