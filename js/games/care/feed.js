// Step two: a picnic. Drag (or tap) a food to the hungry animal. The right
// one is munched up; a wrong one gets a funny face, a push back, and a
// thought bubble showing what it would love instead.

import { makeDraggable } from '../../engine/drag.js';
import { pickN, shuffle } from '../../engine/rand.js';
import { drawing } from '../../engine/storybook.js';
import { FOODS, food } from '../../data/animals.js';
import { blanket, plate } from './art.js';

const CHOICES = [2, 3, 4];     // by level
const CRUMBS = {
  bone: '#fff3dc', fish: '#ffa14a', carrot: '#ff8a2a', grass: '#7cc653', banana: '#ffd94d',
  corn: '#ffd23f', honey: '#f2a93b', flower: '#ff9fc6', leaves: '#7dbd66', lettuce: '#a5dd74',
};

export function createFeed(W) {
  const { audio, fx, root } = W;
  const { speech, recordOutcome } = W.ctx;
  let mat = null, cloth = null, mouth = null, cards = [];
  let round = 0;

  const picture = f => {
    const img = document.createElement('img');
    img.src = f.art; img.alt = f.name; img.draggable = false;
    return img;
  };

  function layout() {
    if (!mat) return;
    const f = W.m.feedFor(cards.length);
    W.place(mat, f.matX, f.matY, f.matW, f.matH);
    cloth.repaint(f.matW, blanket(f.matW, f.matH));
    cards.forEach((c, i) => {
      const cols = f.cols, row = Math.floor(i / cols), gap = (f.matW - cols * f.card) / 2;
      W.place(c.el, gap + (i % cols) * f.card, 9 + row * f.card, f.card, f.card);
    });
    placeMouth();
    if (W.thinking()) W.layoutWish();
  }

  // Where food goes: a generous circle around the animal's mouth.
  function placeMouth() {
    const { mouth: [mx, my] } = W.actor.animal, s = 56;
    mouth.style.left = `${mx * 100 - s / 2}%`;
    mouth.style.top = `${my * 100 - s / 2}%`;
    mouth.style.width = mouth.style.height = `${s}%`;
  }

  function wish() { W.think(picture(food(W.actor.animal.eats))); }

  return {
    begin(level, done) {
      const mine = ++round;
      const actor = W.actor, a = actor.animal;
      const right = food(a.eats);
      const options = shuffle([right, ...pickN(FOODS.filter(f => f !== right), CHOICES[level - 1] - 1)]);
      let eaten = false;

      mouth = document.createElement('div');
      mouth.className = 'care-mouth';
      actor.el.appendChild(mouth);
      mat = document.createElement('div');
      mat.className = 'care-mat';
      const f0 = W.m.feedFor(options.length);
      cloth = drawing(blanket(f0.matW, f0.matH), f0.matW, 'care-cloth');
      mat.appendChild(cloth);
      cards = options.map(option => {
        const el = document.createElement('div');
        el.className = 'care-card';
        const item = document.createElement('div');
        item.className = 'care-food';
        item.dataset.food = option.id;
        item.appendChild(picture(option));
        el.append(drawing(plate(), f0.card, 'care-plate'), item);
        mat.appendChild(el);
        const drag = makeDraggable(item, {
          getTargets: () => (eaten || mine !== round ? [] : [{ el: mouth, data: 'mouth' }]),
          snapRadiusFactor: 1.3,    // choosing is the game, not aiming
          onPickup: () => { if (!eaten) { audio.pop(); actor.react('peer'); } },
          onDrop: hit => {
            if (!hit || eaten || !W.alive) return 'reject';
            const p = actor.point(a.mouth);
            if (option !== right) {
              recordOutcome(false, `feed:${a.name}`);
              actor.react('nope');
              fx.crumbs(p.x, p.y, CRUMBS[option.id], 5);
              audio.boing();
              speech.encourage();
              wish();
              return 'reject';
            }
            eaten = true;
            recordOutcome(true, `feed:${a.name}`);
            W.stopThinking();
            cards.forEach(c => { c.drag.disable(); if (c.item !== item) c.el.classList.add('care-away'); });
            munch(item, p, option);
            return 'accept';
          },
        });
        return { el, item, drag };
      });
      root.appendChild(mat);

      // Three big bites, then a happy hop.
      function munch(item, p, option) {
        [0, 1, 2].forEach(bite => W.later(180 + bite * 330, () => {
          if (mine !== round) return;
          item.dataset.bites = String(bite + 1);
          actor.react('munch');
          audio.chomp();
          fx.crumbs(p.x, p.y, CRUMBS[option.id], 10);
        }));
        W.later(1250, () => {
          if (mine !== round) return;
          actor.react('hop');
          fx.hearts(p.x + actor.size * 0.2, p.y, 7);
          actor.say();
          done(p);
        });
      }

      W.setStep('feed');
      W.showTub(false);
      W.layout = layout;
      actor.moveTo(() => W.m.feedFor(options.length));
      W.actorTap = () => { if (eaten) return false; wish(); return false; };
      layout();
      requestAnimationFrame(() => mat && mat.classList.add('show'));
      if (level === 1) W.later(900, () => { if (mine === round && !eaten) wish(); });
    },
    hint() { if (mat) { wish(); W.actor.react('hop'); audio.greet(); } },
    end() {
      round++;
      W.layout = W.actorTap = null;
      W.stopThinking();
      if (mat) { const old = mat; old.classList.remove('show'); W.later(500, () => old.remove()); }
      if (mouth) mouth.remove();
      mat = mouth = null;
      cards = [];
    },
  };
}
