import { ANIMALS } from '../../data/animals.js';
import { shuffle } from '../../engine/rand.js';

export const fruit = ['apple','pear','grapes','strawberry','orange','banana','cherries','melon'];
export const toys = ['train','bus','plane','fire engine','sailboat','tractor','helicopter','dump truck'];
export const friends = ANIMALS.map(a => a.id);
export const themes = {
  counting: ['orchard','bus','nest'],
  memory: ['animals','fruit','vehicles'],
  pattern: ['fruit','animals','vehicles'],
};
export const badges = {
  orchard:'apple', bus:'bus', nest:'egg',
  animals:'bunny', fruit:'strawberry', vehicles:'tractor',
};
const decks = { fruit, vehicles:toys, animals:friends };
const passengers = ['dog','pig','cat','bear','bunny','lion','sheep','panda','fox','koala','duck','monkey'];

// Every round starts with exactly as many empty places as objects.
// Keep the original positions stable while earlier objects are in flight.
export function counting(theme, n) {
  const items=theme==='bus' ? shuffle(passengers).slice(0,n) :
    Array(n).fill(theme==='nest' ? 'egg' : 'apple');
  return { mode:'counting',theme,n,items,order:[],landed:0,done:false };
}

export function reserve(s,i) {
  if (s.done || !s.items[i] || s.order.includes(i)) return false;
  s.order.push(i);
  return true;
}

export function land(s) {
  if (s.landed>=s.order.length) return null;
  s.landed++;
  s.done=s.landed===s.n;
  return s.landed;
}

export function matching(theme, level) {
  const pieces=shuffle(decks[theme]).slice(0,level+1);
  const items=shuffle([...pieces,...pieces]);
  return { mode:'memory',theme,items,phase:'peek',open:[],found:[],misses:0,done:false };
}

export function turn(s,i) {
  if (s.phase!=='ready' || !s.items[i] || s.found.includes(i) || s.open.includes(i)) return null;
  s.open.push(i);
  if (s.open.length===1) return 'open';
  // Stay locked until the child has seen both pictures, even on a match.
  s.phase='compare';
  return s.items[s.open[0]]===s.items[i] ? 'pair' : 'miss';
}

export function compare(s) {
  if (s.phase!=='compare') return;
  const [a,b]=s.open;
  if (s.items[a]===s.items[b]) {
    s.found.push(a,b);
    s.open=[];
    s.misses=0;
    s.done=s.found.length===s.items.length;
    s.phase=s.done ? 'won' : 'ready';
  } else {
    s.misses++;
    s.phase='closing';
  }
}

export function hide(s) {
  if (!['peek','closing'].includes(s.phase)) return;
  s.open=[];
  s.phase='ready';
}

export function nextDoor(s) {
  return s.items.findIndex((id,i) => !s.found.includes(i) &&
    (!s.open.length || (s.open[0]!==i && s.items[s.open[0]]===id)));
}

// Distinct silhouettes and one pitch per symbol carry the same pattern.
// A train can be replayed without revealing the missing cargo.
export function pattern(theme,level,roundIndex=0) {
  const symbols=level===3 ? 3 : 2;
  const groups={
    fruit:[['apple','strawberry','orange'],['banana','pear'],['grapes','cherries','melon']],
    animals:[['dog','bunny','elephant','lion'],['fish','duck','butterfly','bee'],['frog','turtle','giraffe','zebra']],
    vehicles:[['bus','fire engine','dump truck'],['plane','helicopter'],['sailboat','tractor']],
  };
  const [a,b,c]=shuffle(groups[theme].map(ids=>shuffle(ids)[0]));
  const unit=level===1 ? [a,b] : level===2 ? [a,a,b] : [a,b,c];
  const length=level===1 ? 4-(roundIndex%2) : 5;
  const items=Array.from({length},(_,i)=>unit[i%unit.length]);
  const answer=unit[length%unit.length];
  return {mode:'pattern',theme,unit,items,answer,choices:shuffle([a,b,c].slice(0,symbols)),
    misses:0,done:false};
}

export function choose(s,id) {
  if (s.done || !s.choices.includes(id)) return null;
  if (id!==s.answer) {
    s.misses++;
    return 'retry';
  }
  s.done=true;
  return 'travel';
}

export function nextRound(mode,theme,level,index,limit=5) {
  level=Math.max(1,Math.min(3,level||1));
  if (mode==='memory') return matching(theme,level);
  if (mode==='pattern') return pattern(theme,level,index);
  const max=Math.min(limit,[3,5,10][level-1]);
  const min=[1,3,limit===10 ? 5 : 3][level-1];
  // Rotate the starting number after each set. Otherwise a three-theme
  // cycle always gives the apple tree one apple and the bus two seats.
  const span=max-min+1;
  return counting(theme,min+(index+Math.floor(index/span))%span);
}
