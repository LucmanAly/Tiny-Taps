import { badges, themes } from './rules.js';

export const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
export const lerp=(a,b,p)=>a+(b-a)*p;
export const ease=p=>p*p*(3-2*p);
const pos=(x,y,d)=>({x,y,d});

// All coordinates, including target sizes, are in CSS pixels. Shapes
// are measured inside the safe area, backgrounds extend to the glass.
export function layout(w,h,s,safe={}) {
  const pad=Math.max(safe.left||0,safe.right||0);
  const W=w-2*pad, H=h-(safe.top||0)-(safe.bottom||0);
  if (W<265 || H<210) return null;
  const top=safe.top||0, cx=w/2;
  const d=clamp(Math.min(W*.16,H*.108),48,86);
  const tabY=top+d*.67;
  const tabs=themes[s.mode].map((id,i)=>({
    ...pos(cx+(i-1)*d*1.11,tabY,d),id,picture:badges[id],
  }));
  const y=top+d*1.36, height=H-d*1.36;
  const L={w,h,W,H,top,pad,cx,tabs,y,height,bottom:top+H};
  if (s.mode==='counting') return countLayout(L,s);
  if (s.mode==='memory') return doorLayout(L,s);
  return trainLayout(L,s);
}

function grid(n,cols,cx,y,dx,dy,d) {
  const rows=Math.ceil(n/cols), extra=rows*cols-n;
  return Array.from({length:n},(_,i)=>{
    const j=i+extra, r=Math.floor(j/cols);
    return pos(cx+(j%cols-(cols-1)/2-(r===0?extra/2:0))*dx,
      y+(r-(rows-1)/2)*dy,d);
  });
}

function countLayout(L,s) {
  const {cx,W,height:h,y,bottom,pad}=L;
  const {theme,n}=s;
  const wide=W/h>1.27;
  const orchard=theme==='orchard', bus=theme==='bus';
  const badge=clamp(Math.min(W*.213,h*.22),48,142);
  const num=pos(wide ? cx+W*.248 : cx, y+(wide ? .19*h : badge*.56),badge);
  // Above the play area, away from both the basket and the last passenger.
  const range=pos(L.w-pad-32,num.y,52);
  const room=h-(wide ? 0 : badge*1.08);
  const bodyY=bottom-room;
  let tree, source, bin;
  const right=wide ? cx+W*.248 : cx;
  const left=wide ? cx-W*.218 : cx;
  if (orchard) {
    const width=Math.min(W*(wide ? .57 : .984),room*(wide ? 1.28 : .86));
    const height=width*.758;
    tree={x:left,y:bodyY+room*(wide ? .49 : .335),width,height};
    const cols=n<=3 ? n : Math.ceil(n/2);
    const step=Math.max(48,Math.min(width*.819/cols,width*.317));
    const size=Math.min(step*.86,height*(n>3 ? .277 : .318));
    source=grid(n,cols,left,tree.y-height*.136,step,Math.max(48,height*.285),size);
    bin=pos(right,bottom-room*(wide ? .254 : .156),Math.min(W*(wide ? .424 : .661),room*(wide ? .886 : .526)));
  } else {
    const width=Math.min(W*(wide ? (bus ? .475 : .418) : (bus ? .932 : .712)),
      room*(wide ? 1.14 : .807));
    bin=pos(right,bodyY+room*(wide ? .574 : .278),width);
    const cols=(n<=5 && (!wide || n<=3)) ? n : Math.ceil(n/2);
    const dx=Math.max(48,Math.min(W*(wide ? .478 : .958)/cols,room*(wide ? .363 : .237)));
    const item=Math.min(dx*.9,room*(n>cols ? (wide ? .323 : .18) : .32));
    source=grid(n,cols,left,bodyY+room*(wide ? .484 : n>cols ? .694 : .722),dx,
      Math.max(48,item*1.06,Math.min(room*.204,dx)),item);
  }
  const double=n>5;
  const cols=double ? Math.ceil(n/2) : n;
  const step=Math.min(bin.d*(bus ? .794 : .693)/cols,bin.d*(bus ? .224 : .268));
  const slots=grid(n,cols,bin.x+(bus ? bin.d*.042 : 0),
    bin.y-bin.d*(bus ? .037 : orchard ? .202 : .115),
    step,bus ? bin.d*.161 : step*.62,step*(bus ? .925 : 1.09));
  return {...L,wide,bin,source,tree,num,range,slots};
}

function doorLayout(L,s) {
  const {cx,W,y,height:h}=L;
  const n=s.items.length;
  const cols=W<h*.91 ? 2 : n/2;
  const rows=n/cols;
  const step=Math.min(W*.945/cols,h*.919/rows);
  const doors=grid(n,cols,cx,y+h*.483,step,step,step*.884);
  return {...L,doors};
}

function trainLayout(L,s) {
  const {cx,W,height:h,y}=L;
  const n=s.items.length+1;
  const step=Math.min(W*.971/(n+1.31),h*.335);
  const track=y+h*.493;
  const start=cx-step*(n-1.31)/2;
  const cars=Array.from({length:n},(_,i)=>pos(start+(i+.5)*step,track-step*.656,step*.82));
  const engine=pos(start-step*.69,track-step*.52,step*1.36);
  const d=Math.min(W*.27,h*.311);
  const choices=grid(s.choices.length,s.choices.length,cx,y+h*.785,d*1.188,d,d);
  return {...L,step,track,cars,engine,choices};
}

export function controls(L,s) {
  const out=[];
  function add(key,label,p,width=p.d,height=width) {
    out.push({key,label,x:p.x,y:p.y,w:Math.max(48,width),h:Math.max(48,height)});
  }
  for (const t of L.tabs) add('theme-'+t.id,'Play '+t.id,t);
  if (s.mode==='counting') add('range','Counting range',L.range);
  if (s.done) return out;
  if (s.mode==='counting') {
    L.source.forEach((p,i)=>{
      if (!s.order.includes(i)) add('piece-'+i,'Count '+s.items[i]+' '+(i+1),p,p.d*1.02);
    });
    const name={bus:'Board the bus',orchard:'Pick an apple',nest:'Fill the nest'};
    if (s.order.length<s.n) add('bin',name[s.theme],L.bin,L.bin.d*.93,L.bin.d*.5);
  } else if (s.mode==='memory') {
    L.doors.forEach((p,i)=>{
      const shown=s.found.includes(i) || s.open.includes(i) || s.phase==='peek';
      add('door-'+i,'Door '+(i+1)+(shown ? ', '+s.items[i] : ''),p,p.d,p.d*1.048);
    });
  } else {
    const start=L.engine.x-L.engine.d/2, end=L.cars.at(-1).x+L.step/2;
    add('play','Replay '+s.items.join(', '),pos((start+end)/2,L.track-L.step*.58,L.step),end-start,L.step*1.25);
    L.choices.forEach((p,i)=>add('pick-'+i,'Choose '+s.choices[i],p));
  }
  return out;
}
