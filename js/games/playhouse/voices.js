// Unspoken reactions from the existing, credited Tiny Taps sound library.
const recordings = {
  boy: ['boy-laugh',5,'giggle'], delight: ['baby-delight',3,'giggle'],
  laugh: ['baby-laugh',7,'giggle'], coo: ['baby-coo',6,'coo'],
  gulp: ['baby-gulp',2,'glug'], yawn: ['baby-yawn',1,'sleepyCoo'],
  rattle: ['rattle',2,'rattleShake'], babble: ['baby-babble',10,'babble'],
  sneeze: ['baby-sneeze',2,'pop'],
};
const files = Object.fromEntries(Object.entries(recordings).map(([kind,[name,count]]) => [
  kind, Array.from({length:count},(_,i) => 'assets/audio/playhouse/'+name+'-'+(i+1)+'.mp3')
]));
export const VOICE_FILES = Object.values(files).flat();
export function reactions(audio) {
  const previous = {};
  let next = 0;
  for (const url of VOICE_FILES) audio.load(url,url);
  return function react(kind) {
    if (!kind) return;
    const urls = files[kind];
    const at = performance.now();
    if(kind!=='rattle' && at<next) return;
    const i = ((previous[kind] ?? -1)+1+Math.floor(Math.random()*(urls.length-1))) % urls.length;
    previous[kind] = i;
    if(kind!=='rattle') next=at+820;
    if (!audio.playVoice(urls[i], {channel:kind==='rattle'?'beads':'siblings',volume:.78})) {
      audio[recordings[kind][2]]();
    }
  };
}
