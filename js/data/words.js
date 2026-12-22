// Every word of My First Words: its card id, the name the bundled recording
// says, its picture, and for the everyday objects the same photo cut out of its
// background (scripts/cut-word-photos.py) for the fair.

import { animalArt } from './animal-art.js';

function voiceSlug(name) {
  return name
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function wordCard(word) {
  return {
    ...word,
    photo: word.illustrated ? animalArt(word.id) : `assets/words-photos/${word.id}.${word.extension ?? 'jpg'}`,
    voiceKey: `animal-name:${voiceSlug(word.name)}`,
    voice: `assets/audio/animals/${voiceSlug(word.name)}.mp3`,
    art: word.illustrated ? animalArt(word.id) : `assets/words-photos/cut/${word.id}.webp`,
  };
}

// Stable card ids resolve to the shared illustrated animal catalog. Names are
// what gets printed under the card and spoken by the bundled Piper clips.
const ANIMALS = [
  { id: 'whale', name: 'Whale' },
  { id: 'shark', name: 'Shark' },
  { id: 'jellyfish', name: 'Jellyfish' },
  { id: 'eagle', name: 'Eagle' },
  { id: 'sparrow', name: 'Sparrow' },
  { id: 'penguin', name: 'Penguin' },
  { id: 'octopus', name: 'Octopus' },
  { id: 'sea-turtle', name: 'Turtle' },
  { id: 'crocodile', name: 'Crocodile' },
  { id: 'rabbit', name: 'Rabbit' },
  { id: 'kitten', name: 'Kitten' },
  { id: 'puppy', name: 'Puppy' },
  { id: 'bear-cub', name: 'Bear' },
  { id: 'elephant', name: 'Elephant' },
  { id: 'lion-cub', name: 'Lion' },
  { id: 'monkey', name: 'Monkey' },
  { id: 'horse', name: 'Horse' },
  { id: 'cow', name: 'Cow' },
  { id: 'panda', name: 'Panda' },
  { id: 'giraffe', name: 'Giraffe' },
  { id: 'zebra', name: 'Zebra' },
  { id: 'piglet', name: 'Pig' },
  { id: 'lamb', name: 'Sheep' },
  { id: 'fox', name: 'Fox' },
  { id: 'koala', name: 'Koala' },
  { id: 'deer-fawn', name: 'Deer' },
  { id: 'squirrel', name: 'Squirrel' },
  { id: 't-rex', name: 'T. Rex' },
  { id: 'brachiosaurus', name: 'Brachiosaurus' },
  { id: 'pterodactyl', name: 'Pterodactyl' },
  { id: 'triceratops', name: 'Triceratops' },
  { id: 'stegosaurus', name: 'Stegosaurus' },
  { id: 'velociraptor', name: 'Velociraptor' },
].map(word => wordCard({ ...word, illustrated: true }));

// Everyday words beyond the animal kingdom, sliced from uploaded photo sheets.
// They use the same bundled Piper voice as the animal cards so pronunciation
// never changes with the device's browser or installed system voices.
const EXTRA_ANIMALS = [
  { id: 'snake', name: 'Snake' },
  { id: 'ant', name: 'Ant' },
  { id: 'grasshopper', name: 'Grasshopper' },
  { id: 'tiger', name: 'Tiger' },
  { id: 'hippo', name: 'Hippo' },
  { id: 'camel', name: 'Camel' },
  { id: 'kangaroo', name: 'Kangaroo' },
  { id: 'rhino', name: 'Rhino' },
  { id: 'bee', name: 'Bee' },
  { id: 'butterfly', name: 'Butterfly' },
  { id: 'goldfish', name: 'Goldfish' },
  { id: 'frog', name: 'Frog' },
  { id: 'owl', name: 'Owl' },
  { id: 'duckling', name: 'Duckling' },
].map(word => wordCard({ ...word, illustrated: true }));

const SHARK_FAMILY = [
  { id: 'baby-shark', name: 'Baby Shark', extension: 'png' },
  { id: 'daddy-shark', name: 'Daddy Shark', extension: 'png' },
  { id: 'mommy-shark', name: 'Mommy Shark', extension: 'png' },
  { id: 'grandpa-shark', name: 'Grandpa Shark', extension: 'png' },
  { id: 'grandma-shark', name: 'Grandma Shark', extension: 'png' },
].map(word => wordCard({ ...word, illustrated: true }));

const OBJECTS = [
  { id: 'bed', name: 'Bed' },
  { id: 'shoe', name: 'Shoe' },
  { id: 'hat', name: 'Hat' },
  { id: 'apple', name: 'Apple' },
  { id: 'banana', name: 'Banana' },
  { id: 'flower', name: 'Flower' },
  { id: 'sun', name: 'Sun' },
  { id: 'moon', name: 'Moon' },
  { id: 'star', name: 'Star' },
  { id: 'house', name: 'House' },
  { id: 'train', name: 'Train' },
  { id: 'airplane', name: 'Airplane' },
  { id: 'boat', name: 'Boat' },
  { id: 'bicycle', name: 'Bicycle' },
  { id: 'car', name: 'Car' },
  { id: 'bus', name: 'Bus' },
  { id: 'ball', name: 'Ball' },
  { id: 'book', name: 'Book' },
  { id: 'cup', name: 'Cup' },
  { id: 'spoon', name: 'Spoon' },
  { id: 'chair', name: 'Chair' },
].map(wordCard);

// The exact 3-way partition of every flashcard, checked by scripts/check.mjs.
export const FIRST_WORD_CATEGORIES = {
  animals: [...ANIMALS, ...EXTRA_ANIMALS],
  'shark-family': SHARK_FAMILY,
  objects: OBJECTS,
};
export const WORDS = [...ANIMALS, ...EXTRA_ANIMALS, ...SHARK_FAMILY, ...OBJECTS];
