// Who comes to the picnic, where it is held, and what everybody hides in.

import { CAST } from '../care/cast.js';

export { CAST };

// How a round looks for its pairs: two of the same size, a big one with a
// little one, or one and its shadow.
export const PLAN = {
  1: { pairs: [2, 2, 3], looks: ['twins'], show: 1.5 },
  2: { pairs: [3, 4, 4, 5], looks: ['twins', 'sizes'], show: 1.1 },
  3: { pairs: [4, 5, 6, 6], looks: ['twins', 'shadow', 'sizes'], show: 0.8 },
};

// Animals that are easily mixed up stay apart until level 3.
const LOOKALIKES = [
  ['horse', 'zebra', 'cow', 'giraffe'], ['cat', 'dog', 'bunny'], ['bear', 'monkey'],
  ['duck', 'rooster'], ['pig', 'sheep'], ['bee', 'butterfly'], ['dinosaur', 'turtle'],
];
export const alike = (a, b) => LOOKALIKES.some(group => group.includes(a.id) && group.includes(b.id));

// `sky` runs from the horizon up to space. `cloth` is the blanket's colors.
export const PLACES = [
  { id: 'meadow', sky: ['#fdf6dc', '#a6dcf8', '#5fb2ee', '#4a5cc0', '#1d1a4d'], ground: ['#a5d982', '#79bd62'], cloth: ['#fff6ea', '#ef5a55', 'check'] },
  { id: 'beach', sky: ['#fff1cc', '#9fe0f2', '#4fb4ea', '#4a5cc0', '#1d1a4d'], ground: ['#fbe6b2', '#eccb87'], cloth: ['#fffdf5', '#3f9ee8', 'stripe'] },
  { id: 'autumn', sky: ['#ffe7a8', '#ffc39a', '#e48fb4', '#7a55b4', '#241a52'], ground: ['#d3c46a', '#b39e4e'], cloth: ['#fff6e4', '#2fa58f', 'check'] },
  { id: 'night', sky: ['#a99fe0', '#5a63b4', '#363f8c', '#26286a', '#120f34'], ground: ['#5b8fa0', '#41707f'], cloth: ['#ece4ff', '#8a5fd6', 'check'], dark: true },
  { id: 'snow', sky: ['#ffeef0', '#cfe6fa', '#82bdf0', '#4a5cc0', '#1d1a4d'], ground: ['#ffffff', '#d3e4f5'], cloth: ['#fff8ec', '#f58a35', 'check'] },
];

// Twelve colors, so that no two lids are the same and a place can be
// remembered by its color.
export const LIDS = [
  ['#f0605a', '#c9413f'], ['#3f97ea', '#2a74c2'], ['#ffc935', '#dd9a14'], ['#4cb860', '#2f9246'],
  ['#9a68e4', '#7547c0'], ['#ff8f3a', '#dc661a'], ['#ee6cab', '#cb4788'], ['#2fb8b0', '#1f8f8a'],
  ['#a5764b', '#7c5433'], ['#b4d83e', '#87a91f'], ['#5a6488', '#3f4767'], ['#f7f2ea', '#d4c7b4'],
];
export const KINDS = ['basket', 'pot', 'egg', 'present', 'dome'];
