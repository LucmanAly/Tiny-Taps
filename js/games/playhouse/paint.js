import { painter, signs, names } from './art.js';
import { toys, wish, label, moments, ingredients } from './model.js';
import { clamp, ease, lerp, oval, box, shadow, heart, star, weather, garden, hotspots } from './scenery.js';

const pi = Math.PI;
const mix = (a,b,t) => lerp(a,b,ease(clamp(t,0,1)));
const byTime = (a,b,t) => clamp((t-a)/(b-a),0,1);

function dock(g,draw,L,s,add,glow) {
  const {w,bar,tab} = L;
  const length=tab*5.9, x=(w-length)/2, y=bar-tab*.597;
  g.save();
  g.shadowBlur=tab*.17; g.shadowColor='#7e341e56'; g.shadowOffsetY=tab*.08;
  box(g,x,y+tab*.055,length,tab*1.2,tab*.6,'#c5814c');
  g.restore();
  box(g,x,y,length,tab*1.2,tab*.6,'#ffe6b4','#ac603b',1.8);
  box(g,x+3,y+2,length-6,tab*1.1,tab*.55,'#fff6dc','#fffaec',2);
  signs.forEach((key,i)=>{
    const active=s.album ? i===4 : i===s.room;
    const cx=w/2+(i-2)*tab*1.128, cy=bar-(active?tab*.092:0), r=tab*(active?.565:.458);
    const c=['#50ae9d','#ef8951','#63b4db','#91bf56','#e97576'][i];
    oval(g,cx,cy+3,r,r,active?'#b27440':'#d7ac72');
    oval(g,cx,cy,r,r,active?c:'#f6dfb2');
    oval(g,cx,cy,r*.934,r*.934,active?'#ffec9d':'#fffaf0');
    if(active) oval(g,cx,cy,r*.83,r*.83,'#ffd377');
    draw(key,cx,cy,tab*(active?.85:.7));
    if(i===4 && glow) heart(g,cx+tab*.3,cy-tab*.29,tab*.167,'#f04a62');
    add('tab'+i,cx,cy,tab*1.09,tab*1.1,{name:names[i],active});
  });
}

function album(g,draw,L,s,add) {
  const {w,h,bar,tab} = L;
  g.fillStyle='#31233494'; g.fillRect(0,0,w,h);
  const cols=L.compact?2:4, rows=8/cols;
  const cell=Math.min((w-L.margin*2)/(cols+.55),(bar-tab*.87-L.safeTop-24)/(rows+.42),200);
  const cx=w*.5, cy=(bar-tab*.8+L.safeTop)*.51, x=cx-cell*cols/2, y=cy-cell*rows/2;
  for(const [pad,color] of [[.174,'#ac523a'],[.145,'#ed9872'],[.09,'#fff1cb']]) {
    box(g,x-cell*pad,y-cell*pad,(cols+pad*2)*cell,(rows+pad*2)*cell,cell*.134,color);
  }
  box(g,cx-2,y,4,rows*cell,2,'#e5bd83');
  moments.forEach(([id,,item,name],i)=>{
    const px=x+(i%cols+.5)*cell, py=y+(Math.floor(i/cols)+.5)*cell, earned=s.saved.has(id);
    g.save(); g.translate(px,py); g.rotate((i%2?1:-1)*.04); g.scale(cell,cell);
    box(g,-.43,-.43,.86,.885,.084,'#fffdf4','#dfba83',.014);
    box(g,-.381,-.386,.762,.68,.047,earned?['#b6e0cd','#ffdbb5','#b5deef','#ddd2ee'][i%4]:'#f4e6ca');
    if(earned){
      if(id==='hug') draw('kneel',-.113,.23,.54,0,false,1);
      else if(id!=='peekaboo') draw(id==='sleep'?'sleep':i>3?'wave':'sit',-.129,.222,.51,0,false,1);
      draw(item,id==='peekaboo'?0:.13,id==='sleep'?-.196:.014,id==='peekaboo'?.53:id==='sleep'?.31:.398);
    } else {
      g.globalAlpha=.57; draw(item,0,-.04,.443); g.globalAlpha=1;
    }
    heart(g,0,.364,.062,earned?'#ef6260':'#e5cdab'); g.restore();
    add('memory'+i,px,py,cell*.94,cell*.94,{name: name + (earned?' • collected':'')});
  });
}

function bubble(g,x,y,r) {
  const ink=g.createLinearGradient(x-r,y-r,x+r,y+r);
  ink.addColorStop(0,'#ffffffc9'); ink.addColorStop(.35,'#befaff71');
  ink.addColorStop(.72,'#53b4f090'); ink.addColorStop(1,'#ffc1f3dd');
  oval(g,x,y,r,r,ink); g.strokeStyle='#fffdf8'; g.lineWidth=Math.min(2,r/9); g.stroke();
  oval(g,x-r*.39,y-r*.42,r*.23,r*.16,'#ffffffee');
}
function airborne(g,draw,L,s,m,t,add) {
  const {w,unit:U,y,item:d} = L;
  const {effect:e, item, from} = m, a=Math.sin(t*pi);
  const fly = (id,start,end,size,arc,tilt=0) => {
    const p=ease(t);
    draw(id,lerp(start[0],end[0],p),lerp(start[1],end[1],p)-arc*a,size,tilt*a);
  };
  if (e==='train' || e==='drive') {
    const tractor=e==='drive', x=mix(-.13,1.13,t)*w, yy=L.feet+d*.47, r=d*(tractor?1.96:1.5);
    shadow(g,x,yy,r*.6);
    if(tractor) draw('clap',x-r*.16,yy-r*.413,r*.68,0,false,1);
    draw(tractor?'tractor':'train',x,yy,r,.02*Math.sin(t*40),!tractor,1);
    for(let i=0;i<4;i++) {
      const p=(t*5+i/4)%1;
      oval(g,x+r*(.25-p*.56),yy-r*(.81+p*.39),r*.086*p,r*.086*p,'#fffaecaa');
    }
  }
  if(e==='flight') draw(t>.9?'budgie':'budgie-flight',w*(.217+.554*a),y(.32)-U*.088*Math.sin(t*2*pi),d*.88,0,t>.5);
  if(e==='fly'){
    const x=mix(from[0],.687*w,t*1.8)+Math.sin(t*8)*d*.46, yy=mix(from[1],y(.203),t*1.88);
    g.beginPath(); g.moveTo(x,yy); g.quadraticCurveTo(.54*w,L.feet,.42*w,L.feet-U*.15);
    g.lineWidth=2; g.strokeStyle='#fef6d8'; g.stroke(); draw('kite',x,yy,d*1.23,Math.sin(t*8)*.24);
  }
  if(e==='sail' && !s.room) fly('boat',from,[.811*w,L.feet],d*1.2,U*.078,-.26);
  if(e==='tower'){
    for(let j=0;j<s.blocks;j++) {
      const size=d*.59;
      box(g,w*.5-size/2,L.feet-size*(j+1),size,size,size*.18,
        ['#ee7960','#62b6af','#f8c65b','#91bd6c'][j],'#a85036',2);
    }
  }
  if(e==='read') {
    const x=w*.5, yy=L.feet-d*.42;
    draw('book',x,yy,d*1.86);
    draw(['cat','owl','bunny','budgie'][s.story],x,yy-d*.753,d*(.8+.2*a));
  }
  if(e==='notes' || e==='lullaby') {
    for(let i=0;i<3;i++) {
      const p=(t*2+i/3)%1, x=from[0]+Math.sin(p*4+i)*d*.44, py=from[1]-p*d*1.68;
      oval(g,x,py,d*.115,d*.084,'#ffde5a'); box(g,x+d*.072,py-d*.31,d*.046,d*.31,.02*d,'#9e5235');
    }
  }
  if(e==='pour') {
    const [x,yy]=L.slots[2];
    draw('can',x-d*.89,yy-d*1.15,d*1.16,.68,true);
    for(let i=0;i<6;i++){
      const p=(t*3+i/6)%1;
      oval(g,x-d*.2+d*p*.25,yy-d*(.98-p*.78),d*.046,d*.078,'#82dcfb');
    }
  }
  if(e==='harvest') fly(item,from,[w*.15,y(.65)],d,U*.23,.35);
  if(e==='mix') fly(item,from,[.49*w,y(.39)],d*(1-.66*t),U*.166,.87);
  if(e==='cook'){
    const p=byTime(.35,.93,t);
    draw('spoon',.49*w+d*.16*Math.cos(t*28),y(.339),d*.899,Math.sin(t*28)*.55);
    draw('muffin',mix(.876*w,L.slots[3][0],p),mix(y(.58),L.row,p)-Math.sin(p*pi)*d,d*(.65+.35*p));
  }
  if(e==='water'||e==='rinse'){
    const shower=e==='rinse';
    for(let i=0;i<30;i++){
      const p=(t*3+i*.619)%1;
      const x=(shower?.407+.083*p:.147)*w+Math.sin(i*34)*d*(shower?.29:.071);
      oval(g,x,y(shower?.153+.3*p:.415+.062*p),d*.023,d*.056,'#7edefbdf');
    }
  }
  if(e==='scrub'||e==='dry') draw(e==='dry'?'towel':'sponge',w*.537+Math.sin(t*19)*d*.319,y(.418),d*.82,.14*Math.sin(t*13));
  if(e==='foam'||e==='scrub'||e==='rinse') {
    for(let i=0;i<6;i++) {
      const p=(t+i*.153)%1;
      bubble(g,w*(.24+.1*i),y(.53)-U*.35*p,d*(.08+.13*p));
    }
  }
}

// The foreground slats and quilt use the same pixels as the night plate.
// Clip them above the sleeping pose to give the cot real depth.
function cotFront(g,L,img) {
  if(!img?.width) return;
  g.save();
  g.translate(0,L.top);
  g.scale(L.w/1536,L.scene/1024);
  g.beginPath();
  g.rect(1118,483,380,18);
  for(const x of [1140,1177,1218,1261,1315,1367,1414,1454]) g.rect(x,501,12,168);
  g.moveTo(1308,476);
  g.lineTo(1465,471);
  g.lineTo(1503,596);
  g.lineTo(1371,637);
  g.quadraticCurveTo(1341,636,1338,608);
  g.lineTo(1322,501);
  g.closePath();
  g.clip();
  g.drawImage(img,0,0,1536,1024);
  g.restore();
}

function people(g,draw,L,s,view,add,m,p,time,art) {
  const {w,y,feet,boy,baby,item:d} = L;
  const e=m?.effect, held=view.drag?.id;
  const positions={};
  for(const id of ['boy','baby']) {
    const big=id==='boy', k=view[id];
    let x=k.x*w, foot=feet+k.z*L.unit;
    let size=big?boy:baby, pose=big?'stand':'sit', flip=false;
    if (k.walk) {
      const phase=Math.floor(time*(big?8:5));
      pose=big?['walk','stride','step','stride'][phase%4]:['crawl','scoot'][phase%2];
      flip=k.walk<0;
      if(!big) size*=.93;
    }
    if(e==='hug') {
      const hug=byTime(0,.26,p)-byTime(.78,1,p);
      const side=view.boy.x<view.baby.x ? 1:-1;
      x=mix(x,w*.5+(big?-.156:.145)*boy*side,hug);
      foot=mix(foot,feet,hug);
      pose=big?'kneel':'reach'; flip=side<0;
      if(big) size*=.85;
    }
    if(big) {
      if(e==='wave') pose=p<.35 || p>.68?'wave':'clap';
      if(e==='read'||e==='lullaby'||e==='tower') { pose='clap'; size*=.834; }
      if(e==='bounce') {
        const jump=byTime(.12,.57,p);
        if(jump>0 && jump<1) {
          pose='leap'; foot-=size*.183*4*jump*(1-jump);
        } else pose='wave';
      }
      if(e==='brush') pose='stand';
      if(s.nap && !e && !k.walk) {pose='clap';size*=.834;}
    } else {
      if(e==='peek') pose=p<.48?'hide':p<.78?'cheer':'giggle';
      if(['bounce','drive','fly','flight','happy','harvest','cook','dry'].includes(e)) pose='cheer';
      if(e==='hold'||e==='shake'||e==='eat') pose='reach';
      if(s.nap) {
        pose='sleep'; x=.829*w; foot=y(.608); size=Math.min(.185*w,baby*1.22,L.scene*.233);
      }
    }
    if(held===id) {
      x=view.drag.x; foot=view.drag.y+size*.404;
      pose=big?'wave':'reach'; flip=false;
    }
    positions[id]=[x,foot,size];
    if (!(big && e==='drive')) {
      if(held!==id) shadow(g,x,foot,size*(big?.34:.51));
      draw(pose,x,foot,size,0,flip,1);
      if(!big && s.nap && held!==id) {
        cotFront(g,L,art.night);
        for(let i=0;i<3;i++) star(g,x+size*(.19+.073*i),foot-size*(.68+i*.122),size*(.044+.015*Math.sin(time*2+i)),'#fff8b9');
      }
    }
    add(id,x,foot-size*.485,size*(big?.59:.848),size*1.01,{move:true});
  }
  if(!m) return;
  const [x,yy,size]=positions[m.to==='boy' || s.nap?'boy':'baby'];
  if(e==='bounce') {
    const [bx,by]=m.from;
    const phase=p<.464?p/.464:p<.78?(p-.464)/.316:(p-.78)/.22;
    const lift=4*phase*(1-phase)*boy*(p<.464?1.05:p<.78?.59:.26);
    const xx=bx+Math.sin(p*pi)*(w*.69-bx);
    shadow(g,xx,L.row+d*.46,d*.52);
    draw('ball',xx,by-lift,d,p*6.28);
  }
  if(e==='brush') draw('brush',positions.boy[0]+Math.sin(p*32)*d*.112,positions.boy[1]-boy*.593,d*.826,1.04);
  if(['hold','eat','shake'].includes(e)){
    const food=e==='eat', end=yy-size*(food?.528:.273), r=Math.min(d,size*.616);
    const k=view.quiet?1:byTime(0,.34,p);
    draw(m.item || m.key,mix(m.from[0],x,k),mix(m.from[1],end,k)-Math.sin(pi*k)*d*.54,
      r*(food ? 1-byTime(.62,.96,p):1),e==='shake'?Math.sin(p*32)*.59:m.key==='bottle'?.87:0);
  }
  if(e==='hug' || e==='peek' || e==='hold') heart(g,e==='hug'?w*.5:x,yy-size*(1.04+p*.29),d*.195,'#fa6264');
}

export function paint(g,art,L,s,view) {
  const draw=painter(g,art);
  const {w,y,unit,slots,item:d} = L;
  const {now,quiet,drag} = view, time=quiet?0:now;
  const m=view.action, p=m?(quiet ? .548 : clamp((now-m.start)/m.duration,0,1)):0;
  const hits=[];
  function add(id,x,y,width,height,opt={}) {
    const margin=opt.move || id.startsWith('tab') ? 48:42;
    hits.push({id,x,y,w:Math.max(margin,width),h:Math.max(margin,height),name:label(id),...opt});
  }
  for(const z of hotspots(L,s)) add(z.id,z.x,z.y,z.w,z.h);
  weather(g,draw,L,s,time);
  if (s.room===3) garden(g,draw,L,s,time,m?.effect==='spin'?p*2*pi:0,m?.effect==='hop'?Math.abs(Math.sin(p*pi*2)):0,m?.effect==='flutter'?Math.sin(p*pi):0);
  if (s.room===1) {
    const size=Math.min(d*.57,L.scene*.098);
    ingredients.forEach((id,i)=>{
      const x=w*.489+(i-1)*size*1.074, yy=y(.318);
      oval(g,x,yy,size*.542,size*.542,s.recipe.includes(id)?'#81ce9b':'#fff4d9d9');
      g.save(); g.globalAlpha=s.recipe.includes(id)?1:.62; draw(id,x,yy,size*.78); g.restore();
      if(!s.recipe.includes(id)) add('recipe'+i,x,yy,size,size,{name:label(id)});
    });
    if (s.baked) {
      oval(g,w*.872,y(.586),w*.043,L.scene*.042,'#ffb840bb');
      draw('muffin',w*.872,y(.586),size*1.15);
    }
  }
  if (s.room===2) {
    const x=w*.529+Math.sin(time*1.45)*d*.134;
    const size=Math.min(d*1.22,w*.208), yy=y(.476)+Math.cos(time*2)*d*.026;
    oval(g,x,yy,size*.656,size*.064,'#f2ffffbe');
    draw(s.floating,x,yy,size,Math.sin(time*2.3)*.055,false,1);
    add('duck',x,yy-size*.364,size,size,{name:label(s.floating)});
    if(s.wash===1||s.wash===2) for(let i=0;i<7;i++)
      bubble(g,x+Math.sin(i*4)*size*.53,yy-size*(.046+(i%3)*.109),size*(.11+i*.008));
    if(s.wash===3) star(g,x+size*.38,yy-size*.69,size*.159,'#fff7a5');
  }
  {
    const r=Math.max(22,unit*.052), cy=L.safeTop+r+Math.max(6,(L.top-L.safeTop-r*2)*.42);
    oval(g,w/2,cy+2,r,r,'#ba6e44');
    oval(g,w/2,cy,r,r,'#fffae4');
    heart(g,w/2,cy+1,r*.616,'#ec665e');
    add('buddy',w/2,cy,2*r,2*r);
  }
  people(g,draw,L,s,view,add,m,p,time,art);
  const hint=wish(s), list=toys(s);
  const asking=!s.album && !m && !drag && !s.nap && now-view.last>4;
  list.forEach((id,i)=>{
    const [x,yy]=slots[i], size=id==='seed'&&s.growth===0?d*.795:d;
    add(id,x,yy,Math.max(d*1.19,unit*.175),d*1.152,{move:true,slot:i});
    if((m?.effect==='cook' && i===3) || drag?.slot===i || (m && m.slot===i && m.key===id && ['bounce','hold','eat','shake','drive','pour','fly','scrub','dry'].includes(m.effect))) return;
    const hop=asking && id===hint && !quiet ? Math.max(0,Math.sin((time-view.last-4)*2.4))*d*.057:0;
    shadow(g,x,yy+d*.469,d*.598);
    draw(id,x,yy+d*.43-hop,size,0,false,1);
  });
  if(s.room===2 && s.suds) {
    for(let i=0;i<3;i++) if(s.suds & (1<<i)) {
      const x=w*[.136,.51,.869][i], yy=L.feet-unit*(.117+.032*Math.sin(time*1.5+i*2));
      const r=d*.326;
      bubble(g,x,yy,r);
      add('bubble'+i,x,yy,r*2.38,r*2.38,{name:'Pop bubble',front:true});
    }
  }
  if(m) {
    airborne(g,draw,L,s,m,p,add);
    if(!quiet && p<.6) {
      g.save(); g.globalAlpha=1-p/.6;
      for(let i=0;i<7;i++){
        const a=i*2*pi/7, r=d*(.245+p*1.19);
        star(g,m.from[0]+Math.cos(a)*r,m.from[1]+Math.sin(a)*r,d*(.086+.035*(i%2)),i%2?'#fffdf0':'#ffdf69');
      }
      g.restore();
    }
  }
  if (asking && hint) {
    const target=hits.find(h=>h.id===hint);
    if(target) {
      const baby=hits.find(h=>h.id==='baby'), r=Math.min(d*.434,w*.072);
      const x=clamp(baby.x+r*1.08,r*1.23,w-r*1.23), yy=baby.y-L.baby*.505-r*.991;
      oval(g,x-r*.66,yy+r*.93,r*.191,r*.191,'#fff9ec');
      oval(g,x,yy,r,r,'#fff9ec'); g.lineWidth=2; g.strokeStyle='#efbf75'; g.stroke();
      if(hint==='shower') {
        for(let i=-1;i<=1;i++) oval(g,x+i*r*.402,yy+i*i*r*.18,r*.14,r*.34,'#6bc7dc');
        star(g,target.x,target.y,d*.134,'#fffaaf');
      } else draw(hint,x,yy,r*1.435);
      add('wish',x,yy,r*2,r*2,{name:label(hint)});
    }
  }
  if(drag && drag.slot!==undefined) draw(drag.id,drag.x,drag.y-d*.224,d*1.16,-.1);
  if(s.album) { hits.length=0; album(g,draw,L,s,add); }
  dock(g,draw,L,s,add,view.badge);
  return hits;
}

// Prefer the centers of adjacent touch targets, then the item on top.
// Expanded minimum hitboxes must never consume an entire neighbor.
export function hitTest(hits,x,y,skip) {
  let best=null, score=Infinity;
  for(let i=hits.length-1;i>=0;i--){
    const h=hits[i];
    if(h===skip || h.id===skip) continue;
    const dx=Math.abs(x-h.x)/h.w, dy=Math.abs(y-h.y)/h.h;
    if(dx>.5 || dy>.5) continue;
    const cost=dx*dx+dy*dy-(h.front ? .88 : h.move || h.id==='wish' || h.id.startsWith('tab') ? .4 : 0);
    if(cost<score){score=cost;best=h;}
  }
  return best;
}
