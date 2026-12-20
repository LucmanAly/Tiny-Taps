import { animalArt } from '../../data/animal-art.js';
import { badges, themes, fruit, toys } from './rules.js';

const frames=new Map();
[...fruit,'egg','chick','star','heart'].forEach((id,i)=>frames.set(id,['fruit',i]));
toys.forEach((id,i)=>frames.set(id,['toys',i]));
export const files=['fruit','toys','door','wall','tree','meadow','rail','basket','nest'];
const path=name=>'assets/playpark/'+name+'.webp';

export function icon(id) {
  const [sheet,i]=frames.get(id)||[id,0];
  const box=frames.has(id) ? (i%4)*320+' '+Math.floor(i/4)*320+' 320 320' : '0 0 320 320';
  const w=frames.has(id) ? 1280 : 320;
  const h=sheet==='fruit' ? 960 : sheet==='toys' ? 640 : 320;
  return '<svg viewBox="'+box+'" xmlns="http://www.w3.org/2000/svg"><image href="'+
    path(sheet)+'" width="'+w+'" height="'+h+'"/></svg>';
}

const scenery=s=>({counting:'meadow',memory:'wall',pattern:'rail'})[s.mode];
function asset(id) {
  if (frames.has(id)) return path(frames.get(id)[0]);
  if (files.includes(id)) return path(id);
  return animalArt(id);
}

export function resources(s) {
  const list=[scenery(s), 'star', ...s.items, ...themes[s.mode].map(t=>badges[t])];
  if (s.mode==='pattern') list.push('train',...s.choices);
  if (s.mode==='memory') list.push('door');
  if (s.theme==='orchard') list.push('tree','basket');
  if (s.theme==='nest') list.push('nest','chick','sparrow');
  return [...new Set(list.map(asset))];
}

// Start a memory peek only after all its pictures can actually be seen.
// On a failed request offer a retry instead of hiding invisible pictures.
export function createArt() {
  const cache=new Map();
  function fetchImage(src) {
    if (cache.has(src)) return cache.get(src).ready;
    const img=new Image();
    const ready=new Promise((resolve,reject)=>{
      img.onload=resolve;
      img.onerror=()=>{cache.delete(src);reject(new Error(src));};
      img.src=src;
    });
    cache.set(src,{img,ready});
    return ready;
  }
  return {
    prepare:s=>Promise.all(resources(s).map(fetchImage)),
    get:id=>cache.get(asset(id)).img,
    clear:()=>cache.clear(),
  };
}

export function sprite(g,art,id,x,y,d,angle=0) {
  const img=art.get(id), frame=frames.get(id);
  if (d<=0) return;
  g.save();
  g.translate(x,y);
  if (angle) g.rotate(angle);
  if (frame) {
    const i=frame[1];
    g.drawImage(img,(i%4)*320,Math.floor(i/4)*320,320,320,-d/2,-d/2,d,d);
  } else g.drawImage(img,-d/2,-d/2,d,d);
  g.restore();
}

export function oval(g,x,y,rx,ry,color) {
  g.beginPath();
  g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  g.fillStyle=color;
  g.fill();
}

export function box(g,x,y,w,h,r,fill,edge,line) {
  const k=Math.min(w/2,h/2,r);
  g.beginPath();
  g.moveTo(x+k,y);
  g.arcTo(x+w,y,x+w,y+h,k);
  g.arcTo(x+w,y+h,x,y+h,k);
  g.arcTo(x,y+h,x,y,k);
  g.arcTo(x,y,x+w,y,k);
  g.closePath();
  g.fillStyle=fill;
  g.fill();
  if (edge) { g.strokeStyle=edge;g.lineWidth=line;g.stroke(); }
}

export function wash(g,y,h,...colors) {
  const c=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((v,i)=>c.addColorStop(i/(colors.length-1),v));
  return c;
}

export function shade(g,x,y,w) {
  g.save();g.translate(x,y);g.scale(1,.186);
  const grad=g.createRadialGradient(0,0,0,0,0,w*.5);
  grad.addColorStop(0,'#51310999');
  grad.addColorStop(.69,'#70431148');
  grad.addColorStop(1,'#62380900');
  oval(g,0,0,w*.5,w*.5,grad);
  g.restore();
}

export function gem(g,x,y,r) {
  g.save();g.translate(x,y);
  g.beginPath();g.moveTo(0,-r);
  for (let i=0;i<4;i++) {
    g.quadraticCurveTo(r*.1,-r*.14,r,0);
    g.rotate(Math.PI*.5);
  }
  g.fillStyle='#fffcd1';g.shadowColor='#ffbd21';g.shadowBlur=r*.45;g.fill();
  g.restore();
}

export function disc(g,x,y,d,lit=false) {
  const r=d/2;
  oval(g,x,y+d*.043,r,r,'#934b21');
  oval(g,x,y,r,r,lit?'#ffaf28':'#e4a058');
  oval(g,x,y,r*.919,r*.919,'#fffdf0');
  oval(g,x,y,r*.799,r*.799,lit?'#ffe493':'#fff3d1');
}

export function numeral(g,x,y,value,size,ink='#874622') {
  g.font='800 '+size+'px ParkRound, ui-rounded, system-ui, sans-serif';
  g.textAlign='center';
  g.textBaseline='middle';
  g.fillStyle=ink;
  g.fillText(String(value),x,y+size*.033);
}

export function sceneryLayer(g,art,L,s) {
  const img=art.get(scenery(s));
  // Retain the horizon through rotations. Crop side scenery on narrow phones.
  const {w,h}=L;
  const width=Math.max(w,Math.min(w*1.97,h*img.width/img.height));
  // Raise the horizon behind the road and nest on a tall screen so
  // that their bases sit on the meadow at any aspect ratio.
  const crop=!L.wide && ['bus','nest'].includes(s.theme) ? .328 : 0;
  g.drawImage(img,0,img.height*crop,img.width,img.height*(1-crop),(w-width)/2,0,width,h);
  if (L.tree) {
    const {x,y,width:tw,height:th}=L.tree;
    shade(g,x,y+th*.455,tw*.9);
    g.drawImage(art.get('tree'),x-tw/2,y-th/2,tw,th);
  }
}

export function themeBar(g,art,L,s) {
  const d=L.tabs[0].d, y=L.tabs[0].y, w=d*3.33;
  box(g,L.cx-w/2,y-d*.545,w,d*1.164,d*.55,'#995126');
  box(g,L.cx-w/2,y-d*.571,w,d*1.13,d*.55,'#fffce9','#e1ab61',d*.037);
  for (const t of L.tabs) {
    const active=t.id===s.theme;
    if (active) {
      oval(g,t.x,y,d*.484,d*.484,'#ffd164');
      oval(g,t.x,y,d*.417,d*.417,'#ffe69e');
    }
    sprite(g,art,t.picture,t.x,y,d*(active ? .815 : .693));
  }
}
