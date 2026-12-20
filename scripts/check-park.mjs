import assert from 'node:assert/strict';
import fs from 'node:fs';
import { themes, counting, reserve, land, matching, turn, compare, hide, nextDoor,
  pattern, choose, nextRound, friends } from '../js/games/playpark/rules.js';
import { layout, controls } from '../js/games/playpark/layout.js';
import { files, resources, sceneryLayer, themeBar } from '../js/games/playpark/art.js';
import { countScene } from '../js/games/playpark/count.js';
import { doorScene } from '../js/games/playpark/doors.js';
import { trainScene, tone } from '../js/games/playpark/train.js';

const sw=fs.readFileSync('sw.js','utf8');
for (const file of [...files.map(name=>'assets/playpark/'+name+'.webp'),
    ...fs.readdirSync('js/games/playpark').map(name=>'js/games/playpark/'+name),
    'boo-crew/quiz/fredoka.woff2']) {
  assert.ok(fs.existsSync(file) && sw.includes("'"+file+"'"),'Missing offline file '+file);
}
const sizes=[
  [320,480],[320,568],[375,547],[390,844,{top:47,bottom:34}],[430,932,{top:59,bottom:34}],
  [568,320],[844,390,{left:47,right:47,bottom:21}],[768,1024],[1024,768],[1366,768],
];
const example=counting('orchard',1);
for (const [w,h] of [[0,0],[20,1000],[320,0]]) assert.equal(layout(w,h,example),null);
for (const file of resources({...matching('animals',1),items:friends})) assert.ok(fs.existsSync(file),file);

let depth=0, frames=0;
const g=new Proxy({},{
  get:(_,op)=>(...args)=>{
    assert.ok(args.every(x=>x!==undefined && (typeof x!=='number'||Number.isFinite(x))),String(op));
    if (op==='save') depth++;
    if (op==='restore') assert.ok(--depth>=0);
    if (op==='ellipse') assert.ok(args[2]>=0 && args[3]>=0);
    if (op==='arc') assert.ok(args[2]>=0);
    if (op==='arcTo') assert.ok(args[4]>=0);
    if (op==='createRadialGradient') assert.ok(args[2]>=0 && args[5]>=0);
    if (op==='drawImage') assert.ok(args.at(-2)>0 && args.at(-1)>0);
    return {addColorStop(){}};
  },
});
const art={get:()=>({width:960,height:960})};
const painters={counting:countScene,memory:doorScene,pattern:trainScene};

function check(s,options={}) {
  for (const file of resources(s)) assert.ok(fs.existsSync(file),file);
  for (const [w,h,safe] of sizes) {
    const L=layout(w,h,s,safe), buttons=controls(L,s);
    const desc=[s.mode,s.theme,s.n||s.items.length,w,h].join(' ');
    assert.equal(new Set(buttons.map(t=>t.key)).size,buttons.length);
    for (const b of buttons) {
      assert.ok(b.label && b.w>=48 && b.h>=48,desc);
      assert.ok(b.x-b.w/2>=L.pad-.01 && b.x+b.w/2<=w-L.pad+.01,desc+' '+b.key);
      assert.ok(b.y-b.h/2>=L.top-.01 && b.y+b.h/2<=L.bottom+.01,desc+' '+b.key);
      for (const a of buttons) {
        if (a===b) continue;
        assert.ok(Math.abs(b.x-a.x)>=(b.w+a.w)/2-.01 || Math.abs(b.y-a.y)>=(b.h+a.h)/2-.01,
          desc+' overlapping '+a.key+' and '+b.key);
      }
    }
    sceneryLayer(g,art,L,s);
    for (const quiet of [false,true]) {
      const view={quiet,now:1000,finish:s.done ? (quiet ? 0 : 780) : Infinity,last:-Infinity,
        limit:10,doors:[],flights:[],replay:-Infinity,hint:!s.done,drag:null,miss:-1,origin:null,...options};
      painters[s.mode](g,art,L,s,view);
      themeBar(g,art,L,s);
      assert.equal(depth,0);
      frames++;
    }
  }
}

for (const limit of [5,10]) for (const level of [1,2,3]) {
  themes.counting.forEach((theme,t)=>{
    const totals=new Set();
    for (let i=t;i<36;i+=3) {
      const n=nextRound('counting',theme,level,i,limit).n;
      assert.ok(n>=1 && n<=limit);
      totals.add(n);
    }
    assert.equal(totals.size,level===3 && limit===10 ? 6 : 3);
  });
}
for (const theme of themes.counting) for (let n=1;n<=10;n++) {
  const s=counting(theme,n);
  assert.equal(s.items.length,n);
  if (theme==='bus') assert.equal(new Set(s.items).size,n);
  assert.equal(land(s),null);
  check(s);
  for (let i=n-1;i>=0;i--) {
    assert.equal(reserve(s,i),true);
    assert.equal(reserve(s,i),false);
  }
  check(s,{flights:s.order.map((_,i)=>({start:800+i*700,end:1235+i*700}))});
  for (let k=1;k<=n;k++) {
    assert.equal(land(s),k);
    assert.equal(s.done,k===n);
  }
  assert.equal(land(s),null);
  assert.equal(reserve(s,0),false);
  check(s,{finish:0});
}

for (const level of [1,2,3]) {
  for (const theme of themes.memory) {
    const s=matching(theme,level);
    assert.equal(s.items.length,2*(level+1));
    assert.equal(new Set(s.items).size,level+1);
    assert.equal(turn(s,0),null);
    check(s);
    hide(s);
    assert.equal(turn(s,0),'open');
    assert.equal(turn(s,0),null);
    const other=s.items.findIndex(id=>id!==s.items[0]);
    assert.equal(turn(s,other),'miss');
    assert.equal(turn(s,nextDoor(s)),null);
    check(s,{doors:[{at:840,open:true}]});
    compare(s);
    assert.equal(s.misses,1);
    assert.equal(turn(s,nextDoor(s)),null);
    hide(s);
    for (let i=0;i<=level;i++) {
      const first=nextDoor(s);
      assert.equal(turn(s,first),'open');
      assert.equal(turn(s,nextDoor(s)),'pair');
      compare(s);
      assert.equal(turn(s,first),null);
      assert.equal(s.found.length,2*(i+1));
    }
    assert.equal(s.done,true);
    check(s);
  }
  for (const theme of themes.pattern) for (const index of [0,1]) {
    const s=pattern(theme,level,index);
    assert.equal(s.choices.length,level===3 ? 3 : 2);
    assert.equal(new Set(s.choices.map(id=>tone(s,id))).size,s.choices.length);
    const symbols=[...new Set(s.unit)];
    const motif=s.unit.map(id=>'ABC'[symbols.indexOf(id)]).join('');
    assert.equal(motif,['AB','AAB','ABC'][level-1]);
    assert.deepEqual([...s.items,s.answer],Array.from({length:s.items.length+1},(_,i)=>s.unit[i%s.unit.length]));
    check(s,{replay:850});
    const wrong=s.choices.findIndex(id=>id!==s.answer);
    assert.equal(choose(s,s.choices[wrong]),'retry');
    assert.equal(s.done,false);
    check(s,{miss:wrong,last:900});
    assert.equal(choose(s,s.answer),'travel');
    assert.equal(choose(s,s.answer),null);
    check(s);
    check(s,{finish:-700});
  }
}
console.log('Counting, Matching and Patterns passed all themes, levels and',frames,'render checks.');
