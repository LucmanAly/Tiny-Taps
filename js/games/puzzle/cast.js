// Who comes along for the ride, the word for each shape, and the animal bus.

import { ANIMALS, animal } from '../../data/animals.js';
import { animalArt } from '../../data/animal-art.js';
import { shuffle } from '../../engine/rand.js';

const LAND = ['dog', 'cat', 'cow', 'sheep', 'pig', 'bunny', 'monkey', 'lion', 'panda', 'fox', 'tiger', 'elephant', 'koala', 'frog', 'hippo', 'rooster', 'duck', 'penguin', 'bear', 'zebra'];
const RIDERS = {
  under: ['octopus', 'turtle', 'penguin', 'frog', 'crocodile', 'baby-shark', 'fish', 'duckling'],
  sea: ['duck', 'frog', 'penguin', 'turtle', 'cat', 'dog', 'hippo', 'crocodile', 'monkey', 'pig'],
  sky: ['owl', 'parrot', 'monkey', 'cat', 'bunny', 'squirrel', 'bee', 'koala', 'pig', 'penguin', 'elephant', 'frog'],
};
// `aboard` are the ids of animals that already sit in the toy.
export const riders = (scene, n, aboard = []) => shuffle((RIDERS[scene] || LAND).filter(id => !aboard.includes(id))).slice(0, n)
  .map(id => ({ id, art: animalArt(id), sound: (animal(id) || {}).sound || null }));

// The recorded word for each shape, and what its clip is called.
export const WORDS = {
  circle: 'circle', square: 'square', triangle: 'triangle', rectangle: 'rectangle', oval: 'oval',
  star: 'star', heart: 'heart', diamond: 'diamond', semicircle: 'half_circle',
};

// Paths about one unit across for blocks, hoops and what lies about to collect.
export const TOKENS = [
  { id: 'circle', color: '#ff5f5f', d: 'M-.86 0A.86 .86 0 1 0 .86 0A.86 .86 0 1 0 -.86 0Z' },
  { id: 'square', color: '#4fa8f5', d: 'M-.74 -.58Q-.74 -.74 -.58 -.74H.58Q.74 -.74 .74 -.58V.58Q.74 .74 .58 .74H-.58Q-.74 .74 -.74 .58Z' },
  { id: 'triangle', color: '#5fd068', d: 'M0 -.86L.92 .72L-.92 .72Z' },
  { id: 'star', color: '#ffd93c', d: 'M0 -1L.29 -.36L.95 -.3L.46 .16L.6 .82L0 .48L-.6 .82L-.46 .16L-.95 -.3L-.29 -.36Z' },
  { id: 'heart', color: '#ff7eb6', d: 'M0 .84C-.66 .34 -.9 .05 -.9 -.32C-.9 -.8 -.28 -.98 0 -.42C.28 -.98 .9 -.8 .9 -.32C.9 .05 .66 .34 0 .84Z' },
  { id: 'diamond', color: '#a875ec', d: 'M0 -1L.76 0L0 1L-.76 0Z' },
];

/* ---------------- the animal bus ---------------- */

const PAINT = [['#f0605a', '#c9413f'], ['#ffc02e', '#d99312'], ['#3f97ea', '#2a74c2'], ['#4cb860', '#2f9246'], ['#a56bea', '#7c47c4']];
const SEATS = { 1: [2, 1], 2: [2, 2], 3: [3, 2] };       // across, decks
const CELL = 116, DECK = 112, LINE = '#3a3357';

// A bus whose windows wait for animals: every window shows the outline of the
// one who sits there. It is a build like the ones in data/builds.js.
export function busBuild(level) {
  const [across, decks] = SEATS[level] || SEATS[1], [paint, dark] = PAINT[Math.floor(Math.random() * PAINT.length)];
  const cab = 88, W = across * CELL + cab + 22, H = decks * DECK + 58, wheel = 36, top = 20, foot = top + H + 26;
  const window = (c, r) => ({ x: 24 + c * CELL + CELL / 2, y: top + 22 + r * DECK + DECK / 2 });
  let panes = '';
  for (let r = 0; r < decks; r++) for (let c = 0; c < across; c++) {
    const { x, y } = window(c, r);
    panes += `<rect x="${x - 53}" y="${y - 51}" width="106" height="102" rx="18" fill="#e2f6ff" stroke="#fff" stroke-width="7"/><rect x="${x - 53}" y="${y - 51}" width="106" height="102" rx="18" fill="none" stroke="${LINE}" stroke-opacity=".55" stroke-width="3"/>`;
  }
  const base = `<rect x="10" y="${top}" width="${W}" height="${H}" rx="34" fill="${paint}" stroke="${LINE}" stroke-opacity=".7" stroke-width="5"/>
    <path d="M13 ${top + H - 32}H${W + 7}" stroke="#fff" stroke-width="10" opacity=".8"/>${decks > 1 ? `<path d="M13 ${top + 22 + DECK}H${W + 7 - cab}" stroke="${dark}" stroke-width="7"/>` : ''}
    <rect x="${W - cab + 6}" y="${top + H - 150}" width="${cab - 8}" height="86" rx="18" fill="#cfeeff" stroke="${LINE}" stroke-opacity=".6" stroke-width="4"/>
    <circle cx="${W - 6}" cy="${top + H - 46}" r="11" fill="#fff3a0" stroke="${LINE}" stroke-opacity=".6" stroke-width="3"/>`;
  const spokes = `<circle r="17" fill="#e3e8f4"/><path d="M0 -16V16M-16 0H16" stroke="#9aa3bf" stroke-width="5" stroke-linecap="round"/><circle r="5" fill="#9aa3bf"/>`;
  const tyre = x => ({ shape: 'circle', fixed: true, spin: true, w: wheel * 2, h: wheel * 2, x, y: foot - wheel, color: LINE, art: spokes, d: `M${-wheel} 0A${wheel} ${wheel} 0 1 0 ${wheel} 0A${wheel} ${wheel} 0 1 0 ${-wheel} 0Z` });
  const crowd = shuffle(ANIMALS.filter(a => a.sound)).slice(0, across * decks);
  return {
    id: 'bus', level, animals: true, scene: 'road', ground: foot,
    go: { kind: 'roll', sound: 'beepBeep' },
    seat: [W * 0.4, top + 4], face: [W - cab / 2 + 2, top + H - 108, 30],
    base: base + panes, extent: [10, top, W + 10, foot],
    parts: [
      ...crowd.map((a, i) => ({ shape: 'animal', animal: a, d: `animal:${a.id}`, w: 98, h: 98, ...window(i % across, Math.floor(i / across)), color: '#ffffff' })),
      tyre(78), tyre(W - 62),
    ],
  };
}
