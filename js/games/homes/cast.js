// Who lives where. Level 1 uses only the animals a toddler knows best;
// higher levels add the others. Animals with two sensible homes (a duck, a
// crocodile) are left out, so the right answer is never a trick.

import { animalArt } from '../../data/animal-art.js';

const RECORDED = new Set(['cow', 'pig', 'sheep', 'horse', 'rooster', 'dog', 'cat', 'bunny', 'lion', 'monkey', 'elephant', 'zebra', 'bee', 'owl']);

const LIVES = {
  farm: { first: ['cow', 'pig', 'sheep', 'horse'], later: ['rooster', 'dog', 'cat', 'bunny'] },
  wild: { first: ['lion', 'monkey', 'elephant', 'giraffe'], later: ['tiger', 'zebra', 'snake', 'hippo', 'rhino'] },
  water: { first: ['fish', 'shark', 'whale', 'octopus'], later: ['jellyfish', 'turtle', 'baby-shark', 'mommy-shark'] },
  air: { first: ['butterfly', 'bee', 'sparrow-flight', 'budgie-flight'], later: ['owl', 'eagle', 'pterodactyl'] },
};

export const ZONES = Object.keys(LIVES);

export const CAST = Object.entries(LIVES).flatMap(([home, { first, later }]) =>
  [...first, ...later].map(id => ({
    id, home, level: first.includes(id) ? 1 : 2,
    name: id.replace(/-flight$/, '').replace('-', ' '),
    art: animalArt(id),
    sound: RECORDED.has(id) ? `assets/audio/${id}.mp3` : null,
  })));
