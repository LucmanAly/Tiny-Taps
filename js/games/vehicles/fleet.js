// The vehicles of Things That Go: painted bodies, wheels that turn, faces that
// look around, and the parts that move (ladder, digger arm, crane, lid, rotor).
//
// A vehicle is drawn in its own units: it faces right, stands on y = 0 and is
// about 250 long. createRig() makes one that can drive, hop, squash and carry
// friends on its roof.

import { put } from '../../engine/cutouts.js';
import { drawFace } from '../../engine/face.js';
import { ink, painted, rasterize } from '../../engine/storybook.js';

const GLASS = '#e4f5ff', TYRE = '#4d4560';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const glass = (d, w = 3) => `<path d="${d}" fill="${GLASS}" ${ink(w)}/>`;
const lamp = (x, y, r = 8, c = '#fff3a0') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${ink(2.5)}/>`;
const shine = d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>`;
const arch = (x, r) => `<path d="M${x - r},-14 A${r},${r} 0 0 1 ${x + r},-14 Z" fill="#3f3850"/>`;

function wheelArt(r, hub) {
  let spokes = '';
  for (let i = 0; i < 5; i++) spokes += `<path d="M0,0 L${Math.cos(i * 1.2566) * r * 0.5},${Math.sin(i * 1.2566) * r * 0.5}" stroke="${TYRE}" stroke-width="${r * 0.13}" stroke-linecap="round"/>`;
  let treads = '';
  for (let i = 0; i < 12; i++) treads += `<path d="M${Math.cos(i * 0.5236) * r * 0.82},${Math.sin(i * 0.5236) * r * 0.82} L${Math.cos(i * 0.5236) * r * 0.97},${Math.sin(i * 0.5236) * r * 0.97}" stroke="#2f2940" stroke-width="${r * 0.1}"/>`;
  return { vb: [-r - 3, -r - 3, r * 2 + 6, r * 2 + 6], body: `<circle r="${r}" fill="${TYRE}" ${ink(3)}/>${treads}<circle r="${r * 0.6}" fill="${hub}" ${ink(2.5)}/>${spokes}<circle r="${r * 0.18}" fill="#fff"/>` };
}
const thinWheel = r => ({ vb: [-r - 4, -r - 4, r * 2 + 8, r * 2 + 8], body: `${[0, 1, 2, 3].map(i => `<path d="M${Math.cos(i * 0.785) * r},${Math.sin(i * 0.785) * r} L${-Math.cos(i * 0.785) * r},${-Math.sin(i * 0.785) * r}" stroke="#c9c3dc" stroke-width="3"/>`).join('')}<circle r="${r}" fill="none" stroke="${TYRE}" stroke-width="8"/><circle r="6" fill="#ffd45e" ${ink(2)}/>` });

// sound: how it calls. go: rolls on the road, flies, or floats. face: middle
// and reach. seat: where friends pile up. Everything else is a moving part.
export const FLEET = {
  firetruck: {
    name: 'fire truck', sound: 'siren', go: 'drive', face: [82, -76, 37], seat: [-34, -96], wheels: [[-78, 25, '#ffd45e'], [70, 25, '#ffd45e']], beacon: [82, -136, ['#5ab8ff', '#ff5f6d']],
    body: `<path d="M-126,-26 V-92 Q-126,-100 -118,-100 H28 V-26 Z" fill="#e9453c" ${ink(3.5)}/><path d="M28,-26 V-122 Q28,-132 40,-132 H92 C112,-132 120,-112 124,-78 L126,-40 Q126,-26 114,-26 Z" fill="#f2564a" ${ink(3.5)}/>
      ${glass('M40,-118 H88 C102,-118 108,-104 112,-78 L112,-72 H40 Z')}<rect x="-114" y="-88" width="62" height="42" rx="5" fill="#fff6e8" ${ink(3)}/><path d="M-108,-78 H-58 M-108,-68 H-58 M-108,-58 H-58" stroke="#c8bfd8" stroke-width="4"/>
      <circle cx="-14" cy="-66" r="21" fill="#fff6e8" ${ink(3)}/><circle cx="-14" cy="-66" r="13" fill="none" stroke="#ffb83d" stroke-width="7"/><circle cx="-14" cy="-66" r="4" fill="${TYRE}"/>
      <path d="M-126,-38 H126" stroke="#fff6e8" stroke-width="8"/><rect x="70" y="-142" width="26" height="11" rx="4" fill="#8f87a8" ${ink(2.5)}/>${lamp(120, -46)}${arch(-78, 32)}${arch(70, 32)}<rect x="-132" y="-28" width="264" height="11" rx="5" fill="#8f87a8" ${ink(3)}/>`,
  },
  digger: {
    name: 'digger', sound: 'digger', go: 'drive', face: [2, -92, 36], seat: [-22, -142], treads: [-92, 92], shoulder: [52, -74],
    body: `<path d="M-112,-50 V-92 Q-112,-104 -98,-104 H-44 V-50 Z" fill="#ff9f2e" ${ink(3.5)}/><path d="M-100,-90 H-62 M-100,-78 H-62 M-100,-66 H-62" stroke="#c96f12" stroke-width="5" stroke-linecap="round"/><rect x="-92" y="-122" width="11" height="20" fill="${TYRE}"/>
      <path d="M-48,-50 V-134 Q-48,-146 -34,-146 H22 Q34,-146 38,-134 L56,-78 V-50 Z" fill="#ffc53d" ${ink(3.5)}/>${glass('M-36,-132 H20 L38,-80 H-36 Z')}<path d="M-54,-146 H36" stroke="#ff9f2e" stroke-width="10" stroke-linecap="round"/>
      <rect x="-116" y="-56" width="196" height="14" rx="6" fill="#d9801c" ${ink(3)}/>`,
  },
  helicopter: {
    name: 'helicopter', sound: 'chopChop', go: 'fly', face: [58, -66, 40], seat: [-6, -112], wheels: [], rotor: [16, -132, 122], tailRotor: [-124, -86, 20], belly: [10, -14],
    body: `<path d="M-30,-92 L-122,-98 Q-132,-96 -130,-86 L-34,-56 Z" fill="#ff9f3d" ${ink(3.5)}/><path d="M-130,-86 L-140,-124 H-118 L-106,-92 Z" fill="#e9453c" ${ink(3)}/><rect x="10" y="-134" width="12" height="22" fill="${TYRE}"/>
      <path d="M-52,-64 C-54,-108 -16,-120 28,-118 C86,-116 118,-86 116,-54 C114,-28 80,-20 28,-20 C-20,-20 -50,-28 -52,-64 Z" fill="#ffb83d" ${ink(3.5)}/>${glass('M28,-106 C78,-106 104,-84 106,-60 H28 Z')}
      <path d="M-46,-50 H112" stroke="#e9453c" stroke-width="9"/><rect x="-30" y="-96" width="38" height="30" rx="8" fill="${GLASS}" ${ink(3)}/><path d="M-46,-2 H92 M-14,-20 L-20,-2 M58,-22 L64,-2" fill="none" stroke="${TYRE}" stroke-width="7" stroke-linecap="round"/>`,
  },
  tractor: {
    name: 'tractor', sound: 'puttPutt', go: 'drive', face: [70, -66, 30], seat: [-42, -156], wheels: [[-52, 47, '#ffd45e'], [80, 25, '#ffd45e']], chimney: [48, -128], hitch: [-108, -40],
    body: `<path d="M-6,-34 V-88 Q-6,-98 6,-98 H86 C108,-98 114,-84 114,-60 V-34 Z" fill="#55b85a" ${ink(3.5)}/><path d="M-84,-60 L-74,-154 H8 L12,-60 Z" fill="${GLASS}" ${ink(3.5)}/><path d="M-90,-156 H20" stroke="#3f9a4a" stroke-width="13" stroke-linecap="round"/>
      <path d="M-100,-54 Q-96,-104 -48,-104 Q-4,-104 2,-54 Z" fill="#3f9a4a" ${ink(3.5)}/><path d="M42,-98 V-126" stroke="${TYRE}" stroke-width="10" stroke-linecap="round"/><path d="M96,-90 V-44 M106,-88 V-46" stroke="#3f9a4a" stroke-width="4"/>
      <path d="M-112,-40 H112" stroke="#3f9a4a" stroke-width="12" stroke-linecap="round"/>${lamp(112, -72, 7)}`,
  },
  train: {
    name: 'train', sound: 'toot', go: 'drive', face: [58, -76, 34], seat: [-66, -140], wheels: [[-78, 23, '#ffd45e'], [-10, 23, '#ffd45e'], [54, 23, '#ffd45e']], chimney: [78, -152], rod: true,
    body: `<path d="M-30,-34 V-104 H84 Q112,-104 112,-70 Q112,-34 84,-34 Z" fill="#4b8ff0" ${ink(3.5)}/><path d="M-10,-104 V-34 M24,-104 V-34" stroke="#ffd45e" stroke-width="7"/><path d="M62,-104 L66,-134 H92 L96,-104 Z" fill="${TYRE}" ${ink(3)}/><rect x="58" y="-146" width="42" height="13" rx="5" fill="#ffd45e" ${ink(3)}/>
      <path d="M8,-104 Q10,-124 26,-124 Q42,-124 44,-104 Z" fill="#ffd45e" ${ink(3)}/><path d="M-118,-34 V-128 H-28 V-34 Z" fill="#e9453c" ${ink(3.5)}/><path d="M-130,-130 Q-74,-154 -18,-130" fill="none" stroke="#b9342f" stroke-width="13" stroke-linecap="round"/>${glass('M-104,-114 H-44 V-78 H-104 Z')}
      <rect x="-124" y="-40" width="240" height="13" rx="6" fill="#3f3850" ${ink(3)}/><path d="M104,-40 L136,-4 H92 Z" fill="#ffd45e" ${ink(3)}/>`,
  },
  garbage: {
    name: 'garbage truck', sound: 'grinder', go: 'drive', face: [88, -74, 33], seat: [88, -128], wheels: [[-76, 25, '#d9f2b0'], [74, 25, '#d9f2b0']], jaw: [-118, -92],
    body: `<path d="M-122,-26 V-92 H40 V-26 Z" fill="#5fbf6a" ${ink(3.5)}/><path d="M44,-26 V-116 Q44,-126 54,-126 H94 C114,-126 122,-104 124,-76 V-40 Q124,-26 112,-26 Z" fill="#7fd47e" ${ink(3.5)}/>${glass('M54,-112 H92 C104,-112 110,-98 112,-74 V-70 H54 Z')}
      <path d="M-70,-44 L-54,-70 L-38,-44 M-78,-50 H-30" fill="none" stroke="#fff6e8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>${lamp(120, -46)}${arch(-76, 32)}${arch(74, 32)}<rect x="-128" y="-28" width="258" height="11" rx="5" fill="#8f87a8" ${ink(3)}/>`,
  },
  crane: {
    name: 'crane', sound: 'crane', go: 'drive', face: [86, -70, 33], seat: [-90, -92], wheels: [[-86, 24, '#ffd45e'], [-26, 24, '#ffd45e'], [80, 24, '#ffd45e']], boom: [-22, -100],
    body: `<path d="M-124,-26 V-58 H46 V-26 Z" fill="#3f8fd9" ${ink(3.5)}/><path d="M46,-26 V-108 Q46,-118 56,-118 H94 C112,-118 120,-98 122,-72 V-40 Q122,-26 110,-26 Z" fill="#4fa5ee" ${ink(3.5)}/>${glass('M56,-104 H92 C104,-104 108,-92 110,-68 V-66 H56 Z')}
      <path d="M-62,-58 L-50,-104 H2 L16,-58 Z" fill="#ffc53d" ${ink(3.5)}/><path d="M-124,-44 H46" stroke="#ffd45e" stroke-width="7" stroke-dasharray="14 10"/>${lamp(118, -42)}${arch(80, 30)}<rect x="-130" y="-30" width="258" height="11" rx="5" fill="#8f87a8" ${ink(3)}/>`,
  },
  boat: {
    name: 'boat', sound: 'foghorn', go: 'sail', face: [38, -86, 35], seat: [-62, -70], wheels: [], chimney: [-18, -150],
    body: `<path d="M-34,-108 L-30,-146 H-6 L-2,-108 Z" fill="#ffd45e" ${ink(3)}/><path d="M-32,-134 H-4" stroke="${TYRE}" stroke-width="9"/><path d="M-34,-56 V-112 Q-34,-124 -22,-124 H66 Q78,-124 82,-112 L92,-56 Z" fill="#fff6e8" ${ink(3.5)}/>${glass('M-18,-110 H64 L74,-80 H-18 Z')}
      <path d="M-128,-66 L130,-74 C122,-30 104,-2 80,0 H-86 C-108,-4 -124,-32 -128,-66 Z" fill="#e9453c" ${ink(3.5)}/><path d="M-122,-46 L122,-52" stroke="#fff6e8" stroke-width="10"/><circle cx="-76" cy="-26" r="16" fill="none" stroke="#fff6e8" stroke-width="10"/><circle cx="-76" cy="-26" r="16" fill="none" stroke="#ff8f6d" stroke-width="10" stroke-dasharray="12.5 12.5"/>`,
  },
  plane: {
    name: 'plane', sound: 'jet', go: 'fly', face: [66, -64, 37], seat: [-30, -100], wheels: [[30, 14, '#ffd45e'], [-20, 14, '#ffd45e']], propeller: [128, -58, 40], tail: [-126, -62],
    body: `<path d="M-120,-70 L-140,-128 H-112 L-78,-84 Z" fill="#4fa5ee" ${ink(3.5)}/><path d="M-136,-64 C-96,-104 -10,-112 58,-108 C104,-104 124,-84 124,-60 C124,-34 92,-24 40,-24 C-30,-22 -112,-34 -136,-64 Z" fill="#ffd45e" ${ink(3.5)}/>${glass('M28,-104 C76,-106 106,-94 112,-62 H28 Z')}
      <path d="M-118,-56 C-60,-40 60,-38 122,-52" fill="none" stroke="#e9453c" stroke-width="10"/><path d="M12,-54 C-8,-38 -54,-14 -86,-10 C-92,-24 -80,-34 -62,-42 L-34,-58 Z" fill="#4fa5ee" ${ink(3.5)}/><circle cx="-22" cy="-78" r="9" fill="${GLASS}" ${ink(2.5)}/><circle cx="-52" cy="-72" r="8" fill="${GLASS}" ${ink(2.5)}/><path d="M30,-26 V-12 M-20,-24 V-12" stroke="${TYRE}" stroke-width="7"/>`,
  },
  car: {
    name: 'car', sound: 'honk', go: 'drive', face: [36, -72, 37], seat: [-14, -118], wheels: [[-68, 25, '#fff6e8'], [68, 25, '#fff6e8']],
    body: `<path d="M-120,-34 C-122,-66 -100,-72 -74,-76 C-58,-112 -28,-126 12,-124 C54,-122 72,-100 86,-74 C112,-72 124,-58 122,-34 Q122,-22 110,-22 H-108 Q-120,-22 -120,-34 Z" fill="#ff6b8a" ${ink(3.5)}/>${glass('M-2,-112 C40,-114 58,-94 70,-70 H-2 Z')}${glass('M-14,-112 C-40,-108 -54,-92 -62,-70 H-14 Z')}
      <path d="M-8,-68 V-26" ${ink(3, 0.5)}/>${lamp(116, -50)}${shine('M-98,-58 Q-88,-64 -76,-66')}${arch(-68, 32)}${arch(68, 32)}<rect x="-128" y="-28" width="256" height="11" rx="5" fill="#8f87a8" ${ink(3)}/>`,
  },
  bus: {
    name: 'bus', sound: 'beepBeep', go: 'drive', face: [84, -80, 35], seat: [-30, -136], wheels: [[-74, 25, '#fff6e8'], [66, 25, '#fff6e8']],
    body: `<path d="M-128,-26 V-124 Q-128,-142 -110,-142 H94 C116,-142 124,-126 126,-96 V-40 Q126,-26 112,-26 Z" fill="#ffcf3d" ${ink(3.5)}/>${[-112, -66, -20].map(x => `<rect x="${x}" y="-124" width="38" height="40" rx="8" fill="${GLASS}" ${ink(3)}/>`).join('')}${glass('M36,-124 H92 C106,-124 112,-110 114,-88 V-74 H36 Z')}
      <path d="M-128,-60 H126" stroke="#ff9f2e" stroke-width="9"/>${lamp(120, -44)}${arch(-74, 32)}${arch(66, 32)}<rect x="-134" y="-28" width="266" height="11" rx="5" fill="#8f87a8" ${ink(3)}/>`,
  },
  icecream: {
    name: 'ice cream van', sound: 'jingle', go: 'drive', face: [84, -72, 35], seat: [-96, -116], wheels: [[-72, 25, '#ffd45e'], [66, 25, '#ffd45e']],
    body: `<path d="M-46,-118 L-24,-186 M-2,-118 L-24,-186" stroke="none"/><path d="M-46,-154 L-24,-112 L-2,-154 Z" fill="#e8b06a" ${ink(3)}/><circle cx="-24" cy="-164" r="25" fill="#ffb3d1" ${ink(3)}/><circle cx="-24" cy="-190" r="16" fill="#fff6e8" ${ink(3)}/><circle cx="-24" cy="-208" r="7" fill="#e9453c" ${ink(2)}/>
      <path d="M-126,-26 V-108 Q-126,-120 -112,-120 H88 C110,-120 120,-104 124,-72 V-40 Q124,-26 110,-26 Z" fill="#ffd9e6" ${ink(3.5)}/>${glass('M42,-108 H88 C102,-108 108,-94 110,-70 V-68 H42 Z')}<rect x="-104" y="-96" width="104" height="40" rx="5" fill="#8a5cd0" ${ink(3)}/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${-112 + i * 20},-104 h20 v14 q-10,12 -20,0 Z" fill="${i % 2 ? '#fff' : '#ff86bd'}" ${ink(2, 0.5)}/>`).join('')}<path d="M-126,-42 H124" stroke="#ff86bd" stroke-width="9"/>${lamp(118, -52)}${arch(-72, 32)}${arch(66, 32)}<rect x="-132" y="-28" width="262" height="11" rx="5" fill="#8f87a8" ${ink(3)}/>`,
  },
  bike: {
    name: 'bike', sound: 'ringRing', go: 'drive', face: [98, -118, 31], seat: [-38, -112], wheels: [[-72, 42, 'thin'], [76, 42, 'thin']],
    body: `<path d="M-72,-42 L-4,-44 L50,-104 L-24,-104 Z M50,-104 L76,-42 M-4,-44 L-32,-120" fill="none" stroke="#6b4a3a" stroke-width="16" stroke-linejoin="round" stroke-linecap="round" opacity=".75"/><path d="M-72,-42 L-4,-44 L50,-104 L-24,-104 Z M50,-104 L76,-42 M-4,-44 L-32,-120" fill="none" stroke="#a673ec" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M-58,-124 Q-32,-136 -6,-122" stroke="${TYRE}" stroke-width="15" stroke-linecap="round" fill="none"/><path d="M50,-104 L40,-146 Q38,-156 22,-154" fill="none" stroke="${TYRE}" stroke-width="9" stroke-linecap="round"/><circle cx="-4" cy="-44" r="13" fill="#ffd45e" ${ink(3)}/>
      <path d="M46,-118 H70 M56,-92 L78,-92" stroke="${TYRE}" stroke-width="8" stroke-linecap="round"/><path d="M58,-148 H138 L127,-86 H70 Z" fill="#ffd9a0" ${ink(3.5)}/><path d="M60,-138 H136" stroke="#e0a860" stroke-width="7" stroke-linecap="round"/>`,
  },
};
// `top` is how high the roof is, for when they are piled on one another.
const TOPS = { firetruck: 122, digger: 142, helicopter: 128, tractor: 154, train: 140, garbage: 136, crane: 112, boat: 128, plane: 106 };
for (const [id, v] of Object.entries(FLEET)) { v.id = id; v.top = TOPS[id] || 130; }

// The parts that are not part of the body.
const PARTS = {
  ladder: { vb: [-8, -26, 176, 34], body: painted(`<path d="M0,-16 H160 M0,0 H160" stroke="#8f87a8" stroke-width="8" stroke-linecap="round"/><path d="M14,-16 V0 M38,-16 V0 M62,-16 V0 M86,-16 V0 M110,-16 V0 M134,-16 V0" stroke="#8f87a8" stroke-width="6"/><path d="M0,-17 H160" stroke="#fff" stroke-width="3" opacity=".6"/>`) },
  lid: { vb: [-10, -58, 180, 76], body: painted(`<path d="M0,0 C-2,-34 14,-52 40,-52 H132 C154,-52 162,-34 160,0 Z" fill="#6fcf78" ${ink(3.5)}/><path d="M30,-40 H112" stroke="#a9ec9f" stroke-width="7" stroke-linecap="round"/><path d="M10,0 l9,13 9,-13 M42,0 l9,13 9,-13 M74,0 l9,13 9,-13 M106,0 l9,13 9,-13 M136,0 l8,12 8,-12" fill="#fff" ${ink(2.2, 0.5)}/>`) },
  bucket: { vb: [-44, -14, 88, 74], body: painted(`<path d="M-30,-6 H26 L36,34 C20,52 -14,54 -36,32 Z" fill="#e58a1e" ${ink(3.5)}/><path d="M-24,2 H20" stroke="#ffc53d" stroke-width="7" stroke-linecap="round"/><path d="M-34,34 l-3,16 13,-8 z M-16,44 l1,14 11,-12 z M6,45 l7,12 7,-15 z M24,38 l12,9 1,-17 z" fill="#fff6e8" ${ink(2.5)}/>`) },
  ball: { vb: [-46, -46, 92, 92], body: painted(`<circle r="42" fill="#5d5674" ${ink(3.5)}/><circle cx="-14" cy="-15" r="10" fill="#a9a2c4" opacity=".8"/>`) },
  tread: { vb: [-108, -46, 216, 50], body: painted(`<rect x="-102" y="-42" width="204" height="42" rx="21" fill="${TYRE}" ${ink(3.5)}/><rect x="-92" y="-33" width="184" height="24" rx="12" fill="#6d6488"/>`) },
};

// Paints the vehicles that are needed, sharp at `k` screen pixels to a unit.
export function createGarage(world) {
  const kept = new Map();
  let parts = null;
  const at = () => Math.min(3.2, world.L.big * world.dpr);
  return {
    async get(id) {
      if (!kept.has(id)) {
        const v = FLEET[id], tall = id === 'icecream' ? 222 : 164;
        kept.set(id, Promise.all([
          rasterize({ vb: [-150, -tall, 300, tall + 10], body: painted(v.body) }, at()),
          Promise.all((v.wheels || []).map(([, r, hub]) => rasterize(hub === 'thin' ? thinWheel(r) : wheelArt(r, hub), at()))),
        ]).then(([body, wheels]) => ({ v, body, wheels })));
      }
      parts = parts || Promise.all(Object.entries(PARTS).map(async ([key, def]) => [key, await rasterize(def, at())])).then(Object.fromEntries);
      return { ...await kept.get(id), parts: await parts };
    },
    clear() { kept.clear(); parts = null; },
  };
}

const stamp = (g, s, x = 0, y = 0, rot = 0, k = 1) => { if (!s) return; g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (k !== 1) g.scale(k, k); g.drawImage(s.canvas, ...s.vb); g.restore(); };
// A limb with a dark edge, for arms, booms and ropes.
export function limb(g, x0, y0, x1, y1, wide, color, edge = '#6b4a3a') {
  g.lineCap = 'round';
  for (const [c, w] of [[edge, wide + 5], [color, wide]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
}

export function createRig(world, sprites) {
  const { v } = sprites, middle = 62;
  let sq = 0, vsq = 0, blinkIn = 2 + Math.random() * 3, moodFor = 0, turn = 0, spun = 0;
  const rig = {
    v, id: v.id, x: 0, y: 0, k: 1, rot: 0, flip: 1, up: 0, vup: 0, speed: 0, mood: 'smile', look: [0.5, 0], riders: [], alpha: 1, hidden: false,
    // Where the moving parts are. null: folded away.
    ladder: 0, lid: 0, arm: null, boom: null, folded: true, flash: 0, wild: 0,
    feel(mood, time = 1) { rig.mood = mood; moodFor = time; },
    squash(p = 1) { vsq -= 7 * p; },
    jump(p = 1) { if (rig.up < 6) rig.vup = 620 * p * rig.k; rig.squash(0.5); },
    call() { if (typeof world.audio[v.sound] === 'function') world.audio[v.sound](); rig.flash = 1.4; rig.feel('laugh', 0.9); },
    // One somersault.
    flipOver(p = 1) { spun = p * Math.PI * 2; },
    // From the vehicle's own units to the screen.
    at(ux, uy) {
      const a = rig.rot + turn, c = Math.cos(a), s = Math.sin(a), px = ux * rig.k * rig.flip * (1 - sq * 0.5), py = (uy + middle) * rig.k * (1 + sq);
      return [rig.x + px * c - py * s, rig.y - rig.up - middle * rig.k + px * s + py * c];
    },
    // The digger's bucket, wherever the arm holds it.
    bucket(g, x, y, rot, k, side = 1) { g.save(); g.translate(x, y); g.scale(side, 1); stamp(g, sprites.parts.bucket, 0, 0, rot, k); g.restore(); },
    ball(g, x, y, k) { stamp(g, sprites.parts.ball, x, y, 0, k); },
    covers(x, y, more = 0) { return Math.abs(x - rig.x) < 128 * rig.k + more && y < rig.y - rig.up + 14 * rig.k + more && y > rig.y - rig.up - 160 * rig.k - more; },
    // Somebody leaps from (x, y) onto the roof.
    take(pic, x, y, s = 80 * rig.k, size = 1) { rig.riders.push({ pic, from: [x, y, s], t: 0, sway: Math.random() * 6, size }); },
    update(dt) {
      vsq += (-sq * 260 - vsq * 13) * dt; sq = clamp(sq + vsq * dt, -0.4, 0.4);
      if (rig.up > 0 || rig.vup > 0) {
        rig.vup -= 1900 * rig.k * dt; rig.up += rig.vup * dt;
        if (rig.up <= 0) { rig.up = 0; if (rig.vup < -250 * rig.k) { rig.squash(1.1); world.audio.thud(); if (v.go === 'drive') world.sparks.smoke(rig.x, rig.y, 5, { spread: 0.35, size: 26 * rig.k, tint: 'dust', ttl: 0.7 }); } rig.vup = 0; }
      }
      if (spun) { const step = Math.sign(spun) * Math.min(Math.abs(spun), dt * 9); turn += step; spun -= step; if (!spun) turn = 0; }
      rig.roll = (rig.roll || 0) + rig.speed * dt;
      rig.flash = Math.max(0, rig.flash - dt);
      if (moodFor > 0 && (moodFor -= dt) <= 0) rig.mood = 'smile';
      if ((blinkIn -= dt) < -0.13) blinkIn = 1.6 + Math.random() * 3;
      for (const r of rig.riders) if (r.t < 1) { r.t = Math.min(1, r.t + dt / 0.6); if (r.t === 1) { rig.squash(0.7); world.audio.boing(); } }
    },
    seatOf(i) { const row = i < 3 ? 0 : i < 5 ? 1 : 2, n = [3, 2, 9][row], col = i - [0, 3, 5][row], many = Math.min(n, rig.riders.length - [0, 3, 5][row]); return [v.seat[0] + (col - (Math.min(many, 3) - 1) / 2) * 50, v.seat[1] + 12 - row * 48]; },
    draw(g) {
      if (rig.hidden) return;
      const { parts } = sprites, shake = rig.wild ? Math.sin(world.time * 70) * rig.wild : 0;
      // Friends on the way to the roof fly in screen space, in front of everything.
      const landed = rig.riders.map((r, i) => [r, i]).filter(([r]) => r.t >= 1);
      g.save();
      g.globalAlpha *= rig.alpha;
      g.translate(rig.x + shake, rig.y - rig.up - middle * rig.k); g.rotate(rig.rot + turn);
      g.scale(rig.k * rig.flip * (1 - sq * 0.5), rig.k * (1 + sq)); g.translate(0, middle);
      for (const [r, i] of landed) { const [sx, sy] = rig.seatOf(i); put(g, r.size > 1 ? r.pic.big : r.pic.little, r.pic.box, sx, sy - Math.abs(Math.sin(world.time * 5 + r.sway)) * 6, 82 * (r.size || 1), { foot: true, rot: Math.sin(world.time * 3 + r.sway) * 0.08, flip: true }); }
      if (v.treads) stamp(g, parts.tread, -12, 0);
      if (v.jaw) drawMouth(g, parts);
      stamp(g, sprites.body);
      if (v.treads) { g.fillStyle = '#c3bbd8'; for (let i = 0; i < 5; i++) { const a = rig.roll * 0.05 + i; g.beginPath(); g.arc(-88 + i * 38, -21, 8, 0, 7); g.fill(); g.strokeStyle = TYRE; g.lineWidth = 3; g.beginPath(); g.moveTo(-88 + i * 38, -21); g.lineTo(-88 + i * 38 + Math.cos(a) * 7, -21 + Math.sin(a) * 7); g.stroke(); } }
      (v.wheels || []).forEach(([wx, r], i) => stamp(g, sprites.wheels[i], wx, -r, rig.roll / r));
      if (v.rod) { const a = rig.roll / 23, ry = -23 + Math.sin(a) * 9, rx = Math.cos(a) * 9; limb(g, -78 + rx, ry, 54 + rx, ry, 6, '#c3bbd8'); }
      drawFace(g, ...v.face, { mood: rig.mood, look: rig.look, blink: blinkIn < 0 });
      drawParts(g, parts);
      g.restore();
      for (const r of rig.riders) if (r.t < 1) {
        const i = rig.riders.indexOf(r), [tx, ty] = rig.at(...rig.seatOf(i)), [fx, fy, s] = r.from, k = r.t;
        put(g, r.size > 1 ? r.pic.big : r.pic.little, r.pic.box, mix(fx, tx, k), mix(fy, ty - 34 * rig.k, k) - Math.sin(k * Math.PI) * world.h * 0.16, mix(s, 82 * rig.k * (r.size || 1), k) * (1 + Math.sin(k * Math.PI) * 0.5), { rot: k * Math.PI * 2 });
      }
    },
  };

  // The garbage truck's back is one big mouth.
  function drawMouth(g, parts) {
    const [jx, jy] = v.jaw, open = rig.lid;
    if (open > 0.02) { g.fillStyle = '#8c3047'; g.beginPath(); g.moveTo(jx, jy + 6); g.lineTo(jx + 156, jy + 6); g.lineTo(jx + 156 * Math.cos(open), jy - 156 * Math.sin(open)); g.closePath(); g.fill(); g.fillStyle = '#ff8f9c'; g.beginPath(); g.ellipse(jx + 84, jy + 4, 54, 16 * Math.min(1, open * 2), 0, 0, 7); g.fill(); }
    stamp(g, parts.lid, jx - 2, jy + 2, -open);
  }
  function drawParts(g, parts) {
    if (v.beacon) {
      const [bx, by, colors] = v.beacon, on = rig.flash > 0 || rig.siren, side = Math.floor(world.time * 7) % 2;
      g.fillStyle = on ? colors[side] : colors[0]; g.beginPath(); g.arc(bx, by - 10, 10, Math.PI, 0); g.fill();
      if (on) { g.globalAlpha *= 0.4; g.beginPath(); g.arc(bx, by - 10, 28 + Math.sin(world.time * 30) * 4, 0, 7); g.fill(); g.globalAlpha /= 0.4; }
      stamp(g, parts.ladder, -122, -104, -rig.ladder);
    }
    if (v.rotor) {
      const [rx, ry, r] = v.rotor, a = world.time * 34, wide = Math.abs(Math.cos(a)) * r;
      g.globalAlpha *= 0.28; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(rx, ry, r, 10, 0, 0, 7); g.fill(); g.globalAlpha /= 0.28;
      limb(g, rx - wide, ry, rx + wide, ry, 7, '#e9453c');
      const [tx, ty, tr] = v.tailRotor; g.save(); g.translate(tx, ty); g.rotate(a * 0.7); limb(g, -tr, 0, tr, 0, 6, '#ffd45e'); g.restore();
    }
    if (v.propeller) {
      const [px, py, r] = v.propeller, tall = Math.abs(Math.cos(world.time * 38)) * r;
      g.globalAlpha *= 0.3; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(px, py, 8, r, 0, 0, 7); g.fill(); g.globalAlpha /= 0.3;
      limb(g, px, py - tall, px, py + tall, 8, '#e9453c'); g.fillStyle = '#ffd45e'; g.beginPath(); g.arc(px, py, 9, 0, 7); g.fill();
    }
    if (v.shoulder && rig.folded) { const [sx, sy] = v.shoulder; limb(g, sx, sy, sx + 34, sy - 62, 17, '#ffc53d'); limb(g, sx + 34, sy - 62, sx + 74, sy - 6, 14, '#ff9f2e'); stamp(g, parts.bucket, sx + 74, sy, 0.3, 0.72); }
    if (v.boom && rig.folded) { const [bx, by] = v.boom, sway = Math.sin(world.time * 2.4) * 5; limb(g, bx - 60, by + 10, bx + 172, by - 56, 14, '#ffc53d'); limb(g, bx + 172, by - 56, bx + 172 + sway, by - 14, 3, '#5d5674'); stamp(g, parts.ball, bx + 172 + sway, by + 10, 0, 0.55); }
  }
  return rig;
}
