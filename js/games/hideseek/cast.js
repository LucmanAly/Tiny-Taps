// Who plays Hide and Seek. In a peekaboo round anybody may hide. When a child
// has to find somebody, only a head shows over the bush, so those rounds use
// animals whose heads are at the top of their picture.

import { ANIMALS } from '../../data/animals.js';
import { animalArt } from '../../data/animal-art.js';

const SIDEWAYS = new Set(['shark', 'fish', 'butterfly', 'turtle']);
const VISITORS = ['panda', 'fox', 'koala', 'tiger', 'deer', 'squirrel', 'penguin', 'hippo', 'kangaroo', 'parrot', 'camel', 'crocodile'];

export const EVERYBODY = [
  ...ANIMALS,
  ...VISITORS.map(id => ({ id, name: id, art: animalArt(id), sound: null })),
];
export const HEADS = EVERYBODY.filter(a => !SIDEWAYS.has(a.id));
export const VOICES = HEADS.filter(a => a.sound);

// How much air a picture has above and below the animal, where it is more than
// usual: without it, wide animals would float.
const AIR = { turtle: 0.14, crocodile: 0.16, fish: 0.16, shark: 0.2, butterfly: 0.1, hippo: 0.08, elephant: 0.07 };

// From the ears down to the chin, as a share of the picture: a doorway shows
// this much of an animal, so every face is as big as the door allows.
const HEAD = {
  bunny: 0.55, elephant: 0.5, cat: 0.5, koala: 0.5, fox: 0.5, tiger: 0.48, panda: 0.47, bear: 0.42, lion: 0.42, pig: 0.46,
  giraffe: 0.33, deer: 0.33, kangaroo: 0.33, camel: 0.33, duck: 0.36, penguin: 0.38, parrot: 0.36, sheep: 0.4, crocodile: 0.3, turtle: 0.36, hippo: 0.42,
};
export const lookOf = a => ({ gap: AIR[a.id] || 0.05, head: HEAD[a.id] || 0.44 });

// Shapes that are easily mixed up never hide in the same shadow round.
const LOOKALIKES = [
  ['horse', 'zebra', 'cow', 'deer', 'camel'], ['cat', 'tiger', 'lion'], ['dog', 'fox', 'squirrel'],
  ['bear', 'panda', 'koala', 'monkey'], ['duck', 'penguin', 'rooster', 'parrot', 'owl'], ['pig', 'hippo', 'sheep'],
];
export const alike = (a, b) => LOOKALIKES.some(group => group.includes(a.id) && group.includes(b.id));
