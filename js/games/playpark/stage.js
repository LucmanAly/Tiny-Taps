import { animal } from '../../data/animals.js';
import { childKey } from '../../engine/children.js';
import { quietMotion } from '../../engine/calm.js';
import { tapPlaceEnabled } from '../../engine/drag.js';
import { themes, nextRound, reserve, land, turn, compare, hide, choose } from './rules.js';
import { layout, controls } from './layout.js';
import { createArt, sceneryLayer, themeBar } from './art.js';
import { countScene } from './count.js';
import { doorScene, swing } from './doors.js';
import { beat, tone, trainScene } from './train.js';

const painters={counting:countScene,memory:doorScene,pattern:trainScene};
const music={train:'toot',bus:'beepBeep',plane:'jet','fire engine':'siren',
  sailboat:'foghorn',tractor:'puttPutt',helicopter:'rumble','dump truck':'honk'};
const now=()=>performance.now();
const initialView=(quiet,limit)=>({
  quiet,limit,now:now(),finish:Infinity,last:-Infinity,doors:[],flights:[],
  replay:-Infinity,hint:false,drag:null,miss:-1,origin:null,
});

export function startPark(ctx,mode,sayNumber) {
  const {stage,audio,speech,celebrate}=ctx;
  const root=document.createElement('div');
  root.className='park';
  const bg=document.createElement('canvas'), layer=document.createElement('canvas');
  const g=layer.getContext('2d');
  const toolbar=document.createElement('div');
  const status=document.createElement('span');
  status.className='park-status';
  status.setAttribute('role','status');
  for (const c of [bg,layer]) c.setAttribute('aria-hidden','true');
  root.append(bg,layer,toolbar,status);
  stage.append(root);
  const art=createArt();
  const buttons=new Map(), timers=new Set();
  const limitKey=childKey('tinytaps-count-max');
  let limit=5;
  try { if (localStorage.getItem(limitKey)==='10') limit=10; } catch { /* optional */ }
  let s,v,L,hand,holdTimer,frame,until=0,index=0;
  let alive=true,loaded=false,closing=false;

  function later(ms,fn) {
    const round=s;
    const id=setTimeout(()=>{
      timers.delete(id);
      if (alive && round===s) fn();
    },ms);
    timers.add(id);
  }

  function draw() {
    if (!loaded || !L || !alive) return;
    v.now=now();
    g.clearRect(0,0,L.w,L.h);
    painters[mode](g,art,L,s,v);
    themeBar(g,art,L,s);
  }
  function tick() {
    frame=0;
    draw();
    if (alive && loaded && L && now()<until) frame=requestAnimationFrame(tick);
  }
  function animate(ms=0) {
    until=Math.max(until,now()+ms);
    if (!frame) frame=requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame=0;
    until=0;
    for (const id of timers) clearTimeout(id);
    timers.clear();
    clearTimeout(holdTimer);
    hand=null;
  }
  function sync() {
    const remaining=new Set(buttons.keys());
    const focused=toolbar.contains(document.activeElement);
    for (const t of (loaded && L ? controls(L,s) : [])) {
      let b=buttons.get(t.key);
      if (!b) {
        b=document.createElement('button');
        b.type='button';
        b.dataset.action=t.key;
        buttons.set(t.key,b);
        toolbar.appendChild(b);
      }
      remaining.delete(t.key);
      let label=t.label;
      if (t.key==='range') label='Count up to '+limit+'. Hold for two seconds to change.';
      if (t.key.startsWith('theme-')) b.setAttribute('aria-pressed',String(t.key==='theme-'+s.theme));
      b.setAttribute('aria-label',label);
      Object.assign(b.style,{left:t.x-t.w/2+'px',top:t.y-t.h/2+'px',width:t.w+'px',height:t.h+'px'});
    }
    for (const key of remaining) {
      buttons.get(key).remove();buttons.delete(key);
    }
    if (focused && !toolbar.contains(document.activeElement)) {
      const next=toolbar.querySelector('[data-action^="piece-"]') || toolbar.firstElementChild;
      next?.focus({preventScroll:true});
    }
  }

  function resize() {
    if (!alive) return;
    const w=root.clientWidth,h=root.clientHeight;
    const style=getComputedStyle(root);
    const inset=id=>parseFloat(style['padding'+id])||0;
    const safe={left:inset('Left'),right:inset('Right'),top:inset('Top'),bottom:inset('Bottom')};
    L=layout(w,h,s,safe);
    cancel();
    sync();
    if (!L || !loaded) return;
    const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3600000/(w*h)));
    for (const c of [bg,layer]) {
      c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
      c.getContext('2d').setTransform(c.width/w,0,0,c.height/h,0,0);
    }
    sceneryLayer(bg.getContext('2d'),art,L,s);
    draw();
  }

  function begin(theme) {
    stop();
    loaded=false;
    closing=false;
    root.setAttribute('aria-busy','true');
    s=nextRound(mode,theme,ctx.difficulty(),index,limit);
    v=initialView(quietMotion(),limit);
    status.textContent='';
    sync();
    const current=s;
    if (mode==='memory') {
      for (const id of new Set(s.items)) {
        const a=animal(id);
        if (a?.sound) audio.load('animal:'+id,a.sound);
      }
    }
    art.prepare(s).then(()=>{
      if (!alive || s!==current) return;
      loaded=true;
      root.setAttribute('aria-busy','false');
      resize();
      if (mode==='memory') later(1550+135*s.items.length,()=>closeDoors(s.items.map((_,i)=>i)));
      if (mode==='pattern') replay();
    },()=>{
      if (!alive || s!==current) return;
      root.setAttribute('aria-busy','false');
      const retry=document.createElement('button');
      retry.className='park-retry';
      retry.setAttribute('aria-label','Reload pictures');
      retry.textContent='↻';
      retry.onclick=()=>{retry.remove();begin(theme);};
      root.appendChild(retry);
    });
  }

  function complete(delay,duration) {
    v.finish=now();
    v.hint=false;
    sync();
    animate(duration);
    later(delay,()=>celebrate.big({quick:true}));
    later(duration,()=>{
      index++;
      const list=themes[mode];
      begin(list[(list.indexOf(s.theme)+1)%list.length]);
    });
  }

  function count(i,origin) {
    if (!reserve(s,i)) return;
    v.hint=false;
    const time=now(), duration=v.quiet ? 85 : 435;
    // A rapid series reserves all tapped objects immediately. Land in order
    // with a little space between number words, independent of audio callbacks.
    const end=Math.max(time+duration,(v.flights.at(-1)?.end||-Infinity)+700);
    v.flights.push({origin,start:end-duration,end});
    sync();
    audio.pop();
    animate(end-time+358);
    later(end-time,()=>{
      const number=land(s);
      if (!number) return;
      v.last=now();
      status.textContent=String(number);
      sayNumber(number);
      animate(346);
      if (s.done) {
        ctx.recordOutcome(true,String(s.n));
        if (s.theme==='nest') later(720,()=>audio.chirp());
        if (s.theme==='bus') later(775,()=>audio.beepBeep());
        complete(1080,s.theme==='bus' ? 2180 : 2310);
      }
    });
  }

  function closeDoors(indices) {
    closing=true;
    for (const i of indices) v.doors[i]={at:now(),open:false};
    hide(s);
    sync();
    animate(swing+20);
    later(v.quiet ? 75 : swing,()=>{closing=false;});
  }

  function door(i) {
    if (closing) return;
    const result=turn(s,i);
    if (!result) return;
    v.hint=false;
    v.doors[i]={at:now(),open:true};
    audio.click();
    sync();
    animate(swing+20);
    if (result==='open') {
      if (s.misses>=2) later(740,()=>{
        if (s.phase==='ready' && s.open[0]===i) {v.hint=true;draw();}
      });
      return;
    }
    const [a,b]=s.open.map(k=>s.items[k]);
    later(440,()=>{
      const match=result==='pair';
      ctx.recordOutcome(match,match ? a : a+'/'+b);
      compare(s);
      if (match) {
        audio.chime();
        const guest=animal(a);
        if (guest?.sound) audio.play('animal:'+a,{maxDuration:1.15});
        else if (music[a]) audio[music[a]]();
        if (L) {
          const p=L.doors[i], r=root.getBoundingClientRect();
          celebrate.burst(r.left+p.x,r.top+p.y,{count:12,sound:false});
        }
        sync();
        draw();
        if (s.done) complete(880,2110);
      } else {
        speech.encourage();
        later(1030,()=>closeDoors(s.open.slice()));
      }
    });
  }

  function replay() {
    if (s.done) return;
    const start=v.replay=now();
    s.items.forEach((id,i)=>later(i*beat,()=>{
      if (v.replay===start && !s.done) audio.bell(tone(s,id));
    }));
    animate(s.items.length*beat+20);
  }

  function pick(i,origin) {
    const id=s.choices[i];
    const result=choose(s,id);
    if (!result) return;
    v.replay=-Infinity;
    ctx.recordOutcome(s.done,s.unit.length===2 ? 'AB' : s.choices.length===2 ? 'AAB' : 'ABC');
    if (!s.done) {
      v.miss=i;
      v.last=now();
      v.hint=true;
      audio.boing();
      speech.encourage();
      animate(425);
      return;
    }
    v.origin=origin;
    audio.bell(tone(s,id));
    later(665,()=>audio.toot());
    complete(1120,2710);
  }

  function hint() {
    if (!loaded || s.done || hand) return;
    if (mode==='memory' && s.phase!=='ready') return;
    v.hint=true;
    if (mode==='pattern') replay();
    draw();
  }

  function act(key,origin) {
    if (!alive || !loaded || !L || s.done) return;
    const [type,value]=key.split('-');
    if (type==='theme') {
      if (value===s.theme) {hint();return;}
      audio.pluck();
      begin(value);
    } else if (type==='play') replay();
    else if (type==='door') door(Number(value));
    else if (type==='piece') count(Number(value),origin);
    else if (type==='bin') count(s.items.findIndex((_,i)=>!s.order.includes(i)));
    else if (type==='pick') pick(Number(value),origin);
  }

  function changeRange() {
    if (!alive || !loaded || s.done) return;
    limit=limit===5 ? 10 : 5;
    try { localStorage.setItem(limitKey,String(limit)); } catch { /* optional */ }
    audio.chime();
    index=0;
    begin(s.theme);
  }
  function cancel(e) {
    if (!hand || (e?.pointerId!==undefined && e.pointerId!==hand.pointer)) return;
    clearTimeout(holdTimer);
    hand=null;
    v.drag=null;
    draw();
  }
  function point(e) {
    const r=root.getBoundingClientRect();
    return {x:(e.clientX-r.left)*L.w/r.width,y:(e.clientY-r.top)*L.h/r.height};
  }
  function press(e) {
    const key=e.target.dataset.action;
    if (!key || hand || !loaded || !L || s.done || e.button!==0 || !e.isPrimary) return;
    if (key.startsWith('door-') && (closing || s.phase!=='ready')) return;
    const start=point(e);
    hand={key,pointer:e.pointerId,start};
    toolbar.setPointerCapture(e.pointerId);
    if (key==='range') holdTimer=setTimeout(changeRange,2000);
  }
  function move(e) {
    if (!hand || e.pointerId!==hand.pointer || !L) return;
    const p=point(e);
    if (Math.hypot(p.x-hand.start.x,p.y-hand.start.y)<12 && !v.drag) return;
    if (hand.key==='range') { cancel(e); return; }
    if (/^(piece|pick)-/.test(hand.key)) {
      v.drag={...p,key:hand.key};
      draw();
    }
  }
  function release(e) {
    if (!hand || e.pointerId!==hand.pointer || !L) return;
    const {key}=hand, drop=v.drag;
    clearTimeout(holdTimer);
    hand=null;
    v.drag=null;
    if (drop) {
      const dest=mode==='counting' ? L.bin : L.cars.at(-1);
      const dx=Math.abs(drop.x-dest.x),dy=Math.abs(drop.y-dest.y);
      if (dx>dest.d*.65+30 || dy>dest.d*.43+40) {
        // Forgive tiny swipes that stayed on the same piece.
        const t=controls(L,s).find(t=>t.key===key);
        if (!tapPlaceEnabled() || !t || Math.abs(drop.x-t.x)>t.w*.65 || Math.abs(drop.y-t.y)>t.h*.65) {
          draw();return;
        }
      }
    }
    // Counting has always counted a direct tap on the item itself.
    act(key,drop);
    draw();
  }

  toolbar.addEventListener('pointerdown',press);
  toolbar.addEventListener('pointermove',move);
  toolbar.addEventListener('pointerup',release);
  toolbar.addEventListener('pointercancel',cancel);
  toolbar.addEventListener('lostpointercapture',cancel);
  toolbar.addEventListener('keydown',e=>{
    if (e.target.dataset.action!=='range' || !['Enter',' '].includes(e.key)) return;
    e.preventDefault();
    if (hand || e.repeat || !loaded || s.done) return;
    hand={key:'range',pointer:'keyboard'};
    holdTimer=setTimeout(changeRange,2000);
  });
  function releaseKey() {
    if (hand?.pointer==='keyboard') cancel();
  }
  toolbar.addEventListener('keyup',releaseKey);
  toolbar.addEventListener('focusout',releaseKey);
  toolbar.addEventListener('click',e=>{
    if (!hand && e.detail===0 && e.target.dataset.action) act(e.target.dataset.action);
  });
  document.addEventListener('visibilitychange',cancel);
  window.addEventListener('resize',resize);
  const observer=new ResizeObserver(resize);
  observer.observe(root);
  ctx.setReprompt(hint);
  begin(themes[mode][0]);
  return ()=>{
    alive=false;
    stop();
    observer.disconnect();
    window.removeEventListener('resize',resize);
    document.removeEventListener('visibilitychange',cancel);
    art.clear();
    root.remove();
  };
}
