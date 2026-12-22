// The slide wakes up. Its strokes link into one long rubber snake that chases a
// finger, swallows whatever floats by, gets longer and fatter with every bite,
// burps it all out again and curls back into the shape it had.

import { drawFace } from '../../../engine/face.js';
import { randFloat as rand } from '../../../engine/rand.js';
import { INK } from '../slide.js';

const FULL = 8;

export async function createSnake(world, api) {
  const { L, water, audio, fx, w, h } = world, { u } = L, { slide } = api, GAP = 9 * u;
  // From the end of the last stroke back to the start of the first.
  const home = [];
  [...slide.strokes].reverse().forEach(s => { const n = Math.max(2, Math.round((s.pts[s.pts.length - 1].len * api.laid.S) / GAP)); for (let k = n; k >= 0; k--) { const p = s.pts[Math.round(k / n * (s.pts.length - 1))]; home.push({ x: p.X, y: p.Y }); } });
  const body = home.map(p => ({ ...p })), color = slide.strokes[0].color, stripe = (slide.strokes[1] || { color: ['#ffd93a', '#ffd93a'] }).color[0];
  const food = [], lumps = [];
  let state = 'wake', t = 0, eaten = 0, fat = 0, dir = -Math.PI / 2, mouth = 0, bite = 0, target = null, wander = 0, tongue = 0, spat = 0;
  const top = L.top + 40 * u, low = L.pool - 20 * u;
  slide.kick(1.6); audio.unstick(); audio.jingle();

  const serve = (x = rand(0.14, 0.86) * w, y = rand(top + 40 * u, low - 30 * u)) => { if (food.length < 9) food.push({ x, y, x0: x, y0: y, t: 0, p: rand(0, 6) }); };
  function swallow(o) {
    food.splice(food.indexOf(o), 1); eaten++; bite = 1; fat = Math.min(1, fat + 0.12); lumps.push({ k: 0 });
    audio.chomp(); api.sing(1.1); world.shake(3); water.spray(o.x, o.y, 0, -260 * u, 7, 2.6, 4);
    const tail = body[body.length - 1]; for (let k = 0; k < 7; k++) body.push({ ...tail });
    if (eaten >= FULL && state === 'hunt') { state = 'full'; t = 0; target = null; audio.strain(5); }
  }
  const self = {
    done: false, own: true, bare: true,
    down(f) { target = f; serve(f.x, f.y); audio.pop(); },
    move(f) { target = f; world.pulse('drop', 0.32, () => serve(f.x, f.y)); },
    up(f) { if (target === f) target = null; },
    help() { serve(); serve(); },
    look: () => ({ state, eaten, x: body[0].x, y: body[0].y, food: food.map(o => [o.x, o.y]) }),
    update(dt) {
      t += dt; mouth += ((bite > 0.3 || state === 'burp' ? 1 : 0) - mouth) * (1 - Math.exp(-18 * dt)); bite = Math.max(0, bite - dt * 3.4); tongue += dt;
      const head = body[0];
      if (state === 'wake') { for (const [k, p] of body.entries()) { p.x = home[k].x + Math.sin(k * 0.24 - t * 15) * 9 * u * Math.min(1, t * 2); p.y = home[k].y + Math.cos(k * 0.2 - t * 13) * 4 * u; } if (t > 0.8) { state = 'hunt'; t = 0; serve(); serve(); serve(); } return; }
      if (state === 'hunt' || state === 'full') {
        // After the finger, else after the closest bite, else wherever.
        const near = food.slice().sort((a, b) => Math.hypot(a.x - head.x, a.y - head.y) - Math.hypot(b.x - head.x, b.y - head.y))[0], goal = target || near || { x: w * (0.5 + 0.34 * Math.sin(wander)), y: (top + low) / 2 + Math.sin(wander * 1.7) * (low - top) * 0.34 };
        wander += dt * 1.6;
        const want = Math.atan2(goal.y - head.y, goal.x - head.x), turn = Math.atan2(Math.sin(want - dir), Math.cos(want - dir)), far = Math.hypot(goal.x - head.x, goal.y - head.y), v = (target ? Math.min(760, 260 + far * 4 / u) : 420) * u * (state === 'full' ? 0.25 : 1);
        dir += turn * (1 - Math.exp(-(target ? 15 : 7) * dt)) + Math.sin(world.time * 9) * 0.02;
        if (far > 12 * u) { head.x += Math.cos(dir) * v * dt; head.y += Math.sin(dir) * v * dt; }
        head.x = Math.max(24 * u, Math.min(w - 24 * u, head.x)); head.y = Math.max(top, Math.min(low, head.y));
        world.pulse('slither', 0.24, () => audio.rustle());
        for (const o of [...food]) { o.t += dt; o.x = o.x0 + Math.sin(o.t * 1.6 + o.p) * 14 * u; o.y = o.y0 + Math.cos(o.t * 2 + o.p) * 8 * u; if (o.t > 0.12 && Math.hypot(o.x - head.x, o.y - head.y) < 46 * u) swallow(o); }
        if (state === 'hunt' && food.length < 2) serve();
        if (state === 'hunt' && t > 20) { state = 'full'; t = 0; }
        if (state === 'full') { world.shake(t * 9); world.pulse('grr', 0.24, () => audio.strain(5 + t * 5)); if (t > 1) { state = 'burp'; t = 0; audio.bigBurp(1.3); world.shake(22); water.soak(3); api.cheer(1.2); } }
      }
      if (state === 'burp') {
        fat = Math.max(0, fat - dt * 0.9); world.shake(12 * (1 - t));
        if (spat < eaten + 5 && t > spat * 0.07) { spat++; api.float(head.x, head.y, rand(0.08, 0.92) * w, rand(300, 780)); fx.bubbles(head.x, head.y, 2, 14 * u); }
        head.x += Math.sin(t * 50) * 1.5; if (t > 1.3) { state = 'home'; t = 0; audio.whoosh(); audio.spring(2); for (const p of body) { p.x0 = p.x; p.y0 = p.y; } }
      }
      if (state === 'home') {
        const k = Math.min(1, t / 0.75), e = k * k * (3 - 2 * k);
        body.forEach((p, i) => { const q = home[Math.min(home.length - 1, Math.round(i / (body.length - 1) * (home.length - 1)))]; p.x = p.x0 + (q.x - p.x0) * e; p.y = p.y0 + (q.y - p.y0) * e; });
        if (k >= 1) { audio.pop(); self.done = true; }
        return;
      }
      // Everybody else follows whoever is in front, like a chain.
      const most = 2300 * u * dt;
      for (let i = 1; i < body.length; i++) { const p = body[i - 1], q = body[i], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d > GAP) { const move = Math.min(most, d - GAP); q.x -= dx / d * move; q.y -= dy / d * move; } }
      for (const l of lumps) l.k += dt * 0.8;
      for (let i = lumps.length; i--;) if (lumps[i].k > 1) lumps.splice(i, 1);
    },
    draw(g) {
      const path = new Path2D(); body.forEach((p, i) => { if (i % 2 === 0 || i === body.length - 1) path.lineTo(p.x, p.y); });
      for (const o of food) api.drawSnack(o.x, o.y, 46 * u * Math.min(1, o.t * 8), Math.sin(o.t * 3 + o.p) * 0.2);
      const bulges = lumps.map(l => ({ ...body[Math.min(body.length - 1, Math.floor(l.k * body.length))], r: slide.wide * 0.28 })), k = 0.85 + fat * 0.4;
      slide.tubes(g, [{ path, color: [color[0], color[0]], bulges, dry: true }], { liquid: false, k });
      g.save(); g.strokeStyle = stripe; g.lineWidth = slide.wide * 0.8 * k; g.lineCap = 'butt'; g.setLineDash([11 * u, 30 * u]); g.stroke(path); g.restore();
      slide.gloss(g, [{ path }], k);
      const p = body[0], r = slide.wide * (0.86 + fat * 0.26), look = target || food[0] || { x: p.x, y: p.y - 1 }, d = Math.hypot(look.x - p.x, look.y - p.y) || 1;
      if (Math.sin(tongue * 6) > 0.3 && mouth < 0.3) { g.strokeStyle = '#f0324f'; g.lineCap = 'round'; g.lineWidth = 5 * u; const x = p.x + Math.cos(dir) * r * 1.5, y = p.y + Math.sin(dir) * r * 1.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(x, y); g.lineTo(x + Math.cos(dir + 0.7) * 12 * u, y + Math.sin(dir + 0.7) * 12 * u); g.moveTo(x, y); g.lineTo(x + Math.cos(dir - 0.7) * 12 * u, y + Math.sin(dir - 0.7) * 12 * u); g.stroke(); }
      g.fillStyle = color[0]; g.strokeStyle = INK; g.lineWidth = 4.5 * u; g.beginPath(); g.ellipse(p.x, p.y, r * 1.1, r, 0, 0, 6.3); g.fill(); g.stroke();
      drawFace(g, p.x, p.y, r, { mood: mouth > 0.4 ? 'oh' : state === 'full' ? 'dizzy' : 'smile', look: [(look.x - p.x) / d, (look.y - p.y) / d], blink: world.time % 3 < 0.12 });
    },
  };
  return self;
}
