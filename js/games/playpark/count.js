import { sprite, shade, box, oval, wash, gem, disc, numeral } from './art.js';
import { clamp, ease, lerp } from './layout.js';

export function wheel(g,x,y,r,spin) {
  g.save();
  g.translate(x,y);g.rotate(spin);
  oval(g,0,0,r,r,'#3b2d37');
  oval(g,0,0,r*.78,r*.78,'#634948');
  oval(g,0,0,r*.633,r*.633,'#ffdf88');
  oval(g,0,0,r*.502,r*.502,'#e85236');
  oval(g,0,0,r*.211,r*.211,'#fff4bf');
  for (let i=0;i<5;i++) {
    oval(g,0,r*.363,r*.064,r*.064,'#ffecc2');
    g.rotate(Math.PI*.4);
  }
  g.restore();
}

// The body grows a second deck when there are more than five passengers.
// Draw seats separately so a passenger is visible through the right window.
function bus(g,art,L,s,distance) {
  const {x,y,d}=L.bin;
  const tall=s.n>5;
  const top=tall ? -.225 : -.186;
  shade(g,x,y+d*.263,d*1.04);
  g.save();g.translate(x,y);g.scale(d,d);
  const gold=wash(g,top,.36,'#fff0a1','#ffca36','#ffad17','#ea7317');
  box(g,-.437,top,.92,.187-top,.062,gold,'#994322',.009);
  box(g,-.435,top-.012,.919,.05,.025,'#ec7042','#a64827',.007);
  box(g,-.408,top-.003,.858,.009,.004,'#ffc070');
  box(g,-.478,.022,.135,.165,.042,'#ffbe2c','#974327',.008);
  box(g,-.414,top+.05,.068,-top-.017,.02,'#487084','#793f2d',.008);
  box(g,-.41,top+.055,.06,-top-.04,.016,'#a2dfec');
  box(g,-.456,.118,.937,.021,.008,'#ad4230');
  for (const p of L.slots) {
    const sx=(p.x-x)/d, sy=(p.y-y)/d;
    const size=Math.min(tall ? .145 : .195,p.d/d);
    const h=tall ? .137 : .164;
    box(g,sx-size/2,sy-h/2,size,h,.022,'#74412c');
    box(g,sx-size/2+.007,sy-h/2+.008,size-.014,h-.017,.019,
      wash(g,sy-h/2,h,'#609ba9','#cdf3ed','#f8f8d9'));
  }
  for (const a of [-.471,.454]) {
    oval(g,a,.082,.022,.027,'#a55020');
    oval(g,a,.08,.017,.022,a<0 ? '#fffbbf' : '#ff4534');
    box(g,a-.033,.154,.081,.042,.017,'#475366','#412d28',.005);
  }
  for (const a of [-.288,.315]) wheel(g,a,.185,.083,-distance/(d*.083));
  g.restore();
  for (let k=0;k<s.landed;k++) {
    const p=L.slots[k];
    const h=d*(tall ? .12 : .149);
    const size=Math.min(h*1.46,p.d*1.115);
    g.save();
    g.beginPath();g.rect(p.x-p.d*.46,p.y-h/2,p.d*.92,h);g.clip();
    sprite(g,art,s.items[s.order[k]],p.x,p.y+size*.139,size);
    g.restore();
  }
}

function container(g,art,L,s,v,won) {
  const {bin:{x,y,d}}=L;
  const orchard=s.theme==='orchard';
  const img=art.get(orchard ? 'basket' : 'nest');
  const h=d*(orchard ? .558 : .474);
  shade(g,x,y+h*.473,d*1.12);
  if (!orchard) sprite(g,art,'sparrow',x+d*.452,y-h*.528,d*.343);
  g.drawImage(img,x-d/2,y-h/2,d,h);
  for (let k=0;k<s.landed;k++) {
    const p=L.slots[k];
    const hatched=!orchard && s.done && (v.quiet || won>420+k*62);
    const hop=hatched && !v.quiet ? Math.sin(Math.PI*clamp((won-420-k*62)/370)) : 0;
    const item=orchard ? 'apple' : hatched ? 'chick' : 'egg';
    const tilt=(k%2 ? .11 : -.1)*(hatched ? .38 : 1);
    sprite(g,art,item,p.x,p.y-p.d*(hop*.28+(hatched ? .186 : 0)),p.d,tilt);
  }
  // Paint the actual rim back over the bottom of the fruit and eggs.
  g.save();
  g.beginPath();
  g.moveTo(x-d*.45,y-h*.303);
  g.quadraticCurveTo(x,y+h*(orchard ? .056 : .207),x+d*.45,y-h*.303);
  g.lineTo(x+d*.45,y+h*.5);g.lineTo(x-d*.45,y+h*.5);g.clip();
  g.drawImage(img,x-d/2,y-h/2,d,h);g.restore();
}

export function countScene(g,art,L,s,v) {
  const won=v.now-v.finish;
  const isBus=s.theme==='bus';
  const travel=s.done && !v.quiet ? (L.w-L.pad)*ease(clamp((won-970)/1010)) : 0;
  g.save();g.translate(-travel,0);
  if (isBus) bus(g,art,L,s,travel);
  else container(g,art,L,s,v,won);
  if (s.done && !v.quiet) {
    const {x,y,d}=L.bin;
    for (let i=0;i<6;i++) {
      const p=clamp((won-i*102)/882);
      gem(g,x+(i%2 ? 1 : -1)*d*(.29+i*.048),y-d*(.116+p*.382),d*.064*Math.sin(Math.PI*p));
    }
  }
  g.restore();
  const first=s.items.findIndex((_,i)=>!s.order.includes(i));
  for (let i=0;i<s.n;i++) {
    const p=L.source[i], k=s.order.indexOf(i);
    if (k!==-1 && k<s.landed) continue;
    if (v.drag?.key==='piece-'+i) continue;
    let {x,y,d}=p;
    const active=k!==-1;
    const t=active ? v.flights[k] : null;
    if (active && !v.quiet) {
      const a=ease(clamp((v.now-t.start)/(t.end-t.start)));
      const to=L.slots[k];
      const start=t.origin || p;
      x=lerp(start.x,to.x,a);
      y=lerp(start.y,to.y,a)-Math.sin(Math.PI*a)*Math.min(d*1.09,L.height*.131);
      d=lerp(d,to.d,a);
    }
    if (!active && s.theme!=='orchard') shade(g,x,y+d*.435,d*.88);
    if (active && v.now<t.start) {
      g.save();g.globalAlpha=.56;
    }
    sprite(g,art,s.items[i],x,y,d,s.theme==='orchard' ? (i%2 ? .136 : -.065) : 0);
    if (active && v.now<t.start) g.restore();
    if (i===first && (v.hint || s.n===1)) {
      gem(g,x+d*.392,y-d*.258,d*.14);
      gem(g,x-d*.388,y+d*.099,d*.089);
    }
  }
  const {x,y,d}=L.num;
  const bounce=v.quiet ? 1 : 1+.124*Math.sin(Math.PI*clamp((v.now-v.last)/334));
  disc(g,x,y,d*bounce,s.landed>0);
  numeral(g,x,y,s.landed,d*.625*bounce,s.landed===0 ? '#b48856' : '#75401d');
  const r=L.range;
  box(g,r.x-25,r.y-19,50,38,18,'#fff9e6','#cc9855',2);
  numeral(g,r.x,r.y,'1–'+v.limit,16);
  if (v.drag) {
    const i=Number(v.drag.key.split('-')[1]);
    sprite(g,art,s.items[i],v.drag.x,v.drag.y,L.source[i].d);
  }
}
