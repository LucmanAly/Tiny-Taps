import { animalArt } from '../../data/animal-art.js';
import { childKey } from '../../engine/children.js';
import { sticker } from '../../engine/stickers.js';
import { icon } from '../playpark/art.js';
import { clamp } from './tools.js';

const VIEW='tinytaps-sticker-view', DATA='tinytaps-sticker-scenes';
export const scenes=['farm','jungle','ocean'];
export const roles=['animals','toys','treats'];
export const capacity=40;

// Play-only gifts have their own IDs. Keep the original collection, earned
// count, win counter and award pool exactly as they were.
function pack(friend,vehicle,fruit,sfx) {
  return [
    {id:'gift:'+friend,name:friend,set:'animals',img:animalArt(friend),sfx:'chirp'},
    {id:'gift:'+vehicle,name:vehicle,set:'toys',svg:icon(vehicle),sfx},
    {id:'gift:'+fruit,name:fruit,set:'treats',svg:icon(fruit),sfx:'chomp'},
  ];
}
export const gifts={
  farm:pack('fox','tractor','apple','puttPutt'),
  jungle:pack('panda','train','banana','toot'),
  ocean:pack('penguin','sailboat','pear','foghorn'),
};
const given=new Map(Object.values(gifts).flat().map(g=>[g.id,g]));
export const piece=id=>given.get(id)||sticker(id);

export function trayFor(scene,earned) {
  return [...gifts[scene], ...Array.from(new Set(earned)).reverse().map(sticker).filter(Boolean),
    ...scenes.filter(id=>scene!==id).flatMap(id=>gifts[id])];
}

function fromStorage(key,fallback) {
  try {
    const parsed=JSON.parse(localStorage.getItem(key));
    if (parsed && typeof parsed==='object' && !Array.isArray(parsed)) return parsed;
  } catch { /* storage unavailable */ }
  return fallback;
}
export function readScenes() {
  const key=childKey(DATA), viewKey=childKey(VIEW);
  let raw=fromStorage(key,{}), view='farm';
  try {
    const last=localStorage.getItem(viewKey);
    if (scenes.includes(last)) view=last;
  } catch { /* storage unavailable */ }
  const pages={};
  for (const id of scenes) {
    const saved=Array.isArray(raw[id]) ? raw[id] : [];
    pages[id]=saved.filter(p=>piece(p?.id) && Number.isFinite(p.x) && Number.isFinite(p.y));
  }
  return {
    view,pages,
    visit(id) {
      if (!scenes.includes(id)) return;
      this.view=id;
      try {localStorage.setItem(viewKey,id);} catch { /* optional */ }
    },
    save() {
      // Commit only the active scene. Opening a scene never writes to it.
      raw=fromStorage(key,raw);
      raw[this.view]=pages[this.view];
      try {localStorage.setItem(key,JSON.stringify(raw));} catch { /* keep playing */ }
    },
  };
}

// Stored coordinates are the original proportions. At display time, inset
// the centers so little hands can still grab every sticker after rotation.
export function fit(x,y,w,h,size) {
  const dx=Math.min(.5,size/2/Math.max(1,w)), dy=Math.min(.5,size/2/Math.max(1,h));
  return {x:clamp(x,dx,1-dx),y:clamp(y,dy,1-dy)};
}
export function placeNearFriends(list,w,h,size) {
  // Leave room for three friends in the first row, then seek an open spot.
  const candidates=[[.28,.59],[.72,.59],[.5,.79],[.5,.36],[.17,.83],[.83,.83]];
  for (const y of [.46,.69,.25,.86,.12]) {
    for (const x of [.18,.38,.56,.75,.9]) candidates.push([x,y]);
  }
  let best,distance=-1;
  for (const [x,y] of candidates) {
    const p=fit(x,y,w,h,size);
    const d=Math.min(...list.map(other=>{
      const q=fit(other.x,other.y,w,h,size);
      return Math.hypot((q.x-p.x)*w,(q.y-p.y)*h);
    }));
    if (d>size*1.02) return p;
    if (d>distance) { best=p;distance=d; }
  }
  return best;
}

// A tapped sticker leads. Pick its nearest playmate of each other type,
// with the latest placement winning ties. Never modify the saved layers.
export function cast(list,lead=list.at(-1)) {
  if (!lead) return [];
  const distance=p=>Math.hypot(lead.x-p.x,lead.y-p.y);
  return roles.map(role=>list.reduce((best,p)=>{
    if (piece(p.id).set!==role || best===lead) return best;
    return !best || p===lead || distance(p)<=distance(best) ? p : best;
  },null));
}

export function edit(list,op) {
  const i=op.item ? list.indexOf(op.item) : -1;
  if (op.item && i<0) return false;
  if (!op.item && list.length>=capacity) return false;
  if (i>=0) list.splice(i,1);
  if (op.to) list.push({id:op.id,...op.to});
  return true;
}
