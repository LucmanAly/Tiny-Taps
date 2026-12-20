import { animalArt } from '../../data/animal-art.js';
import { clamp } from './layout.js';

const root = 'assets/care/';
export const files = ['cafe','bath','cafe-tall','bath-tall','board','tub','props','bites'];
const frames = {};
function sheet(name, ids) {
  ids.split(' ').forEach((id,i) => { frames[id]=[name,(i%4)*256,Math.floor(i/4)*256]; });
}
sheet('props', 'bone carrot grass banana corn honey flower leaves lettuce soap shower towel sponge duck plate lid');
sheet('bites', 'cut-bone cut-carrot cut-grass cut-banana cut-corn cut-honey cut-flower cut-leaves cut-lettuce cut-fish jug heart');

// A café order uses the cooked fillet. The living goldfish is a bath guest.
frames.fish = frames['cut-fish'];

export function icon(id) {
  const [name,x,y]=frames[id];
  return '<svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">'+
    '<image href="'+root+name+'.webp" x="-'+x+'" y="-'+y+'" width="1024" height="1024"/></svg>';
}

export function loadArt(redraw) {
  const images = {};
  function request(id, url) {
    if (images[id]) return images[id];
    const img = new Image();
    images[id]=img;
    img.onload=redraw;
    img.src=url;
    return img;
  }
  return {
    item: id => request(id,root+id+'.webp'),
    animal: id => request('animal:'+id,animalArt(id)),
    release() { for (const img of Object.values(images)) img.onload=null; }
  };
}

export function sprite(g,art,id,x,y,size,angle=0) {
  if (size <= 0) return;
  const [name,sx,sy] = frames[id] || [];
  const img = name ? art.item(name) : art.animal(id);
  if (!img.width) return;
  g.save();
  g.translate(x,y);
  g.rotate(angle);
  g.drawImage(img,sx||0,sy||0,name?256:img.width,name?256:img.height,-size/2,-size/2,size,size);
  g.restore();
}
export function oval(g,x,y,w,h,color) {
  g.beginPath();
  g.ellipse(x,y,w,h,0,0,2*Math.PI);
  g.fillStyle=color;
  g.fill();
}
export function shadow(g,x,y,r) {
  g.save();
  g.translate(x,y);
  g.scale(1,.22);
  const c=g.createRadialGradient(0,0,0,0,0,r);
  c.addColorStop(0,'#6c2b14a6');
  c.addColorStop(.68,'#82421545');
  c.addColorStop(1,'#70330a00');
  oval(g,0,0,r,r,c);
  g.restore();
}
export function spark(g,x,y,r) {
  g.save();
  g.translate(x,y);
  g.beginPath(); g.moveTo(0,-r);
  for(let j=0;j<4;j++) {
    g.quadraticCurveTo(r*.12,-r*.16,r,0);
    g.rotate(Math.PI/2);
  }
  g.shadowBlur=r*.6; g.shadowColor='#ffad23';
  g.fillStyle='#fffbd0'; g.fill();
  g.restore();
}
export function bubble(g,x,y,r) {
  const paint=g.createLinearGradient(x-r,y-r,x+r,y+r);
  paint.addColorStop(0,'#ffffffe0');
  paint.addColorStop(.36,'#b5fff875');
  paint.addColorStop(.7,'#72bff5a0');
  paint.addColorStop(1,'#ffd5ef');
  oval(g,x,y,r,r,paint);
  g.lineWidth=r*.068; g.strokeStyle='#fffefa'; g.stroke();
  oval(g,x-r*.37,y-r*.46,r*.25,r*.166,'#fffffff5');
  oval(g,x+r*.47,y+r*.48,r*.093,r*.09,'#fffbe2');
}

export function backdrop(g,art,L) {
  const { w,h,feed,tall,table }=L;
  const name=feed?'cafe':'bath';
  const img=art.item(name+(tall?'-tall':''));
  g.fillStyle=feed?'#fff1c8':'#c2e6ee';
  g.fillRect(0,0,w,h);
  if (!img.width) return;
  const cut=Math.round(img.height*(tall ? (feed ? .626 : .663) : (feed ? .659 : .72)));
  const seam=feed?table:L.tubY+L.tubH*.76;
  // Anchor the tabletop to the paws, and extend the floor into safe areas.
  const width=Math.max(w, Math.min(w*1.34,seam*img.width/cut));
  const left=(w-width)/2;
  g.drawImage(img,0,0,img.width,cut,left,0,width,seam+.7);
  g.drawImage(img,0,cut,img.width,img.height-cut,left,seam,width,h-seam);
}

// A distinct hinged lower lip and the tongue move under each snack.
// The rest of the original storybook cutout stays rigid.
export function guest(g,art,L,s,t,quiet) {
  const { ax,ay,scale,anchors,feed,rim }=L;
  const img=art.animal(s.id);
  if (!img.width) return;
  const chewing=t?.kind==='chew';
  const bite=chewing ? clamp((t.p-.32)/.68,0,1) : 0;
  const joy=t?.kind==='joy';
  const lift=quiet ? 0 : joy ? Math.sin(Math.PI*t.p)*scale*.083
    : chewing ? Math.abs(Math.sin(bite*Math.PI*2))*scale*.015 : 0;
  const offset=feed && !quiet && t?.kind==='arrive' ? Math.pow(1-t.p,3)*scale*.22 : 0;
  g.save();
  if (!feed) {
    g.beginPath(); g.rect(0,0,L.w,rim+1); g.clip();
  } else shadow(g,ax,rim+scale*.009,scale*.39);
  g.translate(offset,-lift);
  if (feed && !quiet && t?.kind==='arrive') g.globalAlpha=.15+.85*t.p;
  g.drawImage(img,ax-scale*.5,ay,scale,scale);
  if (chewing && !quiet) {
    const [x,y,r]=anchors[0];
    const open=Math.abs(Math.sin(bite*Math.PI*2));
    if (open>.04) {
      g.save();
      g.translate(x+r,y);
      g.rotate(-open*.31);
      oval(g,-r,r*.08,r*1.01,r*(.1+.54*open),'#612319');
      oval(g,-r*1.07,r*.39*open,r*.597,r*.23*open,'#ed8d7e');
      g.beginPath();
      g.arc(-r,r*.1,r*1.16,.19,Math.PI-.22);
      g.clip();
      g.drawImage(img,ax-scale*.5-x-r,ay-y,scale,scale);
      g.restore();
    }
  }
  g.restore();
}

export function thought(g,art,L,what,pulse) {
  const { qx:x,qy:y,ax,ay,scale,cue }=L;
  const r=cue*.465*(1+.046*pulse);
  const angle=Math.atan2(ay+scale*.39-y,ax-scale*.11-x);
  const edge=pulse?'#ed9938':'#db9851';
  g.save();
  g.shadowColor='#70442a41';g.shadowBlur=r*.083;g.shadowOffsetY=r*.07;
  for (const k of [1.67,1.32]) {
    const d=(k>1.5 ? .10 : .166)*r;
    oval(g,x+Math.cos(angle)*r*k,y+Math.sin(angle)*r*k,d,d,'#fffef2');
  }
  oval(g,x,y,r*1.14,r,'#fffdf0');
  g.shadowOffsetY=0;g.shadowBlur=0;
  g.lineWidth=Math.max(2,r*.046);g.strokeStyle=edge;g.stroke();
  oval(g,x,y,r*.99,r*.866,'#fff5d9');
  sprite(g,art,what,x,y,r*1.52);
  g.restore();
}
