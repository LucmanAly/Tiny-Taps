// Which words come to the fair, how hard each one is, what it does when it
// comes to life (js/games/words/acts.js), and which ones are easily mixed up.

import { FIRST_WORD_CATEGORIES, WORDS } from '../../data/words.js';

// id: [how hard, what it can do, its own sound]
const NOTES = {
  whale: [1, 'spout swim'], shark: [1, 'munch swim'], jellyfish: [2, 'swim squash'], eagle: [2, 'fly'], sparrow: [3, 'fly'],
  penguin: [1, 'roll swim'], octopus: [2, 'squash swim'], 'sea-turtle': [1, 'swim roll'], crocodile: [2, 'munch'],
  rabbit: [1, 'hop', 'bunny'], kitten: [1, 'squash roll', 'cat'], puppy: [1, 'squash roll', 'dog'], 'bear-cub': [1, 'roar roll', 'bear'],
  elephant: [1, 'spout stomp', 'elephant'], 'lion-cub': [1, 'roar', 'lion'], monkey: [1, 'swing', 'monkey'], horse: [1, 'stampede', 'horse'],
  cow: [1, 'stampede', 'cow'], panda: [1, 'roll squash'], giraffe: [1, 'stretch'], zebra: [1, 'stampede', 'zebra'], piglet: [1, 'squash stampede', 'pig'],
  lamb: [1, 'hop stampede', 'sheep'], fox: [2, 'squash roll'], koala: [2, 'squash roll'], 'deer-fawn': [2, 'hop stampede'], squirrel: [2, 'hop'],
  't-rex': [2, 'roar munch stomp'], brachiosaurus: [3, 'stretch stomp'], pterodactyl: [3, 'fly'], triceratops: [3, 'stampede'],
  stegosaurus: [3, 'stomp'], velociraptor: [3, 'stampede roar'],
  snake: [1, 'stretch'], ant: [2, 'stampede'], grasshopper: [3, 'hop'], tiger: [1, 'roar'], hippo: [2, 'munch squash'], camel: [2, 'stampede'],
  kangaroo: [2, 'hop'], rhino: [2, 'stampede stomp'], bee: [1, 'fly', 'bee'], butterfly: [1, 'fly'], goldfish: [2, 'swim'], frog: [1, 'hop squash', 'frog'],
  owl: [2, 'fly', 'owl'], duckling: [2, 'swim stampede', 'duck'],
  'baby-shark': [1, 'swim munch'], 'daddy-shark': [1, 'munch swim'], 'mommy-shark': [1, 'swim munch'], 'grandpa-shark': [1, 'munch swim'], 'grandma-shark': [1, 'swim munch'],
  bed: [1, 'trampoline'], shoe: [1, 'stomp'], hat: [1, 'burst'], apple: [1, 'bite'], banana: [1, 'bite'], flower: [1, 'bloom'], sun: [1, 'shine'],
  moon: [1, 'night'], star: [1, 'rain'], house: [1, 'burst'], train: [1, 'drive'], airplane: [1, 'fly'], boat: [1, 'sail'], bicycle: [1, 'drive'],
  car: [1, 'drive'], bus: [1, 'drive'], ball: [1, 'bounce'], book: [1, 'burst tower'], cup: [1, 'tower'], spoon: [1, 'drum'], chair: [1, 'tower'],
};

// Words a beginner should not have to tell apart.
const ALIKE = [
  ['whale', 'shark', 'goldfish', 'baby-shark', 'daddy-shark', 'mommy-shark', 'grandpa-shark', 'grandma-shark'],
  ['kitten', 'tiger', 'lion-cub', 'fox', 'puppy'], ['bear-cub', 'panda', 'koala', 'monkey'], ['horse', 'zebra', 'deer-fawn', 'camel', 'giraffe'],
  ['cow', 'lamb', 'piglet', 'hippo', 'rhino', 'elephant'], ['eagle', 'sparrow', 'owl', 'duckling', 'penguin', 'pterodactyl'],
  ['ant', 'bee', 'butterfly', 'grasshopper'], ['frog', 'sea-turtle', 'crocodile', 'snake'], ['octopus', 'jellyfish'], ['rabbit', 'squirrel', 'kangaroo'],
  ['t-rex', 'velociraptor', 'crocodile', 'brachiosaurus', 'stegosaurus', 'triceratops'],
  ['car', 'bus', 'train', 'bicycle'], ['airplane', 'boat'], ['sun', 'moon', 'star', 'ball'], ['apple', 'banana'], ['cup', 'spoon'], ['bed', 'chair'], ['hat', 'shoe'],
];

export const CAST = WORDS.map(card => {
  const [hard, acts, sound] = NOTES[card.id];
  return { ...card, hard, acts: acts.split(' '), sound: sound && `assets/audio/${sound}.mp3`, thing: FIRST_WORD_CATEGORIES.objects.includes(card) };
});
export const byId = id => CAST.find(o => o.id === id);
export const alike = (a, b) => ALIKE.some(list => list.includes(a.id) && list.includes(b.id));

// The words of a deck that suit a level; a small deck comes whole.
export function wordsFor(level, deck) {
  const ids = deck && FIRST_WORD_CATEGORIES[deck] && FIRST_WORD_CATEGORIES[deck].map(o => o.id);
  const all = ids ? CAST.filter(o => ids.includes(o.id)) : CAST, fit = all.filter(o => o.hard <= level);
  return fit.length >= 5 ? fit : all;
}

// Who tumbles out of a house, a hat or a book, and who jumps on the bed.
export const FRIENDS = ['rabbit', 'kitten', 'puppy', 'piglet', 'frog', 'duckling', 'monkey', 'penguin', 'owl', 'lamb'].map(byId);

// Rides per level: how many words board the dragon, and how many wait on
// balloons for each of them.
export const PLAN = {
  1: { choices: [1, 2, 2], alike: false },
  2: { choices: [2, 3, 3, 3], alike: false },
  3: { choices: [3, 3, 4, 4, 4], alike: true },
};

// The fair by day, by the sea at sunset, at night, and in the snow.
export const PLACES = [
  { id: 'day', sky: ['#5cc0f5', '#a9e1fb', '#eafaff'], far: '#bfe5cb', near: '#93d47f', deep: '#6fbd64', dark: false, light: ['#ffffff', '#d3e6f5'] },
  { id: 'sunset', sky: ['#7f6fd6', '#ff9fae', '#ffd9a0'], far: '#d99bc0', near: '#f0c48a', deep: '#dca765', dark: false, light: ['#fff1e6', '#f3b7bd'] },
  { id: 'night', sky: ['#1f2460', '#3f3f94', '#8a68b8'], far: '#40488f', near: '#3f7a78', deep: '#2f6266', dark: true, light: ['#7d83c4', '#5b60a3'] },
  { id: 'snow', sky: ['#8cc4f2', '#c9e4fb', '#ffeef4'], far: '#c5daf1', near: '#f2f8fe', deep: '#d3e4f4', dark: false, light: ['#ffffff', '#cfdcf0'] },
];
