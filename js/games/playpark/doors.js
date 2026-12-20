import { sprite, shade, wash, oval, box, gem } from './art.js';
import { nextDoor } from './rules.js';
import { clamp, ease } from './layout.js';

export const swing=355;

function arch(g,x,y,d,fill,stroke,w) {
  const r=d*.5, top=y-d*.055;
  g.beginPath();
  g.moveTo(x-r,y+d*.52);
  g.lineTo(x-r,top);
  g.arc(x,top,r,Math.PI,Math.PI*2);
  g.lineTo(x+r,y+d*.52);
  g.closePath();
  g.fillStyle=fill;g.fill();
  if (stroke) { g.lineWidth=w;g.strokeStyle=stroke;g.stroke(); }
}

// Project the wooden leaf about its left jamb. Each strip is taller near
// the approaching knob. A narrow edge remains visible while the door is open.
function hinge(g,img,x,y,d,p) {
  const h=d*1.068, left=x-d*.5;
  if (p===0) {
    g.drawImage(img,left,y-h/2,d,h);
    return;
  }
  const angle=p*Math.PI*.486;
  const depth=Math.sin(angle)*.107;
  const span=Math.cos(angle)*d;
  const strips=p<1 ? 20 : 2;
  const project=u=>span*u/(1-depth*u);
  for (let i=0;i<strips;i++) {
    const a=i/strips,b=(i+1)/strips;
    const ph=h/(1-depth*(a+b)*.5);
    g.drawImage(img,a*img.width,0,img.width/strips,img.height,
      left+project(a),y-ph/2,project(b)-project(a)+.53,ph);
  }
  box(g,left+project(1)-d*.023*p,y-h*.212,d*.031*p,h*.74,d*.015,
    wash(g,y-h*.216,h*.75,'#f5aa41','#8b4217','#c16120'));
}

function windowPicture(g,art,s,i,p) {
  const {x,y,d}=p, paired=s.found.includes(i);
  const bg=paired ? ['#b4e7c2','#fbffde','#fff6be'] : ['#96d8f2','#f0fffa','#ffe3a2'];
  arch(g,x,y,d*.959,wash(g,y-d*.51,d,...bg));
  g.save();g.clip();
  oval(g,x-d*.237,y+d*.422,d*.532,d*.158,'#acd780');
  oval(g,x+d*.326,y+d*.477,d*.703,d*.177,'#8ec47c');
  shade(g,x,y+d*.366,d*.823);
  sprite(g,art,s.items[i],x+d*.012,y+d*.018,d*.769);
  g.restore();
  arch(g,x,y,d*.964,'transparent','#984c22',d*.022);
}

export function doorScene(g,art,L,s,v) {
  const highlight=v.hint ? nextDoor(s) : -1;
  L.doors.forEach((pos,i)=>{
    const {x,y,d}=pos;
    const matched=s.found.includes(i);
    const motion=v.doors[i];
    const progress=motion ? ease(clamp((v.now-motion.at)/swing)) : 1;
    const p=motion && !v.quiet && progress<1 ? (motion.open ? progress : 1-progress) :
      Number(matched || s.open.includes(i) || s.phase==='peek');
    g.save();
    g.shadowColor='#66300975';g.shadowBlur=d*.041;g.shadowOffsetY=d*.039;
    arch(g,x,y,d*1.019,'#89411f','#ad5d20',d*.026);
    g.restore();
    arch(g,x,y,d,matched ? '#30946d' : '#ffcb6a');
    if (p>0) windowPicture(g,art,s,i,pos);
    hinge(g,art.get('door'),x,y,d*.955,p);
    box(g,x-d*.553,y+d*.488,d*1.106,d*.084,d*.035,
      wash(g,y+d*.488,d*.08,'#ffdf8a','#e89840','#ae5e24'),'#9e5325',d*.009);
    if (matched) {
      const cy=y+d*.477;
      oval(g,x,cy,d*.115,d*.115,'#fff8c8');
      oval(g,x,cy,d*.095,d*.095,'#339873');
      g.beginPath();
      g.moveTo(x-d*.048,cy);g.lineTo(x-d*.013,cy+d*.034);g.lineTo(x+d*.05,cy-d*.042);
      g.lineWidth=d*.026;g.lineCap='round';g.strokeStyle='#fff';g.stroke();
    }
    if (highlight===i) {
      arch(g,x,y,d*1.014,'transparent','#fffdd0',d*.029);
      gem(g,x+d*.307,y-d*.03,d*.102);
      gem(g,x-d*.351,y+d*.202,d*.066);
    }
  });
}
