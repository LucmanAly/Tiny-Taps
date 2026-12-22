// The paints and what they make together, who waits to be painted, what is
// asked for at each level, and the studio at three times of day.

import { animalArt } from '../../data/animal-art.js';

// Hand-picked so it looks like real paint: plain averaging would turn yellow
// and blue grey. `dark` is the shaded side and outline, `word` the recording.
export const COLORS = {
  red: { color: '#f0453a', dark: '#b8262b', word: 'red' },
  yellow: { color: '#ffd23f', dark: '#d99a12', word: 'yellow' },
  blue: { color: '#2f7cf0', dark: '#1a4fb4', word: 'blue' },
  white: { color: '#ffffff', dark: '#a79fc6', word: null },
  orange: { color: '#ff8c1a', dark: '#cf5f06', word: 'orange' },
  green: { color: '#3dbb3d', dark: '#1f8230', word: 'green' },
  purple: { color: '#8b4fd8', dark: '#5c2ca3', word: 'purple' },
  pink: { color: '#ff8fb8', dark: '#d95788', word: 'pink' },
  'light yellow': { color: '#fff1a0', dark: '#d8b851', word: 'yellow' },
  'light blue': { color: '#8fd3ff', dark: '#4c98d3', word: 'blue' },
};
const MIXES = {
  'red+yellow': 'orange', 'blue+yellow': 'green', 'blue+red': 'purple',
  'red+white': 'pink', 'white+yellow': 'light yellow', 'blue+white': 'light blue',
};
export const mixOf = (a, b) => (a === b ? a : MIXES[[a, b].sort().join('+')]);
// The two paints that make a color.
export const partsOf = id => (Object.entries(MIXES).find(([, made]) => made === id) || [`${id}+${id}`])[0].split('+');

// Which paints stand there, and what is asked for. At level 1 whatever comes
// out of the pot is right; level 2 shows the color, level 3 something that has it.
export const LEVELS = {
  1: { paints: ['red', 'yellow', 'blue'], asks: null },
  2: { paints: ['red', 'yellow', 'blue'], asks: ['orange', 'green', 'purple'] },
  3: { paints: ['red', 'yellow', 'blue', 'white'], asks: ['orange', 'green', 'purple', 'pink', 'light blue', 'light yellow'], things: true },
};
export const BRIGHT = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'light blue'];

// Everybody who can be painted; the second word is their own recorded sound.
export const MODELS = ('elephant:elephant hippo rhino cow:cow lion:lion bear:bear monkey:monkey pig:pig crocodile daddy-shark octopus turtle cat:cat dog:dog horse:horse '
  + 'triceratops stegosaurus t-rex koala kangaroo camel owl:owl frog:frog snake fox bunny:bunny duck:duck squirrel sheep:sheep rooster:rooster brachiosaurus giraffe').split(' ')
  .map(entry => { const [id, sound] = entry.split(':'); return { id, art: animalArt(id), sound: sound && `assets/audio/${sound}.mp3`, voiceKey: `studio:${id}` }; });

// The studio by day, in the evening, and at night, when the paint glows.
export const ROOMS = [
  { id: 'day', dark: false, wall: ['#a9bdea', '#cdd8f5'], line: '#8c9fd6', floor: '#dcd2ea', floorLine: '#b9abd2', sky: ['#7fd0fb', '#e2f6ff'], town: '#a9cdea', wood: '#f4f0fb', woodShade: '#cfc5e4', beam: 'rgba(255,255,255,0.34)' },
  { id: 'evening', dark: false, wall: ['#d3aed2', '#f0cdd6'], line: '#c79bbd', floor: '#d8bcd6', floorLine: '#b591b6', sky: ['#8a6fd8', '#ffb08f'], town: '#a06bb4', wood: '#fbf0f4', woodShade: '#d9bcd2', beam: 'rgba(255,226,170,0.36)' },
  { id: 'night', dark: true, wall: ['#2a2a63', '#3d3a80'], line: '#5450a0', floor: '#262457', floorLine: '#45418c', sky: ['#0f1440', '#35418f'], town: '#1b1f55', wood: '#7a75c0', woodShade: '#504b98', beam: 'rgba(190,200,255,0.14)' },
];
