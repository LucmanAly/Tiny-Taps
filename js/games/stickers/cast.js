// Who is who among the stickers: where their faces are, what they sound like, where
// they feel at home, and what comes out of a packet.

import { BUILDS } from '../../data/builds.js';
import { animal, DIET } from '../../data/animals.js';
import { shuffle } from '../../engine/rand.js';

// The middle of each face and how far it reaches, as shares of the square picture.
export const FACES = {
  dog: [0.34, 0.25, 0.27], cat: [0.35, 0.28, 0.27], cow: [0.28, 0.25, 0.26], duck: [0.33, 0.21, 0.21], sheep: [0.33, 0.26, 0.25], horse: [0.26, 0.21, 0.2],
  rooster: [0.31, 0.22, 0.15], pig: [0.35, 0.28, 0.28], lion: [0.33, 0.3, 0.28], elephant: [0.4, 0.32, 0.31], frog: [0.37, 0.31, 0.3], owl: [0.4, 0.27, 0.25],
  bear: [0.41, 0.28, 0.27], bee: [0.28, 0.35, 0.22], bunny: [0.4, 0.3, 0.3], butterfly: [0.5, 0.38, 0.11], dinosaur: [0.29, 0.17, 0.17], fish: [0.24, 0.42, 0.17],
  giraffe: [0.32, 0.2, 0.17], monkey: [0.33, 0.27, 0.27], shark: [0.27, 0.45, 0.17], turtle: [0.27, 0.25, 0.18], zebra: [0.28, 0.24, 0.2],
};
export const kindOf = id => (id.startsWith('toy:') ? 'toy' : id.startsWith('food:') ? 'treat' : 'animal');

// How a toy sets off: along the ground, through the air, up like a rocket, with
// snow, or stamping toward the glass.
const GO = { roll: 'ride', waddle: 'ride', swim: 'ride', bob: 'ride', float: 'air', flutter: 'air', prop: 'air', balloons: 'air', rocket: 'rocket', hop: 'snow', stomp: 'stomp' };
export const goOf = id => GO[(BUILDS.find(b => `toy:${b.id}` === id) || { go: {} }).go.kind] || 'ride';

// Sounds for those who have no recording.
export const NOISE = { butterfly: 'sparkle', dinosaur: 'roar', fish: 'glug', giraffe: 'chomp', shark: 'roar', turtle: 'boing' };

// Who flies: those are stuck in the upper half when nobody says where.
const FLIERS = ['owl', 'bee', 'butterfly', 'toy:plane', 'toy:balloon', 'toy:ufo', 'toy:kite', 'toy:butterfly', 'toy:rocket', 'toy:ladybug'];
export const flies = id => FLIERS.includes(id);

const FIT = {
  farm: ['dog', 'cat', 'cow', 'duck', 'sheep', 'horse', 'rooster', 'pig', 'bunny', 'bee', 'toy:car', 'toy:truck', 'toy:house', 'toy:balloon', 'food:grass', 'food:corn', 'food:carrot', 'food:bone', 'food:flower'],
  jungle: ['monkey', 'lion', 'elephant', 'giraffe', 'zebra', 'frog', 'dinosaur', 'butterfly', 'bear', 'owl', 'toy:dino', 'toy:train', 'toy:plane', 'toy:ladybug', 'food:banana', 'food:leaves', 'food:honey', 'food:flower'],
  ocean: ['fish', 'shark', 'turtle', 'duck', 'frog', 'toy:boat', 'toy:fish', 'toy:sub', 'toy:turtle', 'toy:duck', 'food:fish', 'food:lettuce'],
  space: ['toy:rocket', 'toy:ufo', 'toy:robot', 'toy:plane', 'toy:kite', 'toy:balloon', 'cow', 'dog', 'monkey', 'cat', 'food:banana', 'food:honey'],
};
export const fits = (page, id) => FIT[page].includes(id);

// What a packet deals out, of all that a child has: friends that fit the page, one of
// them with its favorite food, and something to ride.
export function deal(page, have, n) {
  const pool = shuffle([...have]).sort((a, b) => fits(page, b) - fits(page, a)), out = [], take = id => { if (id && !out.includes(id)) out.push(id); };
  const guests = pool.filter(id => kindOf(id) === 'animal'), fed = guests.find(id => have.has(`food:${DIET[id]}`));
  take(fed || guests[0]); take(fed && `food:${DIET[fed]}`); take(pool.find(id => kindOf(id) === 'toy')); take(guests.find(id => !out.includes(id)));
  for (const id of pool) { if (out.length >= n) break; take(id); }
  return out.slice(0, n);
}
export const loves = (id, treat) => `food:${DIET[id]}` === treat;
export const soundOf = id => (animal(id) || {}).sound || null;
