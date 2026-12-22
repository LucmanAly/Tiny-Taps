// Who sits in the front row, and where a silly part belongs on them: the spot
// between the eyes, how far apart the eyes are and how much the head leans, the
// nose, the mouth and the top of the head, all as shares of the square picture.
// Every picture looks to the left.

import { ANIMALS } from '../../data/animals.js';
import { animalArt } from '../../data/animal-art.js';
import { KINDS, partsOf } from './parts.js';
import { HEADS } from './heads.js';
import { cycler, pick, shuffle } from '../../engine/rand.js';

const SPOTS = {
  monkey: [0.283, 0.287, 0.122, 0.3, 0.24, 0.318, 0.26, 0.39, 0.34, 0.07],
  lion: [0.332, 0.237, 0.112, 0.04, 0.336, 0.305, 0.333, 0.352, 0.34, 0.08],
  bear: [0.4, 0.297, 0.159, 0.37, 0.307, 0.344, 0.357, 0.417, 0.46, 0.117],
  pig: [0.328, 0.286, 0.178, 0.36, 0.245, 0.333, 0.286, 0.43, 0.385, 0.13],
  cow: [0.254, 0.243, 0.147, 0.34, 0.146, 0.307, 0.18, 0.378, 0.297, 0.117],
  dog: [0.327, 0.234, 0.134, 0.32, 0.232, 0.271, 0.268, 0.354, 0.34, 0.073],
  cat: [0.345, 0.3, 0.148, 0.37, 0.286, 0.328, 0.294, 0.385, 0.445, 0.172],
  frog: [0.374, 0.198, 0.215, 0.37, 0.255, 0.219, 0.33, 0.328, 0.42, 0.07],
  bunny: [0.36, 0.376, 0.122, 0.28, 0.307, 0.414, 0.32, 0.464, 0.45, 0.276],
  elephant: [0.374, 0.307, 0.148, 0.36, 0.193, 0.354, 0.344, 0.445, 0.466, 0.133],
  hippo: [0.323, 0.24, 0.146, 0.27, 0.188, 0.279, 0.247, 0.435, 0.43, 0.122],
  owl: [0.38, 0.246, 0.169, 0.39, 0.336, 0.305, 0.34, 0.34, 0.41, 0.07],
  fox: [0.253, 0.271, 0.104, 0.31, 0.167, 0.305, 0.214, 0.349, 0.33, 0.174],
  panda: [0.388, 0.294, 0.133, 0.36, 0.307, 0.336, 0.341, 0.396, 0.5, 0.135],
  tiger: [0.283, 0.255, 0.136, 0.35, 0.224, 0.3, 0.25, 0.352, 0.388, 0.122],
  koala: [0.398, 0.307, 0.16, 0.26, 0.346, 0.326, 0.378, 0.417, 0.48, 0.156],
  sheep: [0.337, 0.279, 0.131, 0.37, 0.266, 0.326, 0.294, 0.378, 0.406, 0.086],
  zebra: [0.263, 0.241, 0.116, 0.34, 0.177, 0.307, 0.219, 0.359, 0.318, 0.086],
  horse: [0.234, 0.233, 0.108, 0.27, 0.156, 0.307, 0.177, 0.365, 0.268, 0.1],
  giraffe: [0.292, 0.198, 0.089, 0.36, 0.24, 0.237, 0.26, 0.276, 0.388, 0.112],
};
const known = new Map(ANIMALS.map(a => [a.id, a]));
export const FANS = Object.entries(SPOTS).map(([id, [ex, ey, gap, lean, nx, ny, mx, my, hx, hy]]) => ({
  id, art: animalArt(id), sound: known.get(id)?.sound || null, voiceKey: `animal:${id}`, gap, lean, eyes: [ex, ey], nose: [nx, ny], mouth: [mx, my], top: [hx, hy],
}));

// Where on an animal a part goes: [x, y, scale] in shares of the picture. A
// part is drawn for a face whose eyes are 52 units apart.
export function spotOn(fan, part) {
  const k = fan.gap / 52, { eyes, nose, mouth, top } = fan;
  if (part.kind === 'eyes') return [...eyes, k * 1.25];
  if (part.kind === 'nose') return [...nose, k * 1.5];
  if (part.kind === 'mouth') return [...mouth, k * 1.15];
  if (part.kind === 'hat') return [top[0], top[1] + 0.02, k * 1.35];
  if (part.id === 'extra-glasses') return [...eyes, k * 1.2];
  if (part.id === 'extra-moustache') return [(nose[0] + mouth[0]) / 2, (nose[1] + mouth[1]) / 2 + 0.01, k * 1.3];
  if (part.id === 'extra-blush') return [(eyes[0] + mouth[0]) / 2, (eyes[1] + mouth[1]) / 2, k * 1.1];
  if (part.id === 'extra-bow') return [mouth[0] + 0.05, mouth[1] + 0.13, k * 1.7];
  if (part.id === 'extra-beard') return [mouth[0], mouth[1] + 0.06, k * 1.1];
  if (part.id === 'extra-ears') return [eyes[0], eyes[1], k * 1.5];
  return [top[0], top[1] + 0.02, k * 1.3];
}
// What an animal is dressed up with at the party, one after the other.
const FUNNY = {
  eyes: ['extra-glasses', 'eyes-googly', 'eyes-hearts', 'eyes-spiral', 'eyes-stars'],
  nose: ['nose-clown', 'nose-carrot', 'nose-pig', 'nose-flower', 'nose-trunk', 'nose-banana', 'nose-beak', 'extra-moustache'],
  hat: ['hat-top', 'hat-party', 'hat-crown', 'hat-hen', 'hat-propeller', 'hat-cake', 'hat-pot', 'hair-mohawk', 'extra-bunny', 'extra-antennae'],
};
const funny = Object.fromEntries(Object.entries(FUNNY).map(([k, list]) => [k, cycler(list)]));
export const outfit = () => shuffle([funny.eyes(), funny.nose()]).concat(funny.hat());

export const nextHead = cycler(HEADS.map(h => h.id));
export const nextFan = cycler(FANS);

// Level 1: every part is right. From level 2 a poster shows whose face it has
// to be; at level 3 the parts come in any order, four at a time.
export const LEVELS = {
  1: { choices: 3, copy: false, mixed: false },
  2: { choices: 3, copy: true, mixed: false },
  3: { choices: 4, copy: true, mixed: true },
};
const ORDER = ['eyes', 'nose', 'mouth'];
const last = pick(['hat', 'extra']) === 'hat' ? { now: 'hat' } : { now: 'extra' };
// The kinds a face needs: the first three always, then a hat or something sillier.
export function needs(level) {
  last.now = last.now === 'hat' ? 'extra' : 'hat';
  return level === 3 ? [...ORDER, 'hat', 'extra'] : [...ORDER, last.now];
}
const bags = Object.fromEntries(KINDS.map(k => [k, cycler(partsOf(k))]));
// `n` different parts of one kind, with `must` among them.
export function choose(kind, n, must = null) {
  const out = must ? [must] : [];
  for (let i = 0; out.length < n && i < 60; i++) { const p = bags[kind](); if (!out.includes(p)) out.push(p); }
  return shuffle(out);
}
export function wholeFace(kinds, base = nextHead()) {
  return { base, parts: kinds.map(k => bags[k]()).map(p => ({ id: p.id, x: p.at[0], y: p.at[1] })) };
}

// The four theatres. `light` is how the beams are colored.
export const SHOWS = [
  { id: 'grand', back: ['#5b3fa6', '#8f63d6'], ray: '#a87ce6', cloth: ['#d8263f', '#a3142c', '#f2566a'], trim: '#ffd35e', floor: ['#c98d55', '#a26a3c'], bulbs: '#fff2b0' },
  { id: 'circus', back: ['#1f8fd6', '#7cd0f5'], ray: '#a5e2fb', cloth: ['#ffb81f', '#d98a08', '#ffdc6b'], trim: '#f0453a', floor: ['#e0a765', '#b97f3f'], bulbs: '#ffffff' },
  { id: 'candy', back: ['#ff86b8', '#ffc3dc'], ray: '#ffd9ea', cloth: ['#35b9ae', '#1d8f86', '#74dcd3'], trim: '#fff2a8', floor: ['#f0b98a', '#c98955'], bulbs: '#fff2b0' },
  { id: 'night', back: ['#101c56', '#3553a8'], ray: '#4567c4', cloth: ['#7a3fc0', '#552590', '#a56fe6'], trim: '#8fe3ff', floor: ['#8d6bb0', '#664689'], bulbs: '#bff0ff' },
];
