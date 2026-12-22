// What happens to a slide when everybody has had a go. Each act is one file:
//
//   done                 true when it is over; then the slide becomes a toy
//   own                  it draws the slide itself
//   bare                 the slide needs no posts any more
//   pose { y, rot }      how high it has lifted the slide, and how crooked
//   exit { x, y, s }     where the toy comes from, if not from the middle
//   down/move/up(f)      a finger { x, y, dx, dy }; down() says false if it had no
//                        use for it, and then the park answers
//   help()               nothing was touched for a while: it goes on by itself
//   update(dt), look(), stop()
//   behind(g)            under the water, draw(g) with the slide, over(g) on top

import { createIce } from './acts/ice.js';
import { createSlurp } from './acts/slurp.js';
import { createSnake } from './acts/snake.js';
import { createStuck } from './acts/stuck.js';
import { createWhale } from './acts/whale.js';

const MAKE = { stuck: createStuck, snake: createSnake, ice: createIce, whale: createWhale, slurp: createSlurp };

// Resolves when everybody it needs has been painted.
export const createAct = (kind, world, api) => MAKE[kind](world, api);
