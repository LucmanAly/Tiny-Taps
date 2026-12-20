import { marks, tools } from './model.js';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a,b,p) => a+(b-a)*p;
export const ease = t => t*t*(3-2*t);

export function layout(w, h, s, safe = {}) {
  const pad = Math.max(safe.left || 0, safe.right || 0);
  const top = safe.top || 0, bottom = h - (safe.bottom || 0);
  const height = bottom-top, width = w-2*pad;
  if (width < 198 || height < 185) return null;
  const cx = w/2;
  const feed = s.mode === 'feed';
  const tall = width < height*.82;
  const size = Math.min(width*.284, height*.25);
  const row = bottom - Math.max(size*.64,height*.145);
  const gap = Math.min(width*.317, size*1.31);
  const board = Math.min(width*.974, height*1.01);
  const table = top+height*(tall ? .667 : .642);
  const tubW = Math.min(width*.97, height*1.075);
  const tubH = tubW/3;
  const tubY = top+height*.718-tubH;
  const water = tubY+tubH*.269;
  const rim = feed ? table : water;
  const scale = Math.min(width*(tall ? .85 : .767), height*(feed ? .625 : .526));
  const above = width < height*.59;
  const ax = cx - (above ? 0 : scale*.092);
  const ay = rim-scale*(feed ? .911 : .755);
  const cue = Math.min(size*1.17, width*.285, height*.231);
  const qx = above ? cx : Math.min(w-pad-cue*.63, ax+scale*.609);
  const qy = above ? Math.max(top+cue*.58, ay-cue*.545)
    : top+height*(tall ? .188 : feed ? .302 : .235);
  const anchors = marks[s.id].map(([x,y,r]) => [
    ax+scale*(x/200-.5), ay+scale*y/200, (r || 14)*scale/200
  ]);
  const place = (i,n=3) => cx+(i-(n-1)/2)*gap;
  return { w,h,top,bottom,height,width,cx,feed,tall,size,row,gap,board,table,
    tubW,tubH,tubY,water,rim,scale,ax,ay,cue,qx,qy,anchors,place };
}

export function targets(L,s) {
  const { cx, row, size, scale, ax, ay, place, rim, board, cue, qx, qy }=L;
  const hits=[];
  function add(id,name,x,y,w,h) {
    hits.push({ id,name,x,y,w:Math.max(48,w),h:Math.max(48,h) });
  }
  if (s.phase === 'done') return hits;
  const name = s.id;
  add('pet', L.feed ? 'Feed the '+name : 'Wash the '+name, ax, (ay+rim)/2, scale, rim-ay);
  const order=s.order==='bone' ? 'dog biscuit' : s.order;
  const cueName = L.feed ? (s.phase==='choose' ? 'Find '+order : s.phase==='prepare' ? 'Prepare '+order : 'Feed '+order)
    : 'Use the '+s.phase;
  add('cue',cueName,qx,qy,cue*1.14,cue);
  if (!L.feed) {
    add('tub','Wash in the bathtub',cx,L.tubY+L.tubH*.6,L.tubW,L.tubH*.8);
    tools.forEach((id,i) => add(id,['Soap','Shower','Towel'][i],place(i),row,size*1.09,size*1.15));
    const x = cx + L.tubW*.343, y = L.water-L.tubW*.049;
    add('duck','Squeak the rubber duck',x,y,L.tubW*.135,L.tubW*.135);
  } else if (s.phase === 'choose') {
    s.choices.forEach((id,i) => add(id,id==='bone'?'Dog biscuit':id,place(i,s.choices.length),row,size*1.09,size*1.13));
  } else {
    add('board', s.phase === 'prepare'?'Prepare food':'Serve another bite',cx,row,board,size*1.16);
    for (const i of s.bites) add('bite'+i,'Serve bite '+(i+1),cx+(i-1)*board*.239,row,size*.8,size*.9);
  }
  return hits;
}

export function hitTest(hits,x,y) {
  return hits.slice().reverse().find(t => Math.abs(x-t.x)<=t.w/2 && Math.abs(y-t.y)<=t.h/2);
}

// Point-to-segment distance keeps fast swipes continuous between events.
export function touched(L,from,to) {
  const [x,y] = from;
  const dx=to[0]-x, dy=to[1]-y, d=dx*dx+dy*dy;
  return [1,2,3].filter(i => {
    const [px,py] = L.anchors[i];
    const t=d ? clamp(((px-x)*dx+(py-y)*dy)/d,0,1) : 0;
    return Math.hypot(px-x-dx*t,py-y-dy*t) < Math.max(34,L.scale*.158);
  });
}
