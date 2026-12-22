// The crowd along the bottom of the screen, seen against the light of the stage:
// everybody bobs with the beat and waves a glowing stick. Touched, one leaps up
// and calls out.

import { randFloat as rand } from '../../engine/rand.js';
import { INK, RAINBOW } from './instruments.js';

export function createCrowd(world) {
  let row = [], wild = 0;

  // The same animal, darkened, because the lamps are behind it.
  function dark(pic) {
    const c = document.createElement('canvas'), { little } = pic; c.width = little.width; c.height = little.height;
    const g = c.getContext('2d'); g.drawImage(little, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(34, 18, 76, 0.62)'; g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  const self = {
    get row() { return row; },
    seat(people) {
      const { w, u, tall } = world.L, n = tall ? 6 : 11, s = (tall ? 128 : 96) * u;
      row = Array.from({ length: n }, (_, i) => { const { who, pic } = people[i % people.length]; return { who, pic, art: dark(pic), x: w * (i + 0.5) / n + rand(-6, 6) * u, s: s * rand(0.92, 1.08), hop: 0, vhop: 0, beat: rand(-0.08, 0.08) + (i % 2) * 0.5, color: RAINBOW[(i * 3) % 8], flip: i % 2 === 0, turn: 0, gone: 0, up: -1 }; });
    },
    find(x, y) { return row.find(o => Math.abs(x - o.x) < world.w / row.length / 2 && y > world.L.crowd - o.hop - 10 * world.L.u) || null; },
    jump(o, k = 1) { if (o.hop < 4) o.vhop = Math.min(430, 360 * k) * world.L.u; },
    cheer(k = 1) { wild = Math.max(wild, k); row.forEach(o => world.after(rand(0, 160), () => self.jump(o, k * rand(0.5, 1)))); },
    // Blown over by a loudspeaker or a tuba.
    blow(side) { row.forEach(o => { o.turn = side * rand(0.7, 1.3); self.jump(o, rand(0.4, 0.8)); }); },
    update(dt) {
      wild = Math.max(0, wild - dt * 0.5);
      for (const o of row) {
        o.up += (0 - o.up) * (1 - Math.exp(-5 * dt));
        if (o.hop > 0 || o.vhop > 0) { o.vhop -= 1900 * world.L.u * dt; o.hop += o.vhop * dt; if (o.hop <= 0) o.hop = o.vhop = 0; }
        o.turn *= Math.exp(-3 * dt);
      }
    },
    // `low` hides all but the ears, while others stand in front of the stage.
    draw(g, beat, power, low = 0) {
      const { u, crowd } = world.L;
      for (const o of row) {
        const bob = Math.abs(Math.sin(Math.PI * (beat + o.beat))) * (4 + 9 * power + 8 * wild) * u, y = crowd - o.hop - bob - o.up * 90 * u + low * 20 * u, { box } = o.pic, wave = Math.sin(Math.PI * (beat / 2 + o.beat)) * (0.25 + 0.3 * power), s = o.s;
        g.save(); g.translate(o.x, y); g.rotate(o.turn + wave * 0.12);
        // Two paws with a light in them.
        for (const d of [-1, 1]) {
          if (d < 0 && low > 0.5) continue;
          const lift = (0.04 + 0.12 * power + 0.08 * wild) * s, px = d * s * 0.33, py = s * 0.2 - lift;
          g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 13 * u; g.beginPath(); g.moveTo(px * 0.8, s * 0.42); g.lineTo(px, py); g.stroke(); g.strokeStyle = '#4b3a7c'; g.lineWidth = 9 * u; g.stroke();
          if (d > 0) { g.save(); g.translate(px, py); g.rotate(wave + 0.12); g.strokeStyle = o.color; g.lineCap = 'round'; g.globalAlpha = 0.3; g.lineWidth = 13 * u; g.beginPath(); g.moveTo(0, -6 * u); g.lineTo(0, -34 * u); g.stroke(); g.globalAlpha = 1; g.lineWidth = 6 * u; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2 * u; g.stroke(); g.restore(); }
          g.fillStyle = '#4b3a7c'; g.strokeStyle = INK; g.lineWidth = 2 * u; g.beginPath(); g.ellipse(px, py, 8.5 * u, 10 * u, d * 0.2, 0, 7); g.fill(); g.stroke();
        }
        g.scale(o.flip ? -1 : 1, 1);
        g.drawImage(o.art, -(box.l + box.r) / 2 * s, -box.t * s, s, s);
        g.restore();
      }
    },
  };
  return self;
}
