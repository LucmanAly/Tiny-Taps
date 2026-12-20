import { clamp,ease,lerp } from './layout.js';
import { box, oval, wash, sprite, disc, gem, shade } from './art.js';
import { wheel } from './count.js';

export const beat=510;
export const tone=(s,id)=>[0,2,4][[...new Set(s.unit)].indexOf(id)];

function rails(g,L) {
  const {step:d,track:y,w}=L;
  g.fillStyle='#4c411b66';g.fillRect(0,y+d*.049,w,d*.07);
  for(let x=-d*.2;x<w;x+=d*.317) {
    box(g,x,y-d*.027,d*.19,d*.158,d*.023,'#704229');
    box(g,x,y-d*.02,d*.19,d*.122,d*.021,'#b56b31');
    oval(g,x+d*.094,y+d*.074,d*.024,d*.017,'#75432b');
  }
  g.fillStyle=wash(g,y,d*.072,'#f4ead3','#936856','#593735');
  g.fillRect(0,y,w,Math.max(4,d*.072));
}

function car(g,art,x,y,d,id,lit,spin,skip) {
  const blank=!id;
  g.save();g.translate(x,y);g.scale(d,d);
  shade(g,0,0,1);
  // Painted carriage and rim form a bright, steady frame for the cargo.
  box(g,-.446,-1.126,.892,.93,.19,lit?'#ffb329':'#884125');
  box(g,-.426,-1.11,.852,.891,.168,blank?'#fffdf3':'#ffcc6a');
  box(g,-.38,-1.065,.76,.812,.132,lit ? '#fff3a2' : '#fff8df');
  if (blank) {
    g.setLineDash([.062,.05]);
    box(g,-.37,-1.037,.74,.756,.136,'#fffef1','#bc7432',.036);
    g.setLineDash([]);
    g.lineCap='round';g.strokeStyle='#95512c';g.lineWidth=.085;
    g.beginPath();g.moveTo(-.136,-.783);
    g.bezierCurveTo(-.137,-.972,.164,-.968,.143,-.781);
    g.bezierCurveTo(.14,-.695,0,-.681,0,-.587);
    g.stroke();oval(g,0,-.456,.049,.049,'#95512c');
  } else if (!skip) {
    sprite(g,art,id,0,-.671,lit ? .811 : .723);
  }
  box(g,-.447,-.38,.894,.208,.052,
    wash(g,-.391,.213,'#72d9c5','#239e9e','#156c77'),'#5e3b2c',.02);
  box(g,-.46,-.402,.92,.06,.022,'#ffe083','#ae5328',.014);
  for(const a of [-.282,.282]) wheel(g,a,-.129,.129,spin);
  if (lit) {
    gem(g,-.35,-1.035,.101);
    gem(g,.375,-.502,.081);
  }
  g.restore();
}

function steam(g,L,age) {
  const {engine:e,step:d}=L;
  for(let i=0;i<5;i++) {
    const t=(age/1720+i*.2)%1;
    g.globalAlpha=.835*(1-t);
    const x=e.x+d*(-.298+t*.77), y=e.y-d*(.47+t*.702);
    const r=d*(.054+t*.123);
    oval(g,x,y,r,r*.87,'#fffdf0');
    oval(g,x+r*.79,y-r*.17,r*.74,r*.672,'#fffdf0');
  }
  g.globalAlpha=1;
}

export function trainScene(g,art,L,s,v) {
  const {step:d,track:y,engine:e,cars,choices}=L;
  const age=v.now-v.finish;
  const shift=s.done && !v.quiet ? (L.w+2*d)*ease(clamp((age-1150)/1410)) : 0;
  const flying=s.done && !v.quiet && age<479;
  const playing=v.now-v.replay;
  const here=playing>=0 && !s.done ? Math.floor(playing/beat) : -1;
  // A large echo of each picture makes a replay legible even when a
  // six-carriage train must fit across a narrow phone.
  if (d<L.height*.171 && here>=0 && here<s.items.length) {
    const size=Math.min(L.W*.258,L.height*.19);
    const x=clamp(cars[here].x,L.pad+size*.61,L.w-L.pad-size*.61);
    const y=L.track-d*1.29-size*.57;
    disc(g,x,y,size,true);
    sprite(g,art,s.items[here],x,y,size*.774);
  }
  rails(g,L);
  g.save();g.translate(-shift,0);
  if (!v.quiet) steam(g,L,s.done ? age : here>=0 && here<s.items.length ? playing : 0);
  box(g,e.x,y-d*.213,d*(cars.length+.194),d*.066,d*.025,'#5d3737');
  shade(g,e.x,y,d*1.36);
  sprite(g,art,'train',e.x,y-d*.539,e.d);
  if (v.hint && !s.done) gem(g,e.x+.235*d,y-.643*d,d*.098);
  for(let i=0;i<cars.length;i++) {
    const last=i===s.items.length;
    const lit=i===here || (s.done && last && !flying);
    const rise=i===here && !v.quiet ? Math.sin(Math.PI*(playing%beat)/beat)*d*.121 : 0;
    car(g,art,cars[i].x,y-rise,d,last && s.done ? s.answer : s.items[i],
      lit,-shift/(.129*d),last && flying);
  }
  g.restore();
  for (let i=0;i<choices.length;i++) {
    const {x,y,d:size}=choices[i];
    const id=s.choices[i], answer=id===s.answer, selected=answer && v.hint;
    const wrong=v.miss===i && !v.quiet ? Math.sin(4*Math.PI*clamp((v.now-v.last)/411))*size*.046 : 0;
    if (s.done && !v.quiet) g.globalAlpha=1-clamp((age-280)/345);
    shade(g,x,y+size*.531,size*1.178);
    disc(g,x,y,size,selected);
    if (!(s.done && answer) && v.drag?.key!=='pick-'+i) sprite(g,art,id,x+wrong,y,size*.733);
    if (selected && !s.done) gem(g,x+size*.327,y-size*.316,size*.12);
    g.globalAlpha=1;
  }
  if (flying) {
    const a=ease(clamp(age/479));
    const start=v.origin || choices[s.choices.indexOf(s.answer)], end=cars.at(-1);
    sprite(g,art,s.answer,lerp(start.x,end.x,a),lerp(start.y,end.y,a)-Math.sin(Math.PI*a)*d*.4,
      lerp(choices[0].d*.733,d*.718,a));
  }
  if (v.drag) {
    const i=Number(v.drag.key.split('-')[1]);
    sprite(g,art,s.choices[i],v.drag.x,v.drag.y,choices[i].d*.779);
  }
}
