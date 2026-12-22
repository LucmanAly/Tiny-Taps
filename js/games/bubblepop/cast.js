// Who comes to eat in Bubble Pop, who rides in the bubbles, and their colors.
// Every eater clearly is the color of the bubbles it wants (js/data/sharks.js).

import { animalArt } from '../../data/animal-art.js';
import { EATERS, FAMILY } from '../../data/sharks.js';

export const COLORS = {
  yellow: ['#fff3a6', '#ffd21f', '#e09a00'],
  pink: ['#ffd3e6', '#ff6fae', '#d63a80'],
  blue: ['#a9cbff', '#2f6bf0', '#173fae'],
  purple: ['#dcc2ff', '#9450e6', '#5f25ab'],
  green: ['#c2f3b0', '#38b148', '#18772d'],
  orange: ['#ffd9a6', '#ff8a1f', '#cf5a00'],
  red: ['#ffb3a8', '#ee2f2f', '#a81420'],
};
export const COLOR_IDS = Object.keys(COLORS);

export { EATERS, FAMILY };
export const eater = id => EATERS.find(e => e.id === id);

// Friends who ride in a clear bubble and tumble out when it pops.
export const FRIENDS = ['duck', 'frog', 'turtle', 'penguin', 'octopus', 'jellyfish', 'crocodile', 'hippo'].map(id => ({ id, art: animalArt(id) }));
export const WHALE = animalArt('whale');
