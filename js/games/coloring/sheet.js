// The page being colored. It is a real SVG on the screen, so a finger always finds
// the part it is on. Paint runs out from the finger until the part is full.

import { reach } from './cutout.js';
import { baseOf, fillOf, isMagic, magicDefs, MAGIC, ownPaints } from './paints.js';
import { forgetSvg, loadExternalSvg } from './pages.js';
import { compact } from './store.js';

const NS = 'http://www.w3.org/2000/svg', SPEED = 0.42;

export function createSheet(host) {
  let svg = null, regions = [], original = new Map(), ops = [], floods = [], box = null, view = '', bare = '', asked = 0, serial = 0;
  const named = name => regions.filter(p => p.getAttribute('data-region') === name);
  const colorOf = name => { for (let i = ops.length - 1; i >= 0; i--) if (ops[i][0] === name) return ops[i][1]; return null; };
  const names = () => [...new Set(regions.map(p => p.getAttribute('data-region')))];
  const settle = part => { const c = colorOf(part.getAttribute('data-region')), was = original.get(part); if (c) part.setAttribute('fill', fillOf(c)); else if (was == null) part.removeAttribute('fill'); else part.setAttribute('fill', was); };
  function finish(f) { f.parts.forEach(settle); f.grads.forEach(q => q.remove()); f.done = true; }

  const self = {
    get ops() { return ops; },
    get svg() { return svg; },
    get box() { return box; },
    names, colorOf,
    blank: () => names().filter(n => !colorOf(n)),
    share: () => { const n = names(); return n.length ? 1 - self.blank().length / n.length : 0; },
    // The colors in the picture, brightest use first, without white.
    colors: () => [...new Set(names().map(colorOf).filter(Boolean).map(baseOf))].filter(c => c.toLowerCase() !== '#ffffff'),

    // Resolves to false if another page was asked for meanwhile, or none came.
    async load(page, saved) {
      const mine = ++asked;
      floods.forEach(finish); floods = [];
      let text = page.svg;
      if (!text) {
        try { text = await loadExternalSvg(page.src); } catch (e) {
          forgetSvg(page.src);
          if (mine === asked) console.error(`Coloring page ${page.src} could not be loaded.`, e);
          return false;
        }
      }
      const seen = page.box || (page.box = await reach(text).catch(() => ({ l: 0, t: 0, r: 1, b: 1 })));
      if (mine !== asked) return false;
      host.innerHTML = text;
      svg = host.querySelector('svg'); box = seen;
      bare = svg.getAttribute('viewBox') || '0 0 200 200';
      const [x, y, w, h] = bare.split(/[\s,]+/).map(Number), edge = Math.max(w * (seen.r - seen.l), h * (seen.b - seen.t)) * 0.02;
      view = [x + w * seen.l - edge, y + h * seen.t - edge, w * (seen.r - seen.l) + edge * 2, h * (seen.b - seen.t) + edge * 2];
      svg.setAttribute('viewBox', view.map(n => n.toFixed(2)).join(' '));
      const defs = document.createElementNS(NS, 'defs');
      defs.setAttribute('data-paints', '');
      defs.innerHTML = magicDefs(Math.max(view[2], view[3]) / 200);
      svg.prepend(defs);
      regions = [...svg.querySelectorAll('[data-region]')];
      original = new Map(regions.map(p => [p, p.getAttribute('fill')]));
      // A redesigned page can have other parts than an older draft.
      const known = names();
      ops = (saved || []).filter(([name]) => known.includes(name));
      regions.forEach(settle);
      return true;
    },
    aspect: () => (view ? view[2] / view[3] : 1),

    // The part under a finger, or the nearest one a little beside it.
    hit(x, y, near = 0) {
      const look = (px, py) => { const el = document.elementFromPoint(px, py), part = el && el.closest && el.closest('[data-region]'); return part && svg && svg.contains(part) ? part.getAttribute('data-region') : null; };
      let found = look(x, y);
      for (const r of near ? [near * 0.5, near] : []) for (let i = 0; i < 8 && !found; i++) found = look(x + Math.cos(i * 0.785) * r, y + Math.sin(i * 0.785) * r);
      return found;
    },
    // Fills a part from the point (x, y) of the screen. False if it already has
    // that color.
    fill(name, color, x, y, quick = false) {
      if (colorOf(name) === color) return false;
      const parts = named(name), before = colorOf(name);
      floods.filter(f => f.name === name).forEach(finish);
      ops = compact([...ops, [name, color]]);
      self.flood(name, parts, before, color, x, y, quick);
      return true;
    },
    // Takes the last color back; the name of its part, or null.
    undo(x, y) {
      if (!ops.length) return null;
      const [name, was] = ops[ops.length - 1];
      floods.filter(f => f.name === name).forEach(finish);
      ops = ops.slice(0, -1);
      self.flood(name, named(name), was, colorOf(name) || '#ffffff', x, y);
      return name;
    },
    flood(name, parts, from, to, x, y, quick = false) {
      if (quick || !parts[0] || !parts[0].getScreenCTM) { parts.forEach(settle); return; }
      const defs = svg.querySelector('[data-paints]'), groups = new Map(), old = from ? baseOf(from) : '#ffffff', wet = baseOf(to);
      for (const part of parts) {
        const m = part.getScreenCTM();
        if (!m) { settle(part); continue; }
        const key = [m.a, m.b, m.c, m.d, m.e, m.f].map(n => n.toFixed(3)).join();
        if (!groups.has(key)) { const p = new DOMPoint(x, y).matrixTransform(m.inverse()); groups.set(key, { p, far: 0, parts: [] }); }
        const q = groups.get(key), b = part.getBBox();
        for (const [cx, cy] of [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]) q.far = Math.max(q.far, Math.hypot(cx - q.p.x, cy - q.p.y));
        q.parts.push(part);
      }
      const f = { name, parts, t: 0, grads: [], stops: [] };
      for (const { p, far, parts: list } of groups.values()) {
        const id = `cz-flood-${++serial}`, grad = document.createElementNS(NS, 'radialGradient');
        for (const [k, v] of Object.entries({ id, gradientUnits: 'userSpaceOnUse', cx: p.x, cy: p.y, r: far * 1.12 })) grad.setAttribute(k, v);
        grad.innerHTML = `<stop offset="0" stop-color="${wet}"/><stop offset="0" stop-color="${wet}"/><stop offset="0" stop-color="#ffffff"/><stop offset="0" stop-color="${old}"/>`;
        defs.append(grad); f.grads.push(grad); f.stops.push([...grad.children]);
        list.forEach(part => part.setAttribute('fill', `url(#${id})`));
      }
      floods.push(f);
    },
    update(dt) {
      for (const f of floods) {
        f.t += dt;
        const k = Math.min(1, f.t / SPEED), e = 1 - (1 - k) ** 2;
        for (const s of f.stops) [0, e - 0.05, e - 0.02, e].forEach((o, i) => s[i].setAttribute('offset', Math.max(0, o)));
        if (k === 1) finish(f);
      }
      if (floods.some(f => f.done)) floods = floods.filter(f => !f.done);
    },
    rush() { floods.forEach(finish); floods = []; },
    want(name) { regions.forEach(p => p.classList.toggle('cz-wanted', p.getAttribute('data-region') === name)); },

    // The picture as it is kept: the whole page, with the magic paints it uses.
    snapshot(tag) {
      self.rush();
      const copy = svg.cloneNode(true), used = [...new Set(ops.map(o => o[1]).filter(isMagic))].map(c => c.slice(6)).filter(id => MAGIC.some(m => m.id === id)), defs = copy.querySelector('[data-paints]');
      copy.setAttribute('viewBox', bare);
      copy.querySelectorAll('.cz-wanted').forEach(p => p.classList.remove('cz-wanted'));
      if (used.length) defs.innerHTML = magicDefs(Math.max(view[2], view[3]) / 200, used); else defs.remove();
      return ownPaints(copy.outerHTML, tag);
    },
    clear() { asked++; floods = []; regions = []; original = new Map(); ops = []; svg = null; host.replaceChildren(); },
  };
  return self;
}
