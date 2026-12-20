// IDs are internal. Never put a stored string directly into a paint attribute.
import { childKey } from '../../engine/children.js';

const SWATCHES='tinytaps-paintpots-colors';
const MODE='tinytaps-paintpots-mode';
export const jars=['red','yellow','blue','white'];
export const pigments={
  red:'#f22d24', yellow:'#ffd023', blue:'#2355ed', white:'#ffffff',
  orange:'#ff8c1a', green:'#3dbb56', purple:'#8b4fd8',
  pink:'#ff8fb8', 'light blue':'#8fd3ff', 'light yellow':'#fff1a0',
};
// Real paint pairs, in either order. Use the same color in the bowl, on
// the drawing and in Coloring, even when a palette has a similar hue.
export const recipes=[
  ['red','yellow','orange'], ['blue','yellow','green'], ['red','blue','purple'],
  ['red','white','pink'], ['blue','white','light blue'], ['yellow','white','light yellow'],
];
export function blend(a,b) {
  if (!jars.includes(a) || !jars.includes(b)) return null;
  return a===b ? a : recipes.find(([x,y])=>(a===x && b===y)||(a===y && b===x))[2];
}
export function nextGoal(level,previous) {
  const pool=recipes.slice(0,level>=3 ? 6 : level===2 ? 5 : 3).filter(r=>r[2]!==previous);
  return pool[Math.floor(Math.random()*pool.length)];
}
export function mode() {
  try { return localStorage.getItem(childKey(MODE))==='make' ? 'make' : 'mix'; }
  catch { return 'mix'; }
}
export function saveMode(value) {
  try { localStorage.setItem(childKey(MODE),value); } catch { /* optional */ }
}
export function colors() {
  try {
    const list=JSON.parse(localStorage.getItem(childKey(SWATCHES)));
    if (Array.isArray(list)) return [...new Set(list.filter(id=>typeof id==='string' && Object.hasOwn(pigments,id)))];
  } catch { /* optional */ }
  return [];
}
export function remember(shelf,id) {
  if (!Object.hasOwn(pigments,id)) return;
  // A sibling tab can discover a color while this game is already open.
  const latest=new Set([id,...colors(),...shelf]);
  shelf.splice(0,shelf.length,...latest);
  try { localStorage.setItem(childKey(SWATCHES),JSON.stringify(shelf)); } catch { /* keep playing */ }
}
export function paletteExtras() {
  return colors().map(id=>({name:'My '+id+' paint',color:pigments[id]}));
}

export function newPot() {
  return {drops:[], shade:null, progress:0};
}
export function pour(pot,id) {
  if (!jars.includes(id) || (pot.drops.length===2 && !pot.shade)) return false;
  if (pot.shade) Object.assign(pot,newPot());
  pot.drops.push(id);
  return true;
}
// The first action crossing 100% owns the result. A release or repeat
// tap cannot earn the same mix twice.
export function stir(pot,amount) {
  if (pot.shade || pot.drops.length!==2 || !(amount>0)) return null;
  pot.progress=Math.min(1,pot.progress+amount);
  if (pot.progress<1) return null;
  pot.shade=blend(...pot.drops);
  return pot.shade;
}
