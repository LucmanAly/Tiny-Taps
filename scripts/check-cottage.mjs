import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as audio from '../js/engine/audio.js';
import { sources } from '../js/games/playhouse/art.js';
import { newHouse, enter, play, toys, wish, moments, produce } from '../js/games/playhouse/model.js';
import { layout, backdrop } from '../js/games/playhouse/scenery.js';
import { paint, hitTest } from '../js/games/playhouse/paint.js';

const sw=fs.readFileSync('sw.js','utf8');
for(const url of [...Object.values(sources), ...fs.readdirSync('js/games/playhouse').map(f=>'js/games/playhouse/'+f)]) {
  assert.ok(fs.existsSync(url) && sw.includes("'"+url+"'"),'Missing offline cottage file '+url);
}
// Never pass a negative radius to Canvas during transient shell resizes.
for (const [w,h,safe] of [[0,0],[1,1],[1200,36],[375,48,{bottom:34}],[3,4096],[375,120,{top:60,bottom:30}]]) {
  assert.equal(layout(w,h,safe),null);
}
const s=newHouse(true,['teddy']);
assert.ok(s.night && s.saved.has('teddy'));
assert.equal(play(s,'baby','nap').memory,'sleep');
assert.ok(s.nap && s.night);
assert.equal(play(s,'baby').effect,'happy');
assert.ok(!s.nap && !s.night);
assert.equal(play(s,'boy','baby').memory,'hug');
assert.equal(play(s,'baby','boy').memory,'hug');
assert.equal(play(s,'baby').memory,'peekaboo');
assert.equal(play(s,'teddy').memory,'teddy');
enter(s,1);
for(const first of ['berry','egg','milk']){
  play(s,first);
  enter(s,3); enter(s,1);
  assert.deepEqual(s.recipe,[first]);
  play(s,'bowl');play(s,'bowl');
  assert.equal(new Set(s.recipe).size,3);
  assert.equal(wish(s),'spoon');
  assert.equal(play(s,'spoon').effect,'cook');
  assert.equal(toys(s)[3],'muffin');
  assert.equal(play(s,'muffin','baby').memory,'bake');
  assert.equal(s.recipe.length,0);
}
enter(s,2);
play(s,'soap');
for(const i of [0,2,1]) play(s,'bubble'+i);
assert.equal(s.suds,0);
for(const key of ['sponge','shower','towel']) {assert.equal(wish(s),key);play(s,'duck');}
assert.equal(s.wash,0);
enter(s,3);
for(const crop of produce) {
  play(s,'can'); play(s,'seed');
  assert.equal(wish(s),crop);
  assert.equal(play(s,crop,'bunny').memory,'harvest');
  assert.equal(s.growth,0);
}
assert.deepEqual(Array.from({length:4},()=>play(s,'cloud').word),['rain','rainbow','snow','sunshine']);

// Exercise draw paths even on a Node-only runner. Check the actual geometry
// sent to Canvas, including the flying bird and reduced motion frames.
const gradient={addColorStop(){}};
let frames=0;
const ops=new Proxy({},{
  get:(_,op)=>(...args)=>{
    assert.ok(args.every(x=>x!==undefined && (typeof x!=='number' || Number.isFinite(x))),String(op));
    if(op==='createRadialGradient') assert.ok(args[2]>=0 && args[5]>=0);
    if(op==='ellipse') assert.ok(args[2]>=0 && args[3]>=0);
    if(op==='createRadialGradient'||op==='createLinearGradient')return gradient;
  },
});
const images=Object.fromEntries(Object.keys(sources).map(k=>[k,{width:1536,height:1024}]));
for(const [w,h,safe] of [[320,568],[390,844,{top:47,bottom:34}],[702,390,{left:47,right:47,bottom:21}],[1024,768],[768,1024],[1280,800]]) {
  for(const quiet of [true,false]) for(let room=0;room<4;room++) {
    const L=layout(w,h,safe);
    const view={now:1,last:0,quiet,boy:{x:L.home.boy,z:0},baby:{x:L.home.baby,z:0}};
    const start=newHouse();enter(start,room);
    backdrop(ops,images,L,start);
    const targets=paint(ops,images,L,start,view);
    for(const hit of targets) {
      const {x,y,id,slot}=hit;
      assert.ok(x>0 && y>0 && x<w && y<h, 'Off screen '+id);
      if(hit.move || id.startsWith('tab') || id==='buddy' || id==='duck') {
        const actual=hitTest(targets,x,y);
        assert.equal(actual.id,id,[w,h,room,id,actual.id].join(' / '));
      }
      if(id.startsWith('tab')) continue;
      const state=newHouse();enter(state,room);
      const result=play(state,id);
      if(result.sound) assert.equal(typeof audio[result.sound],'function',result.sound);
      for(const t of [.02,.5,.97]) {
        paint(ops,images,L,state,{...view,action:{...result,start:1-t,duration:1,from:[x,y],slot}});
        frames++;
      }
    }
    const hinted=paint(ops,images,L,start,{...view,now:6});
    assert.ok(hinted.some(t=>t.id==='wish'));
    start.album=true;
    start.saved=new Set(moments.map(([id])=>id));
    for(const hit of paint(ops,images,L,start,view).filter(t=>t.id.startsWith('memory'))) {
      assert.ok(hit.y+hit.h/2<L.bar-L.tab*.55);
    }
  }
}
console.log('Play House passed four rooms, touch targets, repeat play and '+frames+' action frames.');
