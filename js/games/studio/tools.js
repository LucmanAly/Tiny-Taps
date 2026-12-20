import { quietMotion } from '../../engine/calm.js';

export function element(parent,tag,cls,markup='') {
  const el=document.createElement(tag);
  el.className=cls;
  if (markup) el.innerHTML=markup;
  parent.appendChild(el);
  return el;
}
export function button(parent,cls,label,markup,action) {
  const el=element(parent,'button',cls,markup);
  el.type='button';
  el.setAttribute('aria-label',label);
  if (action) el.addEventListener('click',action);
  return el;
}
export const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
export const center=el=>{
  const r=el.getBoundingClientRect();
  return {x:r.left+r.width/2,y:r.top+r.height/2};
};
export function inside(el,x,y,pad=0) {
  const r=el.getBoundingClientRect();
  return x>=r.left-pad && x<=r.right+pad && y>=r.top-pad && y<=r.bottom+pad;
}

export function studio(stage,kind) {
  const root=element(stage,'div','studio '+kind);
  const quiet=quietMotion();
  root.classList.toggle('still',quiet);
  const timerIds=new Set();
  let live=true;
  const status=element(root,'span','studio-status');
  status.setAttribute('role','status');
  const later=(ms,fn)=>{
    const id=setTimeout(()=>{timerIds.delete(id); if (live) fn();},ms);
    timerIds.add(id);
  };
  function clear() {
    for (const id of timerIds) clearTimeout(id);
    timerIds.clear();
  }
  function motion(el,frames,ms,delay=0) {
    if (!quiet && el.animate) return el.animate(frames,{duration:ms,easing:'ease-in-out',delay});
  }
  function pulse(el) {
    motion(el,[{scale:'1'},{scale:'1.1'},{scale:'1'}],340);
  }
  return {root,quiet,later,clear,motion,pulse,live:()=>live,
    say:text=>{status.textContent=text;},
    destroy(){ live=false;clear();root.remove(); },
  };
}

// One captured pointer per activity. Keep a tentative drag outside the
// saved model until pointerup. iOS can cancel a gesture when rotating.
export function gestures(root,{begin,move,end,cancel}) {
  let hand=null;
  function abort(e) {
    if (!hand || (e?.pointerId!=null && hand.id!==e.pointerId)) return;
    const old=hand;
    hand=null;
    cancel(old);
  }
  function down(e) {
    const el=e.target.closest('[data-grab]');
    if (!el || hand || !e.isPrimary || e.button!==0) return;
    const state=begin(el);
    if (!state) return;
    hand={...state,el,id:e.pointerId,sx:e.clientX,sy:e.clientY,moved:false};
    root.setPointerCapture(e.pointerId);
  }
  function travel(e) {
    if (!hand || e.pointerId!==hand.id) return;
    const x=e.clientX,y=e.clientY;
    if (Math.hypot(x-hand.sx,y-hand.sy)>12) hand.moved=true;
    if (hand.moved) move(hand,x,y);
  }
  function release(e) {
    if (!hand || e.pointerId!==hand.id) return;
    travel(e);
    const old=hand;
    hand=null;
    end(old,e.clientX,e.clientY);
  }
  function click(e) {
    const el=e.target.closest('[data-grab]');
    if (!el || hand || e.detail!==0) return;
    const s=begin(el);
    if (s) end({...s,el,keyboard:true,moved:false});
  }
  const listeners={pointerdown:down,pointermove:travel,pointerup:release,
    pointercancel:abort,lostpointercapture:abort,click};
  for (const [name,fn] of Object.entries(listeners)) root.addEventListener(name,fn);
  window.addEventListener('resize',abort);
  document.addEventListener('visibilitychange',abort);
  return {
    busy:()=>!!hand,abort,
    stop() {
      abort();
      for (const [name,fn] of Object.entries(listeners)) root.removeEventListener(name,fn);
      window.removeEventListener('resize',abort);
      document.removeEventListener('visibilitychange',abort);
    },
  };
}

export const svg=body=>'<svg viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
export const star='<path d="M50 6Q54 6 66 33L93 37Q100 40 76 62L80 90Q80 97 50 81L20 94Q14 94 24 62L5 42Q0 36 34 33Q46 5 50 6Z" fill="#ffca36" stroke="#bf641c" stroke-width="4" stroke-linejoin="round"/><path d="M26 42L42 39L49 23" fill="none" stroke="#fff49a" stroke-width="6" stroke-linecap="round"/>';
export const album=svg('<g stroke-width="4" stroke-linejoin="round" stroke="#9b4929"><path d="M11 24L37 7H85Q93 7 93 15V79L77 93H14Z" fill="#fff1be"/><path d="M10 22L79 22V92H12Q7 92 7 85V27Z" fill="#ef6442"/><path d="M23 22V92M79 22L90 12" stroke="#b3402d"/></g><g transform="translate(24 30) scale(.56)">'+star+'</g>');
export const paletteIcon=svg('<path d="M84 66C65 64 53 77 55 87C58 99 8 96 6 56C3 15 54 -8 84 21Q103 41 92 61Q90 66 84 66Z" fill="#ffdf95" stroke="#a5592a" stroke-width="5"/><circle cx="27" cy="59" r="10" fill="#428bf0"/><circle cx="35" cy="31" r="10" fill="#f44039"/><circle cx="63" cy="26" r="10" fill="#ffb000"/><circle cx="77" cy="49" r="10" fill="#30b986"/><circle cx="47" cy="66" r="7" fill="#a5592a"/>');
