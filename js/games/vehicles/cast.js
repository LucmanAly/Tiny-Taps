// What can happen in town, who comes to help, who has to be helped, and how
// much of everything there is at each level.

import { animalArt } from '../../data/animal-art.js';

// Each kind of trouble and the vehicle that puts it right (jobs/*.js).
export const HELPERS = {
  fire: 'firetruck', dig: 'digger', lift: 'helicopter', tug: 'tractor', track: 'train',
  trash: 'garbage', smash: 'crane', flood: 'boat', clouds: 'plane',
};

// Vehicles that are easily mixed up; level 3 puts them side by side.
export const ALIKE = {
  firetruck: ['bus', 'icecream'], digger: ['tractor', 'crane'], helicopter: ['plane'], tractor: ['digger', 'car'], train: ['bus', 'firetruck'],
  garbage: ['icecream', 'bus'], crane: ['digger', 'firetruck'], boat: ['train', 'car'], plane: ['helicopter'],
};
// Vehicles a child can tell by their sound alone.
export const CLEAR = ['firetruck', 'helicopter', 'tractor', 'train', 'boat', 'plane'];

// Doors in the garage for each of the three jobs of a round. `listen`: which
// of them is asked by sound only.
export const PLAN = {
  1: { doors: [1, 2, 2], alike: false, listen: -1 },
  2: { doors: [2, 3, 3], alike: false, listen: -1 },
  3: { doors: [3, 4, 4], alike: true, listen: 1 },
};

// Everybody in town; the second word is their own recorded sound.
const TOWN = 'cow:cow pig:pig sheep:sheep bunny:bunny cat:cat dog:dog monkey:monkey duck:duck frog:frog owl:owl horse:horse zebra:zebra bear:bear lion:lion elephant:elephant penguin panda koala fox squirrel tiger hippo rhino giraffe kangaroo turtle'.split(' ');
const card = entry => { const [id, sound] = entry.split(':'); return { id, art: animalArt(id), sound: sound && `assets/audio/${sound}.mp3`, voiceKey: `town:${id}` }; };
export const EVERYBODY = Object.fromEntries(TOWN.map(card).map(c => [c.id, c]));
const list = ids => ids.split(' ').map(id => EVERYBODY[id]);
export const SMALL = list('cow pig sheep bunny cat dog monkey duck frog owl penguin panda koala fox squirrel');
export const LARGE = list('elephant giraffe hippo rhino lion bear horse cow zebra panda');
export const SEA = ['whale', 'daddy-shark', 'grandpa-shark', 'whale'].map(id => ({ id, art: animalArt(id) }));
export const DINOS = ['t-rex', 'triceratops', 'stegosaurus', 'brachiosaurus', 'velociraptor'].map(id => ({ id, art: animalArt(id) }));

// The same town by day, by the sea at sunset, at night, and in the snow.
export const PLACES = [
  { id: 'day', dark: false, snow: false, sky: ['#56bbf4', '#a4dffb', '#e9f9ff'], far: '#b5dff2', hill: '#8fd07c', grass: '#7cc56c', path: '#f1e2c8', road: '#8d8aa3', light: ['#ffffff', '#d3e6f5'], walls: ['#ffd1a8', '#ffe39a', '#bfe5c9', '#f7b8c4', '#c5d8fb', '#e2cdf7'], roofs: ['#e0685a', '#5f8fd8', '#8a6fc8', '#4fae86'], lit: '#e4f5ff' },
  { id: 'sunset', dark: false, snow: false, sky: ['#7468d4', '#ff94aa', '#ffd899'], far: '#d793c0', hill: '#e8b778', grass: '#d9a762', path: '#ffe3bd', road: '#86708f', light: ['#fff1e6', '#f3b7bd'], walls: ['#ffc09a', '#ffd98a', '#f4a9b4', '#e9b6e0', '#ffcfae', '#d8b9f2'], roofs: ['#c9526a', '#7a62c4', '#d97745', '#a8528f'], lit: '#fff0b8' },
  { id: 'night', dark: true, snow: false, sky: ['#1c2158', '#3b3b90', '#8263b4'], far: '#3a4286', hill: '#3a6f78', grass: '#336468', path: '#6d6aa0', road: '#4c4a72', light: ['#7d83c4', '#5b60a3'], walls: ['#7a74b8', '#6b83bd', '#8a70b4', '#5f8aa8', '#9a7ab6', '#7180c4'], roofs: ['#4a4190', '#3d5a9c', '#6a4590', '#35617c'], lit: '#ffe07a' },
  { id: 'snow', dark: false, snow: true, sky: ['#86c0f0', '#c6e2fa', '#ffeef4'], far: '#c3d8f0', hill: '#eef6fe', grass: '#e6f0fa', path: '#ffffff', road: '#9fa9c4', light: ['#ffffff', '#cfdcf0'], walls: ['#ffc9b0', '#ffe2a0', '#bfe0d4', '#f3b9c9', '#c3d3f6', '#dcc9f2'], roofs: ['#e0685a', '#5f8fd8', '#8a6fc8', '#4fae86'], lit: '#fff0b8' },
];
