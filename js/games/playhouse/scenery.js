import { rooms } from './art.js';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b-a)*t;
export const ease = t => t*t*(3-2*t);
const TAU = Math.PI * 2;
export function layout(w, h, safe = {}) {
  const bottom = h - (safe.bottom || 0);
  const unit = Math.min(w, bottom);
  const margin = Math.max(safe.left || 0, safe.right || 0);
  const safeTop = safe.top || 0;
  // A shell can briefly collapse during navigation, rotation or an iframe
  // resize. There must be space for the dock and a positive drawing area.
  if (w <= 2*margin || bottom <= safeTop) return null;
  const compact = w / bottom < .88;
  const tab = clamp(Math.min((w-2*margin)/6.35, bottom*.127), 44, 98);
  const bar = bottom - tab*.69 - 6;
  const item = Math.min(unit*.163, (w-2*margin)*.17, 152);
  const row = Math.min(bar - .72*tab - item*.58, bottom*.8);
  const feet = row - item*.8;
  const floor = Math.min(feet - unit*.10, bottom*(compact ? .455 : .58));
  const top = compact ? Math.max(0, floor - w*.649, (safe.top || 0)+20) : -Math.max(0, (w/bottom-1.52)*bottom*.099);
  if (floor <= Math.max(top,0) || w < tab*5 || bar-tab <= safeTop) return null;
  const scene = (floor-top)/.71;
  const boy = Math.min(w*.516, bottom*.392, (feet-top)*.71);
  const xs = compact ? [.134,.378,.622,.866] : [.133,.305,.695,.867];
  const slots = xs.map(f => [margin+(w-2*margin)*f,row]);
  return { w, h, safeTop, bottom, margin, unit, compact, tab, bar, item, row, feet, floor, top, scene,
    boy, slots, baby: boy*.687, y: f => top + scene*f,
    home: { boy: compact ? .321 : .397, baby: compact ? .685 : .608 } };
}
export function oval(g,x,y,rx,ry,c) {
  g.beginPath(); g.ellipse(x,y,rx,ry,0,0,TAU); g.fillStyle = c; g.fill();
}
export function box(g,x,y,w,h,r,c,edge,stroke=1) {
  g.beginPath(); g.roundRect(x,y,w,h,r); g.fillStyle = c; g.fill();
  if (edge) { g.strokeStyle = edge; g.lineWidth = stroke; g.stroke(); }
}
export function heart(g,x,y,r,color) {
  g.save(); g.translate(x,y); g.scale(r,r);
  g.beginPath(); g.moveTo(0,1);
  g.bezierCurveTo(-1.92,-.35,-.68,-1.45,0,-.61);
  g.bezierCurveTo(.68,-1.45,1.92,-.35,0,1);
  g.fillStyle = color; g.fill(); g.restore();
}
export function shadow(g,x,y,r) {
  const ink = g.createRadialGradient(x,y,0,x,y,r);
  ink.addColorStop(0,'#67301175'); ink.addColorStop(.6,'#74371445'); ink.addColorStop(1,'#773a1000');
  g.save(); g.translate(x,y); g.scale(1,.22); g.translate(-x,-y);
  oval(g,x,y,r,r,ink); g.restore();
}
export function star(g,x,y,r,c) {
  g.save(); g.translate(x,y); g.beginPath(); g.moveTo(0,-r);
  for (let i=0;i<4;i++) { g.quadraticCurveTo(r*.09,-r*.09,r,0); g.rotate(Math.PI/2); }
  g.fillStyle=c; g.fill(); g.restore();
}
function rug(g,L,art) {
  const {w,unit,feet,row,compact,item,floor} = L;
  const rx=Math.min(w*.499,unit*.81);
  const bottom=row+item*.56;
  const top=Math.max(floor+unit*.012,Math.min(feet-unit*.105,bottom-rx*.676));
  if (art.rug?.width) g.drawImage(art.rug,w/2-rx,top,rx*2,bottom-top);
}
function valance(g,L,room,night) {
  const {top,w} = L;
  if (top<=0) return;
  const n=Math.ceil(w/48), p=w/n;
  const stripe=night && !room ? ['#446187','#839ab4'] : [['#ed9373','#fff0ce'],['#82bca9','#fff5ce'],['#73baca','#fff6d7'],['#efaa46','#fff3c3']][room];
  for(let i=0;i<n;i++){
    const x=p*i;
    box(g,x-.5,-p,p+1,top+1.38*p,[0,0,p/2,p/2],'#90441440');
    box(g,x-.5,-p,p+1,top+1.28*p,[0,0,p/2,p/2],stripe[i%2]);
    g.fillStyle='#87400a12'; g.fillRect(x,0,p*.12,top);
  }
}
// Re-render this layer on size, room or lighting change only.
export function backdrop(g,art,L,s) {
  const {w,h,top,scene,compact,floor} = L;
  const img=art[s.room===0 && s.night ? 'night' : rooms[s.room]];
  g.fillStyle='#ffe6bb'; g.fillRect(0,0,w,h);
  if (img?.width) {
    const cut=Math.round(img.height*.746), seam=top+scene*cut/img.height;
    g.drawImage(img,0,0,img.width,cut,0,top,w,seam-top+.6);
    g.drawImage(img,0,cut,img.width,img.height-cut,0,seam,w,h-seam);
  }
  if (compact) valance(g,L,s.room,s.night);
  if (s.room!==3) rug(g,L,art);
  if (s.night && s.room===0) {
    const glow=g.createLinearGradient(0,floor,0,h);
    glow.addColorStop(0,'#48376c20'); glow.addColorStop(1,'#37255768');
    g.fillStyle=glow; g.fillRect(0,floor,w,h-floor);
  }
}

const zones = [
  [['lamp',.184,.14,.19,.19],['picture',.12,.304,.19,.15],['window',.5,.32,.4,.37],
    ['train',.099,.515,.115,.128],['build',.212,.515,.113,.126],['book',.099,.64,.115,.113],
    ['music',.21,.64,.113,.113],['nap',.856,.56,.26,.27],['mobile',.855,.29,.21,.2]],
  [['fridge',.12,.41,.217,.56],['window',.49,.2,.35,.168],['bowl',.488,.414,.2,.15],
    ['herbs',.689,.393,.126,.16],['pans',.864,.22,.21,.18],['pot',.881,.377,.18,.124],
    ['oven',.871,.59,.21,.2]],
  [['taps',.125,.445,.204,.151],['mirror',.145,.225,.184,.2],['brush',.222,.38,.085,.107],
    ['shower',.412,.142,.135,.157],['window',.577,.162,.15,.19],['tub',.526,.535,.442,.237],
    ['rack',.872,.333,.173,.29],['towel',.908,.591,.16,.14]],
  [['tree',.217,.129,.352,.16],['bird',.219,.31,.135,.146],['cloud',.563,.17,.19,.18],
    ['drive',.892,.471,.2,.385],['bunny',.15,.659,.175,.21],['butterfly',.71,.50,.135,.16]]
];
export function hotspots(L,s) {
  return zones[s.room].map(([id,x,y,w,h]) => ({id,x:x*L.w,y:L.y(y),w:w*L.w,h:h*L.scene}));
}

export function weather(g,draw,L,s,time) {
  const {w,h,y,unit} = L;
  const yard=s.room===3;
  const night=s.room===0 && s.night;
  const x=[.5,.488,.572,.5][s.room]*w, cy=y([.325,.25,.16,.32][s.room]);
  const rw=[.284,.34,.134,1][s.room]*w, rh=[.314,.222,.195,1][s.room]*L.scene;
  g.save();
  if(!yard) {
    g.beginPath(); g.roundRect(x-rw/2,cy-rh/2,rw,rh,s.room===2?rw/2:rw*.15); g.clip();
  }
  const extent=yard?h:rh, top=yard?0:cy-rh/2;
  if(s.sky===1 || s.sky===3) {
    const snow=s.sky===3;
    g.fillStyle=snow?'#a3d6ff35':'#29457238'; g.fillRect(0,0,w,h);
    for(let i=0;i<(yard?76:26);i++) {
      const py=top+((i*.618+time*(snow?.23:.78))%1)*extent;
      const px=x+rw*(Math.sin(i*38.7)*.52)+Math.sin(i+time*2)*unit*.016;
      const u=unit*(yard?.005:.003);
      oval(g,px,py,u,snow?u:u*3.9,snow?'#ffffffe5':'#d8fbffbf');
    }
  } else if(s.sky===2) {
    g.lineWidth=rw*.018;
    ['#f67669','#ffb653','#ffed86','#8cdb9e','#74c7ed','#ae87ce'].forEach((c,i)=>{
      g.beginPath(); g.ellipse(x,top+extent*.78,rw*(.36-i*.017),extent*(.64-i*.041),0,Math.PI,TAU);
      g.strokeStyle=c; g.stroke();
    });
  } else if(night) {
    for(let i=0;i<9;i++) star(g,x+Math.sin(i*8)*rw*.44,top+(i%4+.58)*rh/4,(3+Math.sin(i+time*2)*2),'#ffffb7');
  }
  g.restore();
  if(yard) draw('weather',w*.563,y(.17),unit*.144);
}

export function garden(g,draw,L,s,time,spin,hop,flutter) {
  const {w,y,unit} = L;
  const apples=[[.125,.16],[.202,.094],[.277,.175],[.352,.09]];
  apples.slice(s.picked).forEach(([px,py],i)=>draw('apple',w*px,y(py),unit*.084,Math.sin(i+time)*.06));
  // Hub and four sails placed over the painted mill.
  g.save(); g.translate(w*.893,y(.437)); g.rotate(time*.33+spin);
  const r=Math.min(unit*.158,w*.107);
  for(let i=0;i<4;i++){
    g.rotate(TAU/4);
    box(g,-r*.037,-r,r*.074,r,r*.03,'#995126');
    box(g,0,-r,r*.23,r*.73,r*.046,'#fff4cb','#ad6737',1.6);
    for(let j=0;j<3;j++) box(g,0,(-.83+j*.19)*r,.23*r,1,0,'#e4ac67');
  }
  oval(g,0,0,r*.118,r*.118,'#a5381c'); oval(g,0,-1,r*.086,r*.086,'#ffce4b'); g.restore();
  shadow(g,.15*w,y(.75),unit*.089);
  draw('bunny',.15*w,y(.75)-unit*.12*hop,unit*.20,0,false,1);
  draw('butterfly',.71*w+Math.sin(time)*unit*.055-flutter*unit*.245,y(.5)+Math.cos(time*1.9)*unit*.03-flutter*unit*.177,unit*.087,Math.sin(time*3)*.18);
}
