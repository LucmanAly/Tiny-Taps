// Who comes to eat in Bubble Pop, who rides in the bubbles, and their colors.
//
// An eater is one painted cutout cut into two pieces: `jaw` is the outline of
// the lower jaw, in shares of the square picture. Its first points follow the
// upper teeth from the snout to `pivot`, the corner of the mouth, and the rest
// goes around the chin. `paint` turns one color of the picture into another
// (from hue, by degrees, saturation and lightness factors), so every eater
// clearly is the color of the bubbles it wants.

import { animalArt } from '../../data/animal-art.js';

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

const FISH_JAW = {
  jaw: [[0.02, 0.5], [0.06, 0.497], [0.09, 0.508], [0.126, 0.495], [0.165, 0.56], [0.17, 0.615], [0.1, 0.6], [0.02, 0.56]],
  pivot: 3, gape: 1.5,
};

export const EATERS = [
  {
    id: 'baby-shark', color: 'yellow', size: 0.88,
    jaw: [[0, 0.5], [0.068, 0.5], [0.14, 0.496], [0.2, 0.512], [0.25, 0.505], [0.288, 0.485], [0.285, 0.57], [0.212, 0.645], [0.166, 0.611], [0.08, 0.6], [0, 0.55]], pivot: 5, gape: 1,
  },
  {
    id: 'mommy-shark', color: 'pink', size: 1, paint: [2, 30, -28, 1.05, 1.03],
    jaw: [[0.04, 0.497], [0.1, 0.497], [0.15, 0.515], [0.2, 0.515], [0.25, 0.5], [0.292, 0.474], [0.305, 0.56], [0.258, 0.642], [0.236, 0.634], [0.15, 0.61], [0.04, 0.56]], pivot: 5, gape: 1,
  },
  {
    id: 'daddy-shark', color: 'blue', size: 1.06,
    jaw: [[0.05, 0.475], [0.13, 0.468], [0.17, 0.487], [0.25, 0.483], [0.285, 0.468], [0.312, 0.445], [0.335, 0.53], [0.262, 0.62], [0.212, 0.589], [0.13, 0.58], [0.05, 0.55]], pivot: 5, gape: 1,
  },
  {
    id: 'grandma-shark', color: 'purple', size: 1,
    jaw: [[0.04, 0.488], [0.115, 0.482], [0.15, 0.487], [0.185, 0.503], [0.255, 0.49], [0.305, 0.462], [0.328, 0.44], [0.345, 0.53], [0.255, 0.632], [0.2, 0.597], [0.11, 0.585], [0.04, 0.55]], pivot: 6, gape: 1,
  },
  {
    id: 'grandpa-shark', color: 'green', size: 1.04, paint: [195, 45, -62, 1.15, 1.18],
    jaw: [[0.05, 0.462], [0.135, 0.455], [0.15, 0.464], [0.183, 0.474], [0.25, 0.464], [0.29, 0.437], [0.305, 0.419], [0.328, 0.51], [0.272, 0.607], [0.213, 0.577], [0.13, 0.565], [0.05, 0.53]], pivot: 6, gape: 1,
  },
  { id: 'orange-fish', art: 'fish', color: 'orange', size: 0.9, ...FISH_JAW },
  { id: 'red-fish', art: 'fish', color: 'red', size: 0.9, paint: [25, 40, -24, 1.1, 0.94], ...FISH_JAW },
].map(e => ({ ...e, art: animalArt(e.art || e.id), throat: e.art ? null : '#f2e2ca' }));
export const FAMILY = EATERS.slice(0, 5);
export const eater = id => EATERS.find(e => e.id === id);

// Friends who ride in a clear bubble and tumble out when it pops.
export const FRIENDS = ['duck', 'frog', 'turtle', 'penguin', 'octopus', 'jellyfish', 'crocodile', 'hippo'].map(id => ({ id, art: animalArt(id) }));
export const WHALE = animalArt('whale');
