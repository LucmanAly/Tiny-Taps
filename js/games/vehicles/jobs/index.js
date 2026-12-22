// Everything that can go wrong in town.

import { clouds } from './clouds.js';
import { dig } from './dig.js';
import { fire } from './fire.js';
import { flood } from './flood.js';
import { lift } from './lift.js';
import { smash } from './smash.js';
import { track } from './track.js';
import { trash } from './trash.js';
import { tug } from './tug.js';

export const JOBS = { fire, dig, lift, tug, track, trash, smash, flood, clouds };
