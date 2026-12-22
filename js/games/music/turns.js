// One instrument gets its turn, as big as the screen, and every finger does
// something else with it: hammer, pull, hold, slide or spin. The band rides on it.
//
// A turn is { update(dt), draw(g), down(f), move(f), up(f), help(), look(), done }.
// `f` is a finger: where it is (x, y), where it began (x0, y0), how it moved (dx, dy).

import { blow } from './turns/blow.js';
import { drums } from './turns/drums.js';
import { keys } from './turns/keys.js';
import { record } from './turns/record.js';
import { strings } from './turns/strings.js';

const MAKE = { drums, strings, blow, keys, record };
export const createTurn = (kind, world, api) => MAKE[kind](world, api);
