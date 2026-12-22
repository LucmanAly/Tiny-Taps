// Animal Care: one little story per animal. It arrives covered in mud, gets
// a bubbly wash, picks its lunch, and is taken home to its friends. The three
// steps live in js/games/care/; this file tells the story in order.

import { cycler } from '../engine/rand.js';
import { CAST } from './care/cast.js';
import { createFeed } from './care/feed.js';
import { createHome } from './care/home.js';
import { createWash } from './care/wash.js';
import { createWorld } from './care/world.js';

const nextAnimal = cycler(CAST);

const ICON = `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <path d="M10 52 Q50 70 90 52 L83 88 Q50 98 17 88 Z" fill="#c98d55" stroke="#6b4a3a" stroke-width="3" stroke-linejoin="round"/>
  <path d="M12 66 Q50 84 88 66" fill="none" stroke="#8f97a8" stroke-width="6"/>
  <image href="assets/animal-art/pig.webp" x="20" y="2" width="60" height="60"/>
  <g fill="#fff" stroke="#a9d8ee" stroke-width="1.6"><circle cx="16" cy="54" r="9"/><circle cx="31" cy="60" r="10"/><circle cx="48" cy="62" r="10"/><circle cx="65" cy="61" r="10"/><circle cx="81" cy="55" r="9"/><circle cx="24" cy="46" r="6"/><circle cx="74" cy="45" r="6"/></g>
  <circle cx="85" cy="26" r="7" fill="#d8f1ff" stroke="#8fd3f5" stroke-width="2"/><circle cx="14" cy="24" r="5" fill="#d8f1ff" stroke="#8fd3f5" stroke-width="2"/>
</svg>`;

function start(ctx) {
  const { celebrate, setReprompt, difficulty } = ctx;
  const W = createWorld(ctx);
  const steps = { wash: createWash(W), feed: createFeed(W), home: createHome(W) };
  let step = null;

  function run(name, done) {
    if (step) step.end();
    step = steps[name];
    step.begin(difficulty(), done);
  }

  function visit(a) {
    const upcoming = nextAnimal();
    W.bringIn(a);
    run('wash', p => {
      celebrate.small(p.x, p.y, { nextAnimalId: a.id });
      W.later(900, () => run('feed', q => {
        celebrate.small(q.x, q.y, { nextAnimalId: a.id });
        W.later(1100, () => run('home', () => {
          celebrate.big({ nextAnimalId: upcoming.id });
          W.later(2600, () => {
            W.actor.leave();
            W.later(350, () => visit(upcoming));
          });
        }));
      }));
    });
  }

  // Gone quiet? Show what to do next again, without a word.
  setReprompt(() => step && step.hint());
  visit(nextAnimal());

  return () => {
    if (step) step.end();
    W.stop();
  };
}

export default {
  id: 'care',
  title: 'Animal Care',
  icon: ICON,
  start,
};
