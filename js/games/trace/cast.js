// Who rides the slides, what floats along the way, and the four water parks.

import { ANIMALS } from '../../data/animals.js';
import { animalArt } from '../../data/animal-art.js';
import { cycler, shuffle } from '../../engine/rand.js';

const sounds = new Map(ANIMALS.map(a => [a.id, a.sound]));
const guest = id => ({ id, art: animalArt(id), sound: sounds.get(id) || null, voiceKey: `animal:${id}` });

export const RIDERS = ['dog', 'cat', 'duck', 'sheep', 'pig', 'frog', 'bear', 'bunny', 'monkey', 'penguin', 'panda', 'koala', 'lion', 'fox', 'owl', 'tiger', 'zebra', 'cow', 'turtle', 'crocodile'].map(guest);
// Too big for any slide.
export const HEAVY = ['elephant', 'hippo', 'rhino', 'bear', 'cow', 'pig'].map(guest);
export const WHALE = guest('whale');
// Who jumps out where a finger touches the water.
export const DIVERS = ['fish', 'octopus', 'jellyfish', 'frog', 'turtle', 'penguin', 'crocodile', 'baby-shark'].map(guest);

const nextRider = cycler(RIDERS);
export const company = n => { const out = []; for (let i = 0; out.length < n && i < 99; i++) { const r = nextRider(); if (!out.includes(r)) out.push(r); } return shuffle(out); };
export const nextHeavy = cycler(HEAVY);

export const RINGS = ['#ff5f7a', '#ffc93a', '#5fc86a', '#4fa8f5', '#a875ec', '#ff8f3c'];
// The strokes of one slide, each a color of its own: [wall, inside].
export const TUBES = [['#ff5f8a', '#ffc2d2'], ['#ffb02e', '#ffe6a6'], ['#4fc46a', '#c6f0c4'], ['#8a6bf0', '#d9ccff'], ['#ff8a3c', '#ffd8b4']];

// What the slide is filled with. `drop` are the colors of a splash, `thick` says
// how slowly it moves.
export const PARKS = [
  { id: 'lagoon', snack: 'duck', style: 'calypso', thick: 0, deep: '#1f7fd0', mid: '#38a8ee', light: '#7fd4ff', foam: '#ffffff', drop: ['#5cc0f8', '#a8e4ff', '#ffffff'], plop: 'splash' },
  { id: 'candy', snack: 'donut', style: 'parade', thick: 0.6, deep: '#5a2c1c', mid: '#7d4326', light: '#b0693e', foam: '#fff0d8', drop: ['#7d4326', '#9a5836', '#fff0d8'], plop: 'splat' },
  { id: 'swamp', snack: 'blob', style: 'rock', thick: 0.8, deep: '#3c8a1c', mid: '#6cc82c', light: '#b4f05a', foam: '#efffb8', drop: ['#6cc82c', '#a8ec48', '#efffb8'], plop: 'splat' },
  { id: 'ice', snack: 'snowman', style: 'hoedown', thick: 0, deep: '#1c8c9c', mid: '#34bcc4', light: '#9af0ea', foam: '#ffffff', drop: ['#58d4d8', '#b8f6f2', '#ffffff'], plop: 'splash' },
];

// `reach` is how far a finger may stray, `snacks` how close together they lie
// and `tube` how much of the slide can be seen before it is traced.
export const LEVELS = {
  1: { reach: 1.25, snacks: 36, tube: 1, shows: 9 },
  2: { reach: 1, snacks: 46, tube: 0.5, shows: 1 },
  3: { reach: 0.85, snacks: 62, tube: 0, shows: 0 },
};

export const ACTS = ['stuck', 'snake', 'ice', 'whale', 'slurp'];
