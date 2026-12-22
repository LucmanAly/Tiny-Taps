// Step three: take the clean, full animal home. The right home's friends
// come out to welcome it; at a wrong one whoever lives there pops out and
// waves, and the animal hops back to try another.

import { makeDraggable, tapPlaceEnabled } from '../../engine/drag.js';
import { pick, pickN, shuffle } from '../../engine/rand.js';
import { drawing } from '../../engine/storybook.js';
import { displayArt } from '../../data/animals.js';
import { barn, jungle, pond, treetop } from './art.js';
import { residents } from './cast.js';

const HOMES = [
  { habitat: 'farm', name: 'barn', art: barn },
  { habitat: 'water', name: 'pond', art: pond },
  { habitat: 'wild', name: 'jungle', art: jungle },
  { habitat: 'air', name: 'sky', art: treetop },
];
const CHOICES = [2, 2, 3];     // by level

export function createHome(W) {
  const { audio, fx, root } = W;
  const { speech, recordOutcome } = W.ctx;
  let places = [];
  let round = 0;

  function layout() {
    const at = W.m.homeFor(places.length);
    places.forEach((p, i) => W.place(p.el, at.places[i].x, at.places[i].y, at.places[i].w));
    if (W.thinking()) W.layoutWish();
  }

  function wish() {
    const home = HOMES.find(h => h.habitat === W.actor.animal.habitat);
    W.think(drawing(home.art(), 130));
  }

  function friend(place, a, className) {
    const img = document.createElement('img');
    img.src = displayArt(a); img.alt = ''; img.draggable = false;
    img.className = `care-friend ${className}`;
    place.el.appendChild(img);
    return img;
  }

  // Somebody already lives there: they lean out, wave and duck back in.
  function peek(place) {
    if (place.peeking) return;
    place.peeking = true;
    const a = pick(place.friends);
    const img = friend(place, a, 'care-wave');
    const r = place.el.getBoundingClientRect();
    fx.stars(r.left + r.width / 2, r.top + r.height * 0.6, 5, 50);
    if (a.sound) audio.load('animal:' + a.id, a.sound).then(() => { if (W.alive) audio.play('animal:' + a.id, { maxDuration: 1.4 }); });
    W.later(1500, () => { img.remove(); place.peeking = false; });
  }

  return {
    begin(level, done) {
      const mine = ++round;
      const actor = W.actor, a = actor.animal;
      const right = HOMES.find(h => h.habitat === a.habitat);
      const homes = shuffle([right, ...pickN(HOMES.filter(h => h !== right), CHOICES[level - 1] - 1)]);
      let arrived = false;

      places = homes.map((home, i) => {
        const el = document.createElement('div');
        el.className = 'care-place';
        el.dataset.home = home.habitat;
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', home.name);
        el.style.setProperty('--turn', i);
        el.appendChild(drawing(home.art(), W.m.homeFor(homes.length).places[i].w, 'care-place-art'));
        root.insertBefore(el, actor.el);
        return { el, home, friends: residents(home.habitat, a.id), peeking: false };
      });
      const targets = () => (arrived || mine !== round ? [] : places.map(p => ({ el: p.el, data: p })));

      const drag = makeDraggable(actor.grab, {
        getTargets: targets,
        onPickup: () => { if (!arrived) audio.squeak(); },
        onDrop: place => {
          if (!place || arrived || !W.alive) return 'reject';
          if (place.home !== right) {
            recordOutcome(false, `home:${a.name}`);
            actor.react('nope');
            peek(place);
            audio.boing();
            speech.encourage();
            W.later(500, () => { if (mine === round && !arrived) wish(); });
            return 'reject';
          }
          arrived = true;
          recordOutcome(true, `home:${a.name}`);
          drag.disable();
          W.stopThinking();
          welcome(place);
          return 'accept';
        },
      });

      // One animal, so tapping a home is enough to send it there.
      places.forEach(place => place.el.addEventListener('pointerdown', () => {
        if (arrived || mine !== round) { if (arrived) actor.react('hop'); return; }
        if (tapPlaceEnabled()) drag.send({ el: place.el, data: place });
        else { audio.pop(); peek(place); }
      }));

      function welcome(place) {
        places.forEach(p => { if (p !== place) p.el.classList.add('care-away'); });
        place.el.classList.add('care-chosen');
        audio.chime();
        W.later(260, () => {
          if (mine !== round) return;
          pickN(place.friends, 2).forEach((f, i) => friend(place, f, `care-hello care-hello-${i}`));
          actor.react('cheer');
          actor.say();
          const r = place.el.getBoundingClientRect();
          fx.hearts(r.left + r.width / 2, r.top + r.height * 0.4, 9);
          done({ x: r.left + r.width / 2, y: r.top + r.height * 0.4 });
        });
      }

      W.setStep('home');
      W.layout = layout;
      actor.el.classList.add('care-front');
      actor.moveTo(() => W.m.homeFor(homes.length));
      layout();
      requestAnimationFrame(() => places.forEach(p => p.el.classList.add('show')));
      W.actorTap = () => !arrived;   // the drag helper owns touches on it until it is home
      if (level === 1) W.later(1000, () => { if (mine === round && !arrived) wish(); });
    },
    hint() { if (places.length) { wish(); W.actor.react('hop'); audio.greet(); } },
    end() {
      round++;
      W.layout = W.actorTap = null;
      W.stopThinking();
      const old = places;
      places = [];
      old.forEach(p => p.el.classList.remove('show'));
      W.later(450, () => old.forEach(p => p.el.remove()));
    },
  };
}
