// One hungry shark (or fish). It chases whatever the child pops, snaps it up,
// swells like a balloon, and when it is full it lets go: a long raspberry and
// a wild flight around the whole screen, popping everything on the way.
//
// `sea` is the game: { w, h, floor, quiet, bubbles, fx, audio, shake,
// onEat(eater, pearl), onSpit(eater, pearl), onFull, onWhizz, onGone, whizzPop(bubble) }.

const TAU = Math.PI * 2;
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export const WHIZZ_TIME = 3.1;

export function createEater(sea, puppet, { size, want = {}, need = 7, side = 1, lane = 0.42 }) {
  const e = {
    puppet, size, want, need, color: puppet.def.color,
    x: side > 0 ? sea.w + size * 0.7 : -size * 0.7, y: sea.h * lane, vx: 0, vy: 0,
    face: side, faceTo: side, rot: 0,
    open: 0, fat: 0, fed: 0, promised: 0, misses: 0,
    state: 'hungry', t: 0, age: Math.random() * 9, swim: 0,
    shut: 0, squash: 0, no: 0, roll: 0, trail: 0, inside: false, heading: 0,
  };

  const mouth = (face = e.face) => {
    const m = puppet.mouth(e.size, e.fat);
    return { x: e.x + m.x * face, y: e.y + m.y };
  };
  const enter = state => { e.state = state; e.t = 0; };

  // Swims toward a point; `pull` is how hard.
  function swimTo(tx, ty, pull, drag, dt) {
    e.vx += ((tx - e.x) * pull - e.vx * drag) * dt;
    e.vy += ((ty - e.y) * pull - e.vy * drag) * dt;
    const top = Math.max(sea.w, sea.h) * 2.4, v = Math.hypot(e.vx, e.vy);
    if (v > top) { e.vx *= top / v; e.vy *= top / v; }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
  }

  function keepInside() {
    const mx = Math.min(e.size * (0.36 + e.fat * 0.1), sea.w * 0.46), my = e.size * 0.24;
    if (!e.inside) { e.inside = e.x > mx && e.x < sea.w - mx; return; }
    e.x = Math.max(mx, Math.min(sea.w - mx, e.x));
    e.y = Math.max(my + 20, Math.min(sea.floor - my * 0.4, e.y));
  }

  function hungry(dt) {
    const mine = sea.pearls.filter(p => p.to === e);
    if (!mine.length) e.promised = e.fed;
    let next = null, near = Infinity;
    for (const p of mine) {
      const m = mouth(), d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < near) { near = d; next = p; }
    }
    if (next) {
      if (Math.abs(next.x - e.x) > e.size * 0.12) e.faceTo = next.x < e.x ? 1 : -1;
      const m = puppet.mouth(e.size, e.fat);
      swimTo(next.x - m.x * e.faceTo, next.y - m.y, 46, 10, dt);
      if (!e.shut) e.open = lerp(e.open, near < e.size * 0.9 ? 1.15 : 0.7, ease(24, dt));
      if (near < e.size * 0.1 + 10 || next.age > 0.95) bite(next);
    } else {
      // Nothing coming: potter about, or beg next to a bubble it would like.
      const beg = e.inside && sea.idle > 3.2 ? sea.nearestWanted(e) : null;
      if (beg) {
        e.faceTo = beg.x < e.x ? 1 : -1;
        const m = puppet.mouth(e.size, e.fat);
        swimTo(beg.x - m.x * e.faceTo + e.faceTo * (beg.r + e.size * 0.1), beg.y - m.y, 7, 4, dt);
        e.open = lerp(e.open, 0.55 + 0.45 * Math.sin(e.age * 9), ease(18, dt));
      } else {
        const tx = sea.w * (0.5 + 0.24 * Math.sin(e.age * 0.55 + e.need)), ty = sea.h * (lane + 0.13 * Math.sin(e.age * 0.8 + e.need * 2));
        swimTo(tx, ty, 2.6, 2.6, dt);
        if (Math.abs(e.vx) > sea.w * 0.05) e.faceTo = e.vx < 0 ? 1 : -1;
        if (!e.shut) e.open = lerp(e.open, 0.2 + 0.2 * Math.sin(e.age * 3.4), ease(8, dt));
      }
    }
    keepInside();
    e.rot = lerp(e.rot, Math.max(-0.35, Math.min(0.35, -e.vy / sea.h * 0.35)) * e.face, ease(9, dt));
    if (e.fed >= e.need && !mine.length) { enter('full'); sea.onFull(e); }
  }

  function bite(p) {
    sea.pearls.splice(sea.pearls.indexOf(p), 1);
    e.open = 0;
    e.shut = 0.1;
    e.squash = 1;
    if (p.ok) { e.fed++; sea.onEat(e, p); return; }
    e.shut = 0.32;
    e.misses++;
    sea.later(300, () => {
      if (e.state !== 'hungry') return;
      e.no = 0.75;
      e.open = 0.9;
      e.squash = 1;
      sea.onSpit(e, p);
    });
  }

  // Too full: it floats up like a balloon and trembles.
  function full(dt) {
    swimTo(sea.w * (sea.eaters.length > 1 ? (e.x > sea.w / 2 ? 0.66 : 0.34) : 0.5), sea.h * 0.4 + Math.sin(e.age * 5) * 6, 14, 6, dt);
    e.open = 0;
    e.rot = Math.sin(e.age * 26) * 0.05 * (1 + e.t);
    e.trail -= dt;
    if (e.trail < 0) { e.trail = 0.2; sea.audio.puff(4 + e.t * 9); e.squash = 0.7; }
    if (e.t > 1.5) letGo();
  }

  function letGo() {
    if (e.state !== 'full') return;
    enter('whizz');
    e.heading = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    sea.onWhizz(e);
  }

  function whizz(dt) {
    const k = e.t / WHIZZ_TIME, w = sea.w, h = sea.floor;
    if (sea.quiet) {
      // Calm: it sighs, shrinks and sinks a little instead of racing about.
      e.fat = 1.3 * (1 - Math.min(1, k * 1.5));
      e.rot = lerp(e.rot, 0, ease(5, dt));
      e.y += dt * 12;
      e.open = 0.4;
    } else {
      const speed = Math.max(w, h) * (1.75 - k * 1.1);
      e.heading += (Math.sin(e.t * 7.3) * 5.2 + Math.sin(e.t * 3.1 + 1) * 4.4) * dt;
      e.x += Math.cos(e.heading) * speed * dt;
      e.y += Math.sin(e.heading) * speed * dt;
      const mx = Math.min(e.size * 0.3, w * 0.34), my = Math.min(e.size * 0.24, h * 0.3);
      let hit = false;
      if (e.x < mx || e.x > w - mx) { e.heading = Math.PI - e.heading; e.x = e.x < mx ? mx : w - mx; hit = true; }
      if (e.y < my || e.y > h - my * 0.6) { e.heading = -e.heading; e.y = e.y < my ? my : h - my * 0.6; hit = true; }
      if (hit) { e.squash = 1.4; sea.shake(7); sea.audio.boing(); sea.fx.stars(e.x, e.y, 5, e.size * 0.3); }
      const away = e.heading - Math.PI, turn = Math.atan2(Math.sin(away - e.rot), Math.cos(away - e.rot));
      e.rot += turn * ease(13, dt);
      e.fat = 1.3 * (1 - k * k);
      e.open = 0.8 + 0.4 * Math.sin(e.t * 50);
      e.trail -= dt;
      if (e.trail < 0) { e.trail = 0.035; sea.fx.bubbles(e.x - Math.cos(e.heading) * e.size * 0.35, e.y - Math.sin(e.heading) * e.size * 0.35, 2, 13); }
    }
    const reach = e.size * 0.34 * (1 + e.fat * 0.5);
    for (const b of [...sea.bubbles]) if (!b.held && Math.hypot(b.x - e.x, b.y - e.y) < reach + b.r * 0.6) sea.whizzPop(b);
    if (k >= 1) { enter('dizzy'); e.fat = 0; e.vx = e.vy = 0; e.face = e.faceTo = Math.cos(e.rot) < 0 ? -e.face : e.face; if (Math.cos(e.rot) < 0) e.rot = Math.PI - e.rot; sea.audio.giggle(); }
  }

  // Stars around its head, then off it goes.
  function dizzy(dt) {
    e.rot = Math.atan2(Math.sin(e.rot), Math.cos(e.rot)) * (1 - ease(5, dt)) + Math.sin(e.t * 13) * 0.02;
    e.open = 0.35;
    e.y = lerp(e.y, Math.min(e.y, sea.floor - e.size * 0.3), ease(4, dt));
    if (e.t > 0.9) { enter('leave'); e.faceTo = e.x < sea.w / 2 ? 1 : -1; e.vx = 0; sea.onGone(e); }
  }

  function leave(dt) {
    e.vx += -e.faceTo * sea.w * 1.7 * dt;
    e.x += e.vx * dt;
    e.y -= dt * 18;
    e.rot = lerp(e.rot, 0, ease(6, dt));
    e.open = 0.5 + 0.4 * Math.sin(e.age * 12);
    if (e.x < -e.size || e.x > sea.w + e.size) e.state = 'gone';
  }

  e.update = dt => {
    e.t += dt;
    e.age += dt;
    e.shut = Math.max(0, e.shut - dt);
    if (e.shut) e.open = 0;
    e.squash = Math.max(0, e.squash - dt * 4.5);
    e.no = Math.max(0, e.no - dt);
    e.roll = Math.max(0, e.roll - dt * 1.7);
    e.swim += dt * (4 + Math.min(16, Math.hypot(e.vx, e.vy) / sea.w * 14) + (e.state === 'whizz' ? 24 : 0));
    ({ hungry, full, whizz, dizzy, leave, parade: () => {}, gone: () => {} })[e.state](dt);
    if (e.state === 'hungry' || e.state === 'full') e.fat = lerp(e.fat, Math.min(1, e.fed / e.need) * (e.state === 'full' ? 1.3 : 1), ease(9, dt));
    e.face = lerp(e.face, e.faceTo, ease(15, dt));
  };

  e.draw = g => {
    g.save();
    g.translate(e.x + Math.sin(e.no * 42) * e.no * e.size * 0.09, e.y);
    g.rotate(e.rot + (e.roll ? TAU * (1 - (1 - e.roll) ** 2) * e.face : 0));
    const s = Math.sin(e.squash * Math.PI) * 0.16;
    const f = Math.abs(e.face) < 0.14 ? 0.14 * Math.sign(e.face || 1) : e.face;
    g.scale(f * (1 + s), 1 - s);
    puppet.draw(g, e.size, { open: e.open, fat: e.fat, swim: e.swim, wag: e.state === 'full' ? 0.4 : 1 });
    g.restore();
    if (e.state === 'dizzy') {
      const m = mouth();
      for (let i = 0; i < 4; i++) {
        const a = e.age * 7 + i * TAU / 4;
        g.save();
        g.translate(m.x - (m.x - e.x) * 0.35 + Math.cos(a) * e.size * 0.2, m.y - e.size * 0.24 + Math.sin(a) * e.size * 0.06);
        g.rotate(a);
        g.fillStyle = '#ffe14d';
        g.strokeStyle = '#6b4a3a';
        g.lineWidth = 2;
        g.beginPath();
        for (let k = 0; k < 10; k++) { const r = e.size * (k % 2 ? 0.02 : 0.045); g.lineTo(Math.cos(k / 10 * TAU) * r, Math.sin(k / 10 * TAU) * r); }
        g.closePath(); g.fill(); g.stroke();
        g.restore();
      }
    }
  };

  e.hit = (x, y, slack = 1) => Math.hypot((x - e.x) / (e.size * 0.42), (y - e.y) / (e.size * 0.25)) < (1 + e.fat * 0.55) * slack;
  e.tickle = () => { if (e.roll < 0.25) e.roll = 1; e.squash = 1; };
  e.letGo = letGo;
  e.mouth = mouth;
  return e;
}
