import { childKey } from '../engine/children.js';
import { quietMotion, isWindingDown } from '../engine/calm.js';
import { loadArt } from './playhouse/art.js';
import { reactions } from './playhouse/voices.js';
import { runHouse } from './playhouse/house.js';
import { newHouse } from './playhouse/model.js';

function start(ctx) {
  const { audio, speech } = ctx;
  const key = childKey('tinytaps-cottage-album');
  const old = childKey('tinytaps-playhouse-photos');
  function readAlbum() {
    try {
      const ids=JSON.parse(localStorage.getItem(key) || localStorage.getItem(old) || '[]');
      if(Array.isArray(ids)) return ids.filter(id=>typeof id==='string');
    } catch { /* Sessions can run without storage. */ }
    return [];
  }
  const state = newHouse(isWindingDown(), readAlbum());
  const react = reactions(audio);
  let last = '', at = -Infinity;
  ctx.setReprompt(null);
  return runHouse(ctx.stage,state,loadArt,quietMotion(),{
    audio, react,
    say(word) {
      if (!word || (word===last && performance.now()-at<1600)) return;
      last=word;
      at=performance.now();
      speech.speakWord(word,{interrupt:true});
    },
    refresh() { for(const id of readAlbum()) state.saved.add(id); },
    collect(id) {
      try { localStorage.setItem(key, JSON.stringify([...state.saved])); } catch { /* session only */ }
      ctx.recordOutcome(true,id);
      speech.praise({quick:true});
    }
  });
}

export default {
  id:'playhouse', title:'Play House',
  icon:'<svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg"><image href="assets/cottage/toys.webp" x="-768" y="-512" width="1024" height="1024"/></svg>',
  start,
};
