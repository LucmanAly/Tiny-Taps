// Who can be in the band, and where an instrument belongs on them: the mouth
// and the middle of the chest, as shares of the square picture, the color of
// their paws, and for singers the tone their recording holds (hz), from when
// (at) and for how long (len), in seconds. Every picture looks to the left.

import { ANIMALS } from '../../data/animals.js';
import { animalArt } from '../../data/animal-art.js';
import { cycler, pick, shuffle } from '../../engine/rand.js';

const WHO = {
  bear: [0.345, 0.417, 0.45, 0.68, '#b0602f', [800, 0.6, 0.22]],
  bunny: [0.31, 0.464, 0.42, 0.7, '#cfc4b8', [787, 1.29, 0.16]],
  cat: [0.28, 0.385, 0.42, 0.68, '#f39a3e', [250, 0.33, 0.4]],
  cow: [0.17, 0.378, 0.4, 0.55, '#f7f1e8', [193, 1.0, 0.75]],
  dog: [0.255, 0.354, 0.38, 0.66, '#f3dcb8', [668, 1.1, 0.16]],
  duck: [0.2, 0.26, 0.45, 0.66, '#ffd44a', [247, 1.22, 0.2]],
  elephant: [0.33, 0.445, 0.42, 0.66, '#a99cc4', [668, 0.3, 0.26]],
  fox: [0.2, 0.349, 0.36, 0.66, '#4a3a3a', null],
  frog: [0.32, 0.328, 0.42, 0.66, '#8cc63f', [388, 1.71, 0.16]],
  hippo: [0.23, 0.435, 0.4, 0.68, '#a99bc2', null],
  kangaroo: [0.215, 0.27, 0.33, 0.6, '#d39a5c', null],
  koala: [0.37, 0.417, 0.46, 0.7, '#a9a7ac', null],
  lion: [0.32, 0.352, 0.35, 0.62, '#e2a24a', [275, 0.92, 0.36]],
  monkey: [0.25, 0.39, 0.38, 0.67, '#c0703a', [358, 0.58, 0.5]],
  owl: [0.33, 0.34, 0.44, 0.66, '#c98a4e', [955, 1.46, 0.85]],
  panda: [0.33, 0.396, 0.46, 0.7, '#3d3a46', null],
  penguin: [0.3, 0.29, 0.46, 0.62, '#33415c', null],
  pig: [0.27, 0.43, 0.4, 0.62, '#f79fae', [1002, 0.07, 0.18]],
  rooster: [0.19, 0.27, 0.4, 0.62, '#f3dfb4', [775, 3.0, 0.7]],
  sheep: [0.28, 0.378, 0.45, 0.62, '#f3e8d2', [243, 0.1, 0.3]],
  tiger: [0.24, 0.352, 0.4, 0.68, '#f4a13e', null],
  zebra: [0.2, 0.359, 0.42, 0.6, '#f2f0ee', null],
};
const known = new Map(ANIMALS.map(a => [a.id, a]));
export const PLAYERS = Object.entries(WHO).map(([id, [mx, my, bx, by, fur, voice]]) => ({
  id, art: animalArt(id), sound: known.get(id)?.sound || null, voiceKey: `animal:${id}`, mouth: [mx, my], belly: [bx, by], fur,
  // `up` lifts a tune by whole octaves to where this animal can sing it.
  voice: voice && { name: `animal:${id}`, hz: voice[0], at: voice[1], len: voice[2], up: 12 * Math.floor((69 + 12 * Math.log2(voice[0] / 440) - 65) / 12 + 0.45) },
}));
export const SINGERS = PLAYERS.filter(p => p.voice);

// The ten things to play, and what each is good for when it gets its turn alone.
export const TOYS = ['drums', 'guitar', 'tuba', 'trumpet', 'piano', 'xylo', 'accordion', 'maracas', 'cymbals', 'mic'];
export const TURN = { drums: 'drums', cymbals: 'drums', guitar: 'strings', accordion: 'strings', tuba: 'blow', trumpet: 'blow', piano: 'keys', xylo: 'keys', mic: 'record', maracas: 'record' };
export const TURNS = ['drums', 'strings', 'blow', 'keys', 'record'];
// Two that sound or look too much alike to be told apart yet.
const ALIKE = [['drums', 'cymbals'], ['maracas', 'cymbals'], ['tuba', 'trumpet'], ['piano', 'xylo']];
const alike = (a, b) => ALIKE.some(p => p.includes(a) && p.includes(b));

// Level 1: whoever is touched, plays. Level 2: a shining place shows what is
// missing. Level 3: a box only lets it be heard.
export const LEVELS = {
  1: { band: 3, choices: 3, ask: null },
  2: { band: 4, choices: 3, ask: 'see' },
  3: { band: 5, choices: 4, ask: 'hear' },
};

const nextToy = cycler(TOYS), nextSinger = cycler(SINGERS), nextPlayer = cycler(PLAYERS);
// Who has come to a festival: `n` animals, half of whom can certainly sing.
export function company(n) {
  const out = [];
  for (let i = 0; out.length < n && i < 200; i++) { const p = (out.length < n / 2 ? nextSinger : nextPlayer)(); if (!out.includes(p)) out.push(p); }
  return shuffle(out);
}
// `n` toys to choose from; `must` is among them, and none of the others is in
// `taken` or could be mistaken for it.
export function toys(n, taken, must = null) {
  const out = must ? [must] : [];
  for (let i = 0; out.length < n && i < 80; i++) { const t = nextToy(); if (!out.includes(t) && !taken.includes(t) && !(must && alike(t, must)) && !(must && out.some(o => alike(o, t)) && i < 40)) out.push(t); }
  for (const t of shuffle(TOYS)) if (out.length < n && !out.includes(t)) out.push(t);
  return must ? shuffle(out) : out;
}
// The next toy the band is missing.
export function missing(taken) { for (let i = 0; i < 40; i++) { const t = nextToy(); if (!taken.includes(t)) return t; } return pick(TOYS.filter(t => !taken.includes(t))); }

// The four festivals: how they play, and the colors of sky, stage and lamps.
export const SHOWS = [
  { id: 'night', style: 'rock', sky: ['#1c1450', '#5a2a94', '#c84fa8'], floor: ['#4a2f7a', '#2a1a52'], frame: ['#6a4fb0', '#3c2a78'], lamps: ['#ff5fa8', '#5fd0ff', '#ffd84a', '#9b6bff'] },
  { id: 'beach', style: 'calypso', sky: ['#3a2a7c', '#e8588a', '#ffb45e'], floor: ['#8a4a5c', '#54284e'], frame: ['#f08a5a', '#a8444e'], lamps: ['#ffb03a', '#ff5f7a', '#5fe0d0', '#fff2a0'] },
  { id: 'barn', style: 'hoedown', sky: ['#12324e', '#2f7a78', '#f2b45e'], floor: ['#7a4a2c', '#46281c'], frame: ['#d2543e', '#8a2c2a'], lamps: ['#ffd24a', '#ff7a3a', '#8ae06a', '#fff0b0'] },
  { id: 'snow', style: 'parade', sky: ['#0c1c4c', '#1f5a94', '#7fd8d8'], floor: ['#3e5c9c', '#223468'], frame: ['#8fc4f0', '#4a74b8'], lamps: ['#7af0c8', '#6ac8ff', '#d89bff', '#ffffff'] },
];
