import { ANIMALS, DIET, FOODS } from '../../data/animals.js';
import { cycler, pickN, shuffle } from '../../engine/rand.js';

// Coordinates in the 200 x 200 reference square of each original cutout.
// The mouth, jaw hinge distance and three dirty patches follow the actual
// animal even for a long neck, a trunk, a tail or an outstretched wing.
export const marks = {
  dog:       [[53,71,14], [49,32], [104,58], [83,114]],
  cat:       [[60,78,10], [68,38], [101,81], [79,123]],
  horse:     [[38,72,9],  [55,30], [75,78], [113,101]],
  cow:       [[36,78,11], [56,34], [83,90], [132,104]],
  elephant:  [[66,91,12], [49,49], [125,63], [103,120]],
  pig:       [[54,84,14], [48,26], [96,47], [113,115]],
  bear:      [[70,83,12], [73,36], [107,70], [83,120]],
  bunny:     [[65,91,8],  [89,44], [112,64], [88,126]],
  monkey:    [[52,76,12], [61,32], [109,72], [75,119]],
  bee:       [[42,85,10], [65,48], [126,60], [112,131]],
  butterfly: [[100,98,5], [44,60], [152,65], [56,123]],
  giraffe:   [[51,54,8],  [76,38], [84,84], [113,111]],
  dinosaur:  [[40,61,17], [31,39], [85,73], [120,112]],
  turtle:    [[47,66,10], [56,39], [113,73], [149,103]],
  shark:     [[45,114,16],[98,84], [124,110], [156,101]],
  zebra:     [[41,75,8],  [64,35], [76,88], [117,111]],
  sheep:     [[57,75,9],  [73,32], [99,70], [136,107]],
  duck:      [[59,59,12], [82,30], [73,111], [129,113]],
  rooster:   [[48,60,8],  [72,27], [84,105], [129,94]],
  lion:      [[66,68,10], [48,32], [102,62], [74,111]],
  frog:      [[61,68,16], [76,31], [124,90], [95,126]],
  owl:       [[67,65,6],  [84,25], [73,107], [122,109]],
  fish:      [[18,102,6], [80,73], [78,120], [141,92]],
};

export const foods = FOODS.map(f => f.id);
export const tools = ['soap', 'shower', 'towel'];
export const visitors = mode => cycler(mode === 'feed' ? Object.keys(DIET) : ANIMALS.map(a => a.id));

export function newRound(mode, id, level = 1) {
  if (mode === 'feed') {
    const order = DIET[id];
    const others = pickN(foods.filter(f => f !== order), level > 1 ? 2 : 1);
    return { mode, id, order, phase: 'choose', choices: shuffle([order, ...others]), bites: [] };
  }
  return { mode, id, phase: 'soap', muddy: [1,2,3], wet: [] };
}

// No timers in the rules. A final bite or towel stroke closes the round
// synchronously, so a second finger can't double-award a sticker.
export function serve(s, key) {
  if (s.phase === 'done') return null;
  if (s.phase === 'choose') {
    if (!s.choices.includes(key)) return 'hint';
    if (key !== s.order) return 'retry';
    s.phase = 'prepare';
    return 'choose';
  }
  if (s.phase === 'prepare') {
    s.bites = [0,1,2];
    s.phase = 'serve';
    return 'prepare';
  }
  const index = key.startsWith('bite') ? Number(key.slice(4)) : s.bites[0];
  if (!s.bites.includes(index)) return null;
  s.bites.splice(s.bites.indexOf(index), 1);
  if (!s.bites.length) s.phase = 'done';
  return 'chew';
}

// Direct rubbing can clean multiple spots, while a tap attends to one.
// A tool tapped out of order just points to the next step.
export function wash(s, key, spots = [], stroke = false) {
  if (s.phase === 'done') return null;
  if (tools.includes(key) && s.phase !== key) return 'hint';
  if (s.phase === 'shower') {
    s.phase = 'towel';
    s.wet = [1, 2, 3];
    return 'shower';
  }
  const action = s.phase;
  const patches = action === 'soap' ? s.muddy : s.wet;
  const touched = spots.filter(i => patches.includes(i));
  if (!touched.length) {
    if (stroke) return null;
    touched.push(patches[0]);
  }
  for (const i of touched) {
    const index = patches.indexOf(i);
    if (index !== -1) patches.splice(index, 1);
  }
  if (!patches.length) s.phase = action === 'soap' ? 'shower' : 'done';
  return action;
}
