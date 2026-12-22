// Who flies along, the colors of the rockets, and the planets they reach.

import { animal } from '../../data/animals.js';
import { animalArt } from '../../data/animal-art.js';

// The middle of each face and how far it reaches, as shares of the square
// picture: what a rocket window shows, and where a space helmet sits.
const FACES = {
  dog: [0.34, 0.25, 0.27], cat: [0.35, 0.28, 0.27], cow: [0.28, 0.25, 0.26], duck: [0.33, 0.21, 0.21],
  sheep: [0.33, 0.26, 0.25], pig: [0.35, 0.28, 0.28], elephant: [0.4, 0.32, 0.31], bear: [0.41, 0.28, 0.27],
  bunny: [0.4, 0.3, 0.3], monkey: [0.33, 0.27, 0.27], lion: [0.33, 0.3, 0.28], panda: [0.39, 0.27, 0.28],
  penguin: [0.4, 0.24, 0.22], koala: [0.4, 0.29, 0.32], fox: [0.34, 0.27, 0.26], tiger: [0.35, 0.26, 0.26],
  frog: [0.37, 0.31, 0.3], owl: [0.4, 0.27, 0.25], squirrel: [0.36, 0.28, 0.24], hippo: [0.32, 0.29, 0.28],
};
export const CREW = Object.entries(FACES).map(([id, [x, y, r]]) => ({
  id, art: animalArt(id), sound: (animal(id) || {}).sound || null, face: { x, y, r },
}));

// Body, its shaded side, fins and nozzle trim. The nose is always cream, so
// the rocket's face reads on every color.
const PAINT = [
  { body: '#f0605a', dark: '#c9413f', fin: '#3f8fe0' },
  { body: '#3f97ea', dark: '#2a74c2', fin: '#ffb72b' },
  { body: '#ffc02e', dark: '#dd9414', fin: '#e8528f' },
  { body: '#4cb860', dark: '#2f9246', fin: '#ff8a3a' },
  { body: '#9a68e4', dark: '#7547c0', fin: '#ffc93a' },
  { body: '#ff8a3a', dark: '#dc661a', fin: '#2fa7a0' },
  { body: '#ee6cab', dark: '#cb4788', fin: '#6b62e0' },
];
export const paintOf = n => PAINT[(n - 1) % PAINT.length];

// `top` and `low` shade the ball; `spot` is what lies about on it.
export const PLANETS = [
  { id: 'cheese', top: '#ffe07a', low: '#f0ab2e', spot: '#dc9422', kind: 'holes' },
  { id: 'candy', top: '#ffb5d6', low: '#ec5f9f', spot: '#fff2f8', kind: 'swirl' },
  { id: 'ice', top: '#d5f4ff', low: '#6fbfe8', spot: '#ffffff', kind: 'caps' },
  { id: 'melon', top: '#a9e07c', low: '#4aa64d', spot: '#2f8440', kind: 'stripes' },
  { id: 'grape', top: '#cdaef8', low: '#8256d2', spot: '#ffd45e', kind: 'ring' },
  { id: 'donut', top: '#ffd3a3', low: '#c97b42', spot: '#ff7db0', kind: 'icing' },
  { id: 'lava', top: '#ff9d68', low: '#dd4a34', spot: '#ffd35c', kind: 'holes' },
];
export const RAINBOW = ['#ff5f5f', '#ff9f3c', '#ffd93c', '#5fd068', '#4fa8f5', '#a875ec'];
