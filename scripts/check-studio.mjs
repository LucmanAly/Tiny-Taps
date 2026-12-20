import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addChild,setActive,removeChild } from '../js/engine/children.js';
import { jars,pigments,recipes,blend,nextGoal,newPot,pour,stir,colors,
  paletteExtras,remember,saveMode,mode } from '../js/games/studio/palette.js';
import { drawing,sheets } from '../js/games/studio/pictures.js';
import * as audio from '../js/engine/audio.js';

const sw=fs.readFileSync('sw.js','utf8');
const modules=['bowl','palette','pictures','scenes','show','tools'];
const files=['table','pots','farm','jungle','ocean'];
for (const path of [...modules.map(id=>'js/games/studio/'+id+'.js'),
  ...files.map(id=>'assets/studio/'+id+'.webp'),'css/studio.css']) {
  assert.ok(fs.existsSync(path) && sw.includes("'"+path+"'"),path);
}
const css=fs.readFileSync('css/games.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'');
let depth=0;
for (const brace of css.match(/[{}]/g)) {
  depth+=brace==='{' ? 1 : -1;
  assert.ok(depth>=0,'Unmatched closing brace can discard the following layout rule');
}
assert.equal(depth,0);

// Start with an existing child and a few real IDs from before this change.
const originals={
  'tinytaps-gallery':'[{"name":"Frog","svg":"<svg></svg>"}]',
  'tinytaps-coloring-drafts':'{"parrot":[["wing","#0062E0"]]}',
  'tinytaps-stickers':'["bunny","toy:car","food:carrot"]',
  'tinytaps-wins':'19',
};
const legacy={farm:[{id:'bunny',x:0,y:.17},{id:'toy:car',x:.9,y:.95}],
  jungle:[],ocean:[{id:'food:carrot',x:.6,y:1}]};
const memory=new Map(Object.entries(originals));
memory.set('tinytaps-sticker-scenes',JSON.stringify(legacy));
memory.set('tinytaps-sticker-view','ocean');
const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
const originalWindow=Object.getOwnPropertyDescriptor(globalThis,'window');
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>memory.get(k)??null, setItem:(k,v)=>memory.set(k,String(v)),
  key:i=>[...memory.keys()][i],removeItem:k=>memory.delete(k),get length(){return memory.size;},
}});
Object.defineProperty(globalThis,'window',{configurable:true,value:{}});
try {
  const {sticker,earned,STICKER_SETS,TOTAL,recordWin}=await import('../js/engine/stickers.js');
  const {gifts,scenes,roles,capacity,cast,piece,fit,placeNearFriends,
    trayFor,readScenes,edit}=await import('../js/games/studio/scenes.js');
  const expected=[
    ['red','orange','purple','pink'],['orange','yellow','green','light yellow'],
    ['purple','green','blue','light blue'],['pink','light yellow','light blue','white'],
  ];
  const shelf=colors();
  assert.deepEqual(shelf,[]);
  for (const [i,a] of jars.entries()) for (const [j,b] of jars.entries()) {
    const pot=newPot();
    assert.equal(pour(pot,a),true);
    assert.equal(stir(pot,1),null);
    assert.equal(pour(pot,b),true);
    assert.equal(pour(pot,a),false);
    assert.equal(stir(pot,.39),null);
    const id=stir(pot,.62);
    assert.equal(id,expected[i][j]);
    assert.equal(stir(pot,1),null);
    remember(shelf,id);
    assert.equal(paletteExtras()[0].color,pigments[id]);
    assert.ok(pour(pot,b));
    assert.deepEqual(pot.drops,[b]);
  }
  assert.equal(shelf.length,10);
  assert.equal(blend('unknown','red'),null);
  for (const [a,b,target] of recipes) {
    for (const level of [1,2,3]) {
      const pick=nextGoal(level,target);
      assert.notEqual(pick[2],target);
      assert.ok(recipes.indexOf(pick)<[3,5,6][level-1]);
    }
    assert.equal(blend(b,a),target);
  }
  for (const sheet of sheets) {
    assert.equal(typeof audio[sheet.sound],'function');
    for (const pigment of Object.values(pigments)) {
      const svg=drawing(sheet,pigment);
      assert.ok(svg.includes('currentColor') && svg.includes(pigment) && !svg.includes('undefined'));
    }
  }
  saveMode('make');
  const old=readScenes();
  assert.equal(old.view,'ocean');
  assert.deepEqual(old.pages,legacy);
  const fullBook=STICKER_SETS.flatMap(set=>set.items.map(item=>item.id));
  for (const id of scenes) {
    const tray=trayFor(id,fullBook);
    assert.equal(new Set(tray.map(t=>t.id)).size,TOTAL+9);
    assert.deepEqual(tray.slice(0,3).map(g=>g.set),roles);
    for (const p of gifts[id]) {
      assert.equal(sticker(p.id),null);
      assert.equal(piece(p.id),p);
      assert.equal(typeof audio[p.sfx],'function');
    }
    for (const [w,h] of [[300,343],[375,668],[557,177],[730,785],[1280,600]]) {
      const size=Math.min(200,w*.283,h*.361,Math.sqrt(w*h)*.255);
      const list=[];
      for (const item of gifts[id]) {
        const p=placeNearFriends(list,w,h,size);
        assert.ok(list.every(q=>Math.hypot((p.x-q.x)*w,(p.y-q.y)*h)>.95*size));
        assert.ok(edit(list,{id:item.id,to:p}));
      }
      assert.deepEqual(cast(list).map(p=>piece(p.id).set),roles);
      for (const [x,y] of [[-1,2],[1,0],[0,1]]) {
        const p=fit(x,y,w,h,size);
        assert.ok(p.x*w>=size*.499 && p.y*h>=size*.499);
        assert.ok((1-p.x)*w>=size*.499 && (1-p.y)*h>=size*.499);
      }
    }
  }
  const returning=old.pages.ocean;
  assert.ok(edit(returning,{id:gifts.ocean[0].id,to:{x:.3,y:.4}}));
  old.save();
  assert.deepEqual(readScenes().pages.farm,legacy.farm);
  assert.deepEqual(readScenes().pages.ocean,returning);
  assert.deepEqual(earned(),['bunny','toy:car','food:carrot']);
  const full=Array.from({length:capacity},()=>({id:'bunny',x:.5,y:.5}));
  const first=full[0];
  assert.equal(edit(full,{id:'bee',to:{x:.1,y:.1}}),false);
  assert.equal(full[0],first);
  assert.ok(edit(full,{item:first,id:first.id,to:{x:.3,y:.7}}));
  assert.equal(full.length,capacity);
  assert.ok(edit(full,{item:full.at(-1)}));
  assert.equal(full.length,capacity-1);

  const sibling=addChild();
  setActive(sibling.id);
  assert.deepEqual(paletteExtras(),[]);
  assert.equal(mode(),'mix');
  assert.deepEqual(earned(),[]);
  const fresh=readScenes();
  assert.deepEqual(fresh.pages,{farm:[],jungle:[],ocean:[]});
  const separateTab=readScenes();
  fresh.pages.farm.push({id:'gift:fox',x:.21,y:.35});
  fresh.save();
  separateTab.visit('jungle');
  separateTab.pages.jungle.push({id:'gift:train',x:.5,y:.5});
  separateTab.save();
  assert.deepEqual(readScenes().pages.farm,fresh.pages.farm);
  const one=colors(),two=colors();
  remember(one,'green');
  remember(two,'orange');
  remember(one,'pink');
  assert.deepEqual(colors(),['pink','orange','green']);
  setActive('c1');
  assert.deepEqual(colors(),shelf);
  assert.equal(mode(),'make');
  assert.deepEqual(readScenes().pages,old.pages);
  for (const [key,value] of Object.entries(originals)) assert.equal(memory.get(key),value);
  assert.equal(recordWin('bee').id,'bee');
  assert.deepEqual(earned(),['bunny','toy:car','food:carrot','bee']);
  removeChild(sibling.id);
  assert.ok(![...memory.keys()].some(k=>k.endsWith('::'+sibling.id)));
  memory.set('tinytaps-paintpots-colors','["green","bad","green",null,"__proto__"]');
  assert.deepEqual(colors(),['green']);
  memory.set('tinytaps-sticker-scenes','{"farm":[null,{"id":"bad","x":0,"y":0}]}');
  assert.deepEqual(readScenes().pages.farm,[]);
} finally {
  if (previous) Object.defineProperty(globalThis,'localStorage',previous);
  else delete globalThis.localStorage;
  if (originalWindow) Object.defineProperty(globalThis,'window',originalWindow);
  else delete globalThis.window;
}
console.log('Studio passed 16 paint pairs, 6 sheets, 3 scenes, legacy saves and two child profiles.');
