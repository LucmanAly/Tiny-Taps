import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ANIMALS,DIET } from '../js/data/animals.js';
import { newRound,marks,visitors,serve,wash } from '../js/games/care/model.js';
import { layout,targets,hitTest,touched } from '../js/games/care/layout.js';
import { backdrop,files } from '../js/games/care/art.js';
import { paint } from '../js/games/care/paint.js';

const sw=fs.readFileSync('sw.js','utf8');
for (const file of [...files.map(name => 'assets/care/'+name+'.webp'),
    ...fs.readdirSync('js/games/care').map(name => 'js/games/care/'+name)]) {
  assert.ok(fs.existsSync(file) && sw.includes("'"+file+"'"),'Missing offline file '+file);
}
const ids=ANIMALS.map(a=>a.id);
assert.deepEqual(Object.keys(marks).sort(),ids.slice().sort());
for (const mode of ['feed','wash']) {
  const bag=visitors(mode);
  const expected=mode==='feed' ? Object.keys(DIET) : ids;
  const first=expected.map(()=>bag());
  assert.deepEqual(new Set(first),new Set(expected));
  assert.notEqual(bag(),first.at(-1));
}
const viewports=[
  [320,568],[390,844,{top:47,bottom:34}],[430,932,{top:59,bottom:34}],
  [568,320],[844,390,{left:47,right:47,bottom:21}],[768,1024],[1024,768],[1366,768],
];
for (const dims of [[0,0],[360,20],[310,180],[12,1040]]) {
  assert.equal(layout(...dims,newRound('wash','cat')),null);
}

const gradient={addColorStop(){}};
let frames=0, depth=0;
const g=new Proxy({},{
  get:(_,op)=>(...args)=>{
    assert.ok(args.every(x => x!==undefined && (typeof x!=='number' || Number.isFinite(x))),String(op));
    if (op==='save') depth++;
    if (op==='restore') depth--;
    if (op==='ellipse') assert.ok(args[2]>=0 && args[3]>=0);
    if (op==='createRadialGradient') assert.ok(args[2]>=0 && args[5]>=0);
    if (op==='drawImage') assert.ok(args.at(-2)>0 && args.at(-1)>0);
    return gradient;
  },
});
const art={
  item(name) { assert.ok(files.includes(name)); return {width:1024,height:1024}; },
  animal(id) { assert.ok(ids.includes(id),id); return {width:768,height:768}; },
};

function checkRound(s,kind,key,spot) {
  for (const [w,h,safe] of viewports) {
    const L=layout(w,h,s,safe);
    const hits=targets(L,s);
    assert.equal(hits.length===0,s.phase==='done');
    for (const t of hits) {
      assert.ok(t.w>=48 && t.h>=48);
      assert.ok(t.x>=0 && t.x<=w && t.y>=L.top && t.y<=L.bottom);
      // The chopping board intentionally contains the middle bite.
      if (t.id!=='board' || s.phase!=='serve') {
        assert.equal(hitTest(hits,t.x,t.y)?.id,t.id,[w,h,s.id,s.phase,t.id].join(' '));
      }
    }
    if (s.mode==='wash') {
      const [a,b]=L.anchors.slice(1);
      assert.ok(L.anchors.slice(1).every(([x,y])=>x>0 && x<w && y>L.top && y<L.water));
      const sweep=touched(L,a,b);
      assert.ok(sweep.includes(1) && sweep.includes(2));
    }
    backdrop(g,art,L);
    for (const p of [0,.49,.59,1]) {
      const fx={kind,key,spot,p,from:[L.cx,L.row]};
      paint(g,art,L,s,{fx,hint:p===0,quiet:p===.59});
      assert.equal(depth,0);
      frames++;
    }
  }
}
for (const [id,order] of Object.entries(DIET)) {
  for (const level of [1,2,3]) {
    const s=newRound('feed',id,level);
    assert.equal(new Set(s.choices).size,level===1 ? 2 : 3);
    assert.ok(s.choices.includes(order));
    const wrong=s.choices.find(key => key!==order);
    assert.equal(serve(s,'cue'),'hint');
    assert.equal(serve(s,wrong),'retry');
    assert.equal(s.phase,'choose');
    checkRound(s,'retry',wrong);
    assert.equal(serve(s,order),'choose');
    checkRound(s,'choose',order);
    assert.equal(serve(s,'board'),'prepare');
    checkRound(s,'prepare','board');
    assert.equal(serve(s,'bite2'),'chew');
    assert.equal(serve(s,'bite2'),null);
    assert.deepEqual(s.bites,[0,1]);
    assert.equal(serve(s,'pet'),'chew');
    assert.equal(serve(s,'bite1'),'chew');
    checkRound(s,'chew','bite1');
    assert.equal(s.phase,'done');
    assert.equal(serve(s,'pet'),null);
    checkRound(s,'joy');
  }
}
for (const id of ids) {
  const s=newRound('wash',id);
  assert.equal(wash(s,'towel'),'hint');
  assert.equal(wash(s,'shower'),'hint');
  assert.equal(wash(s,'pet',[],true),null);
  assert.deepEqual(s.muddy,[1,2,3]);
  checkRound(s,'duck');
  assert.equal(wash(s,'soap',[2,2,3],true),'soap');
  assert.deepEqual(s.muddy,[1]);
  assert.equal(wash(s,'soap',[2],true),null);
  checkRound(s,'soap','soap',2);
  assert.equal(wash(s,'pet'),'soap');
  assert.equal(s.phase,'shower');
  assert.equal(wash(s,'soap'),'hint');
  assert.equal(wash(s,'shower'),'shower');
  checkRound(s,'shower');
  assert.equal(wash(s,'towel'),'towel');
  checkRound(s,'towel','towel',1);
  assert.equal(wash(s,'tub',[2,3],true),'towel');
  assert.equal(s.phase,'done');
  assert.equal(wash(s,'towel'),null);
  checkRound(s,'joy');
  const taps=newRound('wash',id);
  for (const step of ['soap','soap','soap','shower','towel','towel','towel']) {
    assert.equal(wash(taps,step),step);
  }
  assert.equal(taps.phase,'done');
}
console.log('Animal care passed',Object.keys(DIET).length,'orders,',ids.length,'bath guests and',frames,'render checks.');
