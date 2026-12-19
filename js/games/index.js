// Game registry. Each game exports { id, title, icon, start(ctx) -> cleanup }.

import booCrew from './boocrew.js';
import peekaboo from './peekaboo.js';
import sounds from './sounds.js';
import colors from './colors.js';
import shapes from './shapes.js';
import counting from './counting.js';
import numberbook from './numberbook.js';
import puzzle from './puzzle.js';
import feedme from './feedme.js';
import coloring from './coloring.js';
import memory from './memory.js';
import music from './music.js';
import bubbles from './bubbles.js';
import stickers from './stickers.js';
import shadow from './shadow.js';
import bigsmall from './bigsmall.js';
import pattern from './pattern.js';
import sort from './sort.js';
import wash from './wash.js';
import trace from './trace.js';
import playhouse from './playhouse.js';
import babyboo from './babyboo.js';
import animals from './animals.js';
import vehicles from './vehicles.js';
import paintpots from './paintpots.js';
import faces from './faces.js';

export const games = [
  booCrew,
  babyboo,
  peekaboo,
  sounds,
  colors,
  shapes,
  counting,
  numberbook,
  puzzle,
  feedme,
  coloring,
  memory,
  music,
  bubbles,
  stickers,
  shadow,
  bigsmall,
  pattern,
  sort,
  wash,
  trace,
  playhouse,
  animals,
  vehicles,
  paintpots,
  faces,
];
