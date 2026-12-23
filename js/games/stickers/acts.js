// The surprises, one file each in acts/. Every surprise has:
//
//   done                     true once it is over
//   down(f), move(f), up(f)  a finger; down returns false if nothing was there
//   help()                   nobody touched anything for a while
//   update(dt), draw(g)      and back(g, drawPage) if it has its own background
//   look()                   for the browser tests
//   stop()                   lets everybody go home
//
// `me` holds: life, cuts, things, owned (all the child's stickers), tint (the color
// of this page), paper (a picture of the page), snap() (one of everything on it),
// drawCover() and face().

import { createBall } from './acts/ball.js';
import { createDrift } from './acts/drift.js';
import { createPlane } from './acts/plane.js';
import { createSlam } from './acts/slam.js';
import { createSling } from './acts/sling.js';
import { createTwister } from './acts/twister.js';

const MAKE = { ball: createBall, plane: createPlane, slam: createSlam, sling: createSling, twister: createTwister, drift: createDrift };
export const ACTS = ['ball', 'plane', 'slam', 'sling', 'twister'];
export const createAct = (kind, world, me) => MAKE[kind](world, me);
