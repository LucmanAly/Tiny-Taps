// The sheet of stickers along the bottom, with every sticker the child has. A tap
// sticks one on the page, pulling one up takes it into the finger, and swiping
// sideways moves the sheet along.

import { sticker } from '../../engine/stickers.js';

const LIFT = 12;   // px upward (or anywhere, with a sheet that is not wider than the screen)

export function createTray(root, world, cuts, { pick, pull }) {
  const box = document.createElement('div'), row = document.createElement('div'), chips = new Map(); let shut = false, queue = [], busy = false;
  box.className = 'sb-tray'; row.className = 'sb-row'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Your stickers'); box.append(row); root.append(box);
  function paint(c) {
    const { canvas, id } = c, { L, dpr } = world, s = L.tray * 0.9; canvas.width = canvas.height = Math.round(s * dpr);
    const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, s, s); cuts.draw(g, id, s / 2, s / 2, s * 0.92, { lift: 3 * L.u });
  }
  // The pictures come one after the other, so that nothing stutters.
  async function fill() {
    if (busy) return;
    busy = true;
    while (queue.length && !shut) { const c = queue.shift(); await cuts.load(c.id); if (shut) break; if (chips.get(c.id) === c) { paint(c); c.ready = true; } await new Promise(done => setTimeout(done, 16)); }
    busy = false;
  }
  function make(id) {
    const b = document.createElement('button'), canvas = document.createElement('canvas'), c = { id, b, canvas, ready: false }; b.type = 'button'; b.className = 'tray-sticker'; b.dataset.id = id; b.setAttribute('aria-label', sticker(id).name); b.append(canvas);
    let down = null;
    b.addEventListener('pointerdown', ev => { if (down) return; ev.stopPropagation(); down = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }; b.classList.add('held'); world.audio.pluck(); });
    b.addEventListener('pointermove', ev => {
      if (!down || ev.pointerId !== down.id) return;
      const dx = ev.clientX - down.x, dy = ev.clientY - down.y;
      if (-dy > LIFT && -dy > Math.abs(dx) * 0.6) { const me = down; down = null; b.classList.remove('held'); pull(id, ev, me); self.peel(id); }
    });
    b.addEventListener('pointerup', ev => { if (!down || ev.pointerId !== down.id) return; const far = Math.hypot(ev.clientX - down.x, ev.clientY - down.y); down = null; b.classList.remove('held'); if (far < 24) { pick(id, self.where(id)); self.peel(id); } });
    b.addEventListener('pointercancel', () => { down = null; b.classList.remove('held'); });
    b.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(id, self.where(id)); self.peel(id); } });
    chips.set(id, c); return c;
  }
  const again = (b, cls) => { b.classList.remove(cls); void b.offsetWidth; b.classList.add(cls); };
  const self = {
    box,
    get ids() { return [...row.children].map(b => b.dataset.id); },
    // `front` come first, then all the others.
    set(front, all, { hide = [] } = {}) {
      const order = [...front, ...all.filter(id => !front.includes(id))]; for (const [id, c] of chips) if (!order.includes(id)) { c.b.remove(); chips.delete(id); }
      order.forEach(id => { const c = chips.get(id) || make(id); c.b.classList.toggle('due', hide.includes(id)); row.append(c.b); }); box.scrollLeft = 0; queue = order.map(id => chips.get(id)).filter(c => !c.ready); fill();
    },
    // Where a sticker's place is, for one that flies there; it shows up on `arrive`.
    where(id) { const c = chips.get(id), o = root.getBoundingClientRect(), r = c ? c.b.getBoundingClientRect() : { left: o.left + world.w / 2, top: o.top + world.L.floor, width: 0, height: 0 }; return { x: Math.max(0, Math.min(world.w, r.left - o.left + r.width / 2)), y: r.top - o.top + r.height / 2, s: world.L.tray * 0.8, arrive: () => { if (c) { c.b.classList.remove('due'); again(c.b, 'land'); } } }; },
    peel(id) { const c = chips.get(id); if (c) again(c.b, 'peel'); },
    jump(id) { const c = chips.get(id); if (c) again(c.b, 'jump'); },
    // Which of them can be seen without moving the sheet.
    seen() { const o = root.getBoundingClientRect(); return [...chips.values()].filter(c => { const r = c.b.getBoundingClientRect(); return r.left >= o.left - 4 && r.right <= o.right + 4; }).map(c => c.id); },
    away(on) { box.classList.toggle('away', on); box.inert = on; },
    repaint() { for (const c of chips.values()) { c.ready = false; } queue = [...chips.values()]; fill(); },
    close() { shut = true; queue = []; chips.clear(); box.remove(); },
  };
  return self;
}
