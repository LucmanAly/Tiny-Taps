import { tools } from './model.js';
import { sprite, guest, thought, shadow, oval, bubble, spark } from './art.js';
import { ease, clamp, lerp } from './layout.js';

const pi = Math.PI;
const segment = (t,a,b) => clamp((t-a)/(b-a),0,1);

function cafe(g,art,L,s,view) {
  const { size:d, board, row, cx, place, anchors }=L;
  const { fx,drag,hint,quiet }=view;
  const kind=fx?.kind, p=fx?.p ?? 0;
  const order=s.order, bite='cut-'+order;
  const bounce=quiet ? 0 : Math.sin(p*pi);
  if (s.phase==='choose') {
    s.choices.forEach((id,i) => {
      const x=place(i,s.choices.length);
      const selected=hint && id===order;
      const lift=selected && !quiet ? d*.092 : 0;
      shadow(g,x,row+d*.322,d*.58);
      if (selected) {
        oval(g,x,row+d*.14,d*.56,d*.265,'#ffdc65');
        spark(g,x+d*.365,row-d*.374,d*.112);
      }
      sprite(g,art,'plate',x,row+d*.147,d*1.052);
      if (drag?.id!==id) {
        const dx=kind==='retry' && fx.key===id && !quiet ? Math.sin(p*pi*3)*d*.083 : 0;
        sprite(g,art,id,x+dx,row-d*.062-lift,d*.764);
      }
    });
  } else {
    const img=art.item('board');
    const bh=Math.min(board/3,d*1.2);
    shadow(g,cx,row+bh*.408,board*.535);
    if (img.width) g.drawImage(img,cx-board/2,row-bh*.5,board,bh);
    if (s.phase==='prepare') {
      if (drag?.id!=='board') {
        const t=kind==='choose' && !quiet ? ease(p) : 1;
        const x=lerp(fx?.from[0] ?? cx,cx,t);
        const y=lerp(fx?.from[1] ?? row,row-d*.095,t)-Math.sin(pi*t)*d*.58;
        shadow(g,cx,row+d*.244,d*.464);
        sprite(g,art,order,x,y,d*.911);
      }
      if (hint || kind!=='choose') spark(g,cx+d*.42,row-d*.295,d*(hint ? .119 : .081));
    } else {
      const prep=kind==='prepare';
      // Turn the selected ingredient into three distinct, movable helpings.
      const t=prep && !quiet ? ease(segment(p,.32,.88)) : 1;
      if (prep) {
        if (p<.54) sprite(g,art,order,cx,row-d*.07,d*.9*(1-t));
        if (['carrot','lettuce','grass','leaves','corn','flower'].includes(order)) {
          const x=cx+d*.51, y=row-d*.886;
          sprite(g,art,'jug',x,y,d*.709,quiet?-.55:-.82*bounce);
          for (let i=0;i<9;i++) {
            const v=(i/9+p*2)%1;
            oval(g,x-d*(.338+v*.15),y+d*(.062+v*.676),d*.035,d*.061,'#66c9ee');
          }
        } else {
          sprite(g,art,'lid',cx,row-d*(.205+.6*bounce),d*1.23*(1-p),quiet?0:-p*.28);
        }
      }
      for (const i of s.bites) {
        const x=cx+(i-1)*board*.239*t;
        const y=row-d*(.066+Math.sin(pi*t)*.47);
        if (drag?.id==='bite'+i) continue;
        shadow(g,x,row+d*.172,d*.328);
        sprite(g,art,bite,x,y,d*.575*t,(i-1)*.118);
        if (hint) spark(g,x+d*.236,y-d*.22,d*.074);
      }
      if (kind==='chew') {
        const t=quiet ? 1 : ease(segment(p,0,.48));
        const [x,y]=anchors[0];
        const r=d*.55*(1-segment(p,.26,.645));
        sprite(g,art,bite,lerp(fx.from[0],x,t),lerp(fx.from[1],y,t)-Math.sin(pi*t)*d*.584,r);
        if (!quiet && p>.43 && p<.925) {
          const v=segment(p,.43,.925);
          for(let i=-2;i<=2;i++) {
            const dx=i*d*.158*v, dy=d*(v*v*.6-(.6-.093*Math.abs(i))*v);
            oval(g,x+dx,y+dy,d*.03*(1-v),d*.034*(1-v),'#f8bf53');
          }
        }
      }
    }
  }
  if (drag) {
    const id=drag.id.startsWith('bite') ? bite : drag.id==='board' ? order : drag.id;
    sprite(g,art,id,drag.x,drag.y-d*.136,d*(id===bite ? .64 : .829));
  }
}

function mud(g,x,y,r,i) {
  g.save();
  g.translate(x,y);g.rotate(i*1.8);
  const patch=g.createRadialGradient(-r*.46,-r*.51,0,0,0,r*1.1);
  patch.addColorStop(0,'#ae754a');
  patch.addColorStop(1,'#73422c');
  oval(g,0,0,r*.877,r*.711,patch);
  for (let j=0;j<6;j++) {
    const a=j*pi/3;
    const k=r*(.287+.137*Math.cos(j*4+i));
    oval(g,Math.cos(a)*r*.77,Math.sin(a)*r*.644,k,k,patch);
  }
  oval(g,r*.684,-r*1.145,r*.153,r*.178,patch);
  oval(g,-r*1.164,r*.553,r*.133,r*.124,patch);
  oval(g,-r*.28,-r*.4,r*.24,r*.101,'#efb98796');
  g.restore();
}

function foam(g,x,y,r) {
  for(let i=0;i<5;i++) {
    const a=i*2*pi/5;
    oval(g,x+r*.629*Math.cos(a),y+r*.43*Math.sin(a),r*.49,r*.49,'#e3faff');
  }
  oval(g,x,y-r*.1,r*.69,r*.659,'#fffff7');
  bubble(g,x+r*.35,y-r*.379,r*.494);
  bubble(g,x-r*.59,y+r*.119,r*.317);
}

function droplets(g,x,y,r) {
  g.save(); g.translate(x,y); g.scale(r,r);
  g.beginPath();g.moveTo(0,-1.2);
  g.bezierCurveTo(.26,-.71,.73,-.18,.73,.254);
  g.arc(0,.254,.73,0,pi);
  g.quadraticCurveTo(-.73,-.2,0,-1.2);
  g.fillStyle='#60cef1';g.fill();g.lineWidth=.091;g.strokeStyle='#edffff';g.stroke();
  oval(g,-.285,.12,.136,.22,'white');g.restore();
}

function bath(g,art,L,s,view) {
  const {cx,tubW:w,tubH:h,tubY:y,water,anchors,scale,size:d,row,place}=L;
  const {fx,quiet,drag,hint}=view;
  const p=fx?.p || 0, kind=fx?.kind;
  const shake=quiet ? 0 : Math.sin(p*pi*4);
  shadow(g,cx,y+h*.96,w*.489);
  const tub=art.item('tub');
  if (tub.width) g.drawImage(tub,cx-w/2,y,w,h);
  guest(g,art,L,s,fx,quiet);
  // A bank of suds hides the waterline where the body enters the bath.
  for(let i=0;i<8;i++) foam(g,cx+(i-3.5)*w*.069,water+w*.006,w*(.043+.01*Math.sin(i*8)));
  g.save();
  g.beginPath();g.rect(0,0,L.w,water);g.clip();
  for (const i of [1,2,3]) {
    const [x,cy,r]=anchors[i];
    if (s.muddy.includes(i)) mud(g,x,cy,r,i);
    else if (s.phase==='soap'||s.phase==='shower'||(kind==='shower' && p<.54)) foam(g,x,cy,r*1.073);
    else if(s.wet.includes(i)) droplets(g,x,cy,r*.594);
    else if (!quiet && (kind==='joy'||kind==='towel')) spark(g,x,cy,r*(.55+.221*shake));
  }
  g.restore();
  const duckY=water-w*.05-(kind==='duck' && !quiet ? Math.sin(pi*p)*w*.088 : 0);
  sprite(g,art,'duck',cx+w*.343,duckY,w*.134,kind==='duck'?shake*.17:0);
  for(let i=0;i<3;i++) {
    const id=tools[i], x=place(i);
    const active=id===s.phase;
    const complete=s.phase==='done' || i<tools.indexOf(s.phase);
    const r=d*.464;
    shadow(g,x,row+r*.907,r*1.1);
    oval(g,x,row+d*.04,r,r,'#b87143');
    oval(g,x,row,r,r,active?'#ffb523':'#f8e2b9');
    oval(g,x,row,r*.914,r*.914,'#fffcef');
    oval(g,x,row,r*.805,r*.805,active?'#ffe799':'#d5f0eb');
    const lift=active && hint && !quiet ? d*.086:0;
    if (drag?.id!==id) sprite(g,art,id,x,row-lift,d*.716);
    if (active) {
      spark(g,x+r*.718,row-r*.705,d*.127);
      spark(g,x-r*.769,row+r*.49,d*.085);
    }
    if (complete) {
      const a=x+r*.71,b=row+r*.657;
      oval(g,a,b,r*.315,r*.315,'#389b83');
      g.beginPath();g.moveTo(a-r*.146,b);g.lineTo(a-r*.036,b+r*.104);g.lineTo(a+r*.14,b-r*.111);
      g.lineWidth=r*.088;g.lineCap='round';g.strokeStyle='white';g.stroke();
    }
  }
  if (kind==='shower') {
    const x=L.ax+scale*(.173+shake*.188), sy=L.ay+scale*.12;
    for(let i=0;i<22;i++) {
      const t=(i*.608+p*2.6)%1;
      oval(g,x-scale*(.092+(i%6)*.022+t*.209),sy+scale*(.03+t*.696),
        scale*.009,scale*.023,'#74d7ffe6');
    }
    sprite(g,art,'shower',x,sy,d*.959);
  }
  if (!drag && (kind==='towel'||kind==='soap')) {
    const [x,cy]=anchors[fx.spot];
    sprite(g,art,kind==='soap'?'sponge':'towel',x+shake*d*.174,cy,d*.61,shake*.21);
  }
  if (drag) sprite(g,art,drag.id==='soap'?'sponge':drag.id,drag.x,drag.y,d*.755);
}

export function paint(g,art,L,s,view) {
  const {fx,hint,quiet}=view;
  if (L.feed) {
    guest(g,art,L,s,fx,quiet);
    cafe(g,art,L,s,view);
  } else bath(g,art,L,s,view);
  const happy=s.phase==='done' && fx?.kind==='joy';
  const item=happy ? 'heart' : L.feed ? (s.phase==='serve'||s.phase==='done'?'cut-':'')+s.order
    : fx?.kind==='shower'?'shower':s.phase==='done'?'towel':s.phase;
  thought(g,art,L,item,hint);
  if (happy && !quiet) {
    for(let i=0;i<4;i++) {
      const x=L.ax+(i%2?1:-1)*L.scale*(.359+i*.044);
      const y=L.rim-L.scale*(.115+i*.07+fx.p*.453);
      sprite(g,art,'heart',x,y,L.size*.292*Math.sin(pi*fx.p),i%2?.19:-.2);
    }
  }
}
