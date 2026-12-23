// What a picture does once it has jumped off the paper. Each act is one file:
//
//   done                 true when it is over; then the picture hangs itself up
//   exit { x, y, s }     where it leaves from
//   down/move/up(f)      a finger { x, y, dx, dy }; down() says false if it had no
//                        use for it, and then the room answers
//   help()               nothing was touched for a while: it goes on by itself
//   update(dt), draw(g), look(), stop()
//
// `me` is the picture: { cut, page, colors, at, call(volume, rate), crayon(), view(y) }.

import { createBall } from './acts/ball.js';
import { createChain } from './acts/chain.js';
import { createChase } from './acts/chase.js';
import { createKite } from './acts/kite.js';
import { createStamp } from './acts/stamp.js';
import { createSway } from './acts/sway.js';

const MAKE = { chase: createChase, stamp: createStamp, kite: createKite, ball: createBall, chain: createChain, sway: createSway };

export const ACTS = ['chase', 'stamp', 'kite', 'ball', 'chain'];
// What a drawing of a real person does: nothing that crumples it or makes it dizzy.
export const GENTLE = ['kite', 'chain', 'stamp'];
export const createAct = (kind, world, me) => MAKE[kind](world, me);
