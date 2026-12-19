import { enter, play, wish, moments } from './model.js';
import { layout, backdrop, clamp, ease, lerp } from './scenery.js';
import { paint, hitTest } from './paint.js';

const time = () => performance.now()/1000;
const length = { hug:2.65, read:3, drive:3, fly:3.1, bounce:1.91, train:2.56, hold:2.5,
  shake:1.53, pour:1.56, peek:1.76, mix:.82, cook:1.87, brush:1.89, lullaby:4.5, tower:3.2 };

export function runHouse(stage, s, loadArt, quiet, services) {
  const {audio,react,say,collect} = services;
  const scene=document.createElement('div');
  scene.className='cottage';
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const controls=document.createElement('div');
  const layer=document.createElement('canvas');
  const g=canvas.getContext('2d'), bg=layer.getContext('2d');
  scene.append(canvas,controls);
  stage.append(scene);
  let alive=true, dirty=true, frame=0, hits=[], L, pointer, dpr;
  const view={ now:time(), last:time(), quiet, action:null, drag:null, badge:false };
  const art=loadArt(()=>{ if(alive) { dirty=true; schedule(); } });
  const buttons=new Map();

  function resetKids() {
    for(const id of ['boy','baby']) view[id]={x:L.home[id],z:0,walk:0};
  }
  function resize() {
    const w=scene.clientWidth, h=scene.clientHeight;
    if(!w || !h) return;
    const ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3800000/(w*h)));
    if(L && L.w===w && L.h===h && dpr===ratio) return;
    const style=getComputedStyle(scene);
    const safe=Object.fromEntries(['Top','Left','Right','Bottom'].map(side =>
      [side.toLowerCase(),parseFloat(style['padding'+side])||0]));
    const next=layout(w,h,safe);
    // Keep the previous frame until ResizeObserver supplies a drawable size.
    if(!next) { endGesture(); return; }
    L=next;
    dpr=ratio;
    for(const c of [layer,canvas]) {
      c.width=Math.round(w*dpr);
      c.height=Math.round(h*dpr);
      c.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
    }
    dirty=true;
    resetKids();
    endGesture();
    view.action=null;
    render();
  }
  // Accessible virtual controls follow the same geometry as pointer input.
  // Keep each node alive while it moves so keyboard focus is stable.
  function syncTargets() {
    const seen=new Set();
    for(const h of hits){
      const key=h.id+(h.slot!==undefined?'slot':'');
      seen.add(key);
      let b=buttons.get(key);
      if(!b) {
        b=document.createElement('button');
        b.type='button';
        b.addEventListener('click',e=>{if(e.detail===0) act(b.targetHit);});
        controls.append(b); buttons.set(key,b);
      }
      b.targetHit=h;
      if(b.getAttribute('aria-label')!==h.name) b.setAttribute('aria-label',h.name);
      if(h.active!==undefined && b.getAttribute('aria-pressed')!==String(h.active)) b.setAttribute('aria-pressed',h.active);
      const geometry=[h.x-h.w/2,h.y-h.h/2,h.w,h.h].map(Math.round);
      const signature=geometry.join();
      if(b.geometry!==signature) {
        b.geometry=signature;
        const [x,y,w,h]=geometry;
        b.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
      }
    }
    for(const [key,b] of buttons) if(!seen.has(key)) { b.remove(); buttons.delete(key); }
  }
  function step(k) {
    if(!k.walk) return;
    const p=clamp((view.now-k.at)/k.duration,0,1);
    k.x=lerp(k.from,k.to,ease(p));
    k.z=lerp(k.z0,k.z1,ease(p));
    if(p>=1) k.walk=0;
  }
  function render() {
    if(!alive || !L) return;
    view.now=time();
    if(view.action) {
      const m=view.action, t=view.now-m.start;
      if(t>=m.duration) view.action=null;
      else if(m.effect==='lullaby' && t>m.note*.54) audio.bell([4,2,1,0,1,2,1,0][m.note++ % 8]);
    }
    step(view.boy); step(view.baby);
    if(dirty) {backdrop(bg,art,L,s);dirty=false;}
    g.drawImage(layer,0,0,L.w,L.h);
    hits=paint(g,art,L,s,view);
    syncTargets();
    schedule();
  }
  // Render only when the scene moves. A single wake-up reveals the optional
  // picture cue when all the toys have settled.
  let wake;
  function schedule() {
    if(!alive || frame || !L || document.hidden) return;
    clearTimeout(wake);
    const moving=view.boy.walk||view.baby.walk||view.action;
    const ambient=!quiet && (s.room>=2 || s.sky===1 || s.sky===3 || (s.room===0 && s.night));
    const cue=!s.album && !s.nap && !view.drag && view.now-view.last>4;
    if(!s.album && (moving || ambient || (!quiet && cue && view.now-view.last<7) || dirty)) {
      frame=requestAnimationFrame(function tick(){
        if(!alive) return;
        if(time()-view.now<1/35){frame=requestAnimationFrame(tick);return;}
        frame=0;render();
      });
    } else if(!s.album && !cue && !s.nap && !view.drag) {
      wake=setTimeout(render,Math.max(40,(4.04+view.last-time())*1000));
    }
  }
  function move(id,x,y,instant=false) {
    const k=view[id], other=view[id==='boy'?'baby':'boy'];
    const pad=Math.max(.115,(L.margin+L.unit*.125)/L.w);
    let to=clamp(x/L.w,pad,1-pad);
    const apart=L.boy*.56/L.w;
    if(!s.nap && Math.abs(to-(other.walk?other.to:other.x))<apart) {
      const occupied=other.walk?other.to:other.x;
      const side=to<occupied?-1:1;
      to=occupied+side*apart;
      if(to<pad || to>1-pad) to=occupied-side*apart;
    }
    const z1=clamp((y-L.feet)/L.unit,-.075,.025);
    if(instant || quiet) { Object.assign(k,{x:to,z:z1,walk:0});return; }
    const distance=Math.abs(to-k.x)*L.w;
    Object.assign(k,{from:k.x,to,at:time(),z0:k.z,z1,walk:to<k.x?-1:1,
      duration:clamp(distance/L.unit*(id==='boy'?1.53:2.02),.42,2.37)});
  }
  function bed() {
    audio.setWeatherBed(!s.album && s.sky===1 && !s.nap && !quiet?'rain':null);
  }
  function change(room) {
    enter(s,room); view.action=null;
    resetKids(); dirty=true; bed();
  }
  function act(hit,target='',from) {
    if(!hit || !alive) return;
    let {id,slot}=hit;
    view.last=time();
    if(id.startsWith('tab') || id.startsWith('memory')) {
      if(id==='tab4') {
        services.refresh();
        s.album=!s.album; view.action=null; view.badge=false;
        bed(); audio.rustle();
      } else {
        const memory=id.startsWith('memory')?moments[Number(id.slice(6))]:null;
        const next=memory?memory[1]:Number(id.slice(3));
        change(next);
        audio.bell(next+1);
        if(memory) {
          const key=['teddy','baby','buddy','nap','bowl','tub','tractor','can'][moments.indexOf(memory)];
          render(); act(hits.find(h=>h.id===key) || {id:key,x:L.w/2,y:L.feet}); return;
        }
      }
      render();return;
    }
    if(s.album) return;
    if(id==='wish') {
      const goal=hits.find(h=>h.id===wish(s));
      if(goal) act(goal);
      return;
    }
    const before=s.night;
    const result=play(s,id,target);
    if(before!==s.night) dirty=true;
    if(result.effect==='hug') { view.boy.walk=0; view.baby.walk=0; }
    if(result.effect==='lullaby') view.baby.walk=0;
    const origin=from || [hit.x,hit.y];
    view.action={...result,slot,from:origin,start:time(),duration:quiet ? .88 : length[result.effect]||1.34,note:1};
    if (result.sound==='bell') audio.bell(s.song);
    else if(result.sound==='shimmer') audio.shimmer(660);
    else if(result.sound) audio[result.sound]();
    if(!s.nap || result.effect==='lullaby') {
      react(result.voice);
      say(result.word);
    }
    if(result.memory) services.refresh();
    if(result.memory && !s.saved.has(result.memory)) {
      s.saved.add(result.memory);view.badge=true;
      collect(result.memory);
    }
    bed();render();
  }
  function point(e) {
    const rect=canvas.getBoundingClientRect();
    return [(e.clientX-rect.left)*L.w/rect.width,(e.clientY-rect.top)*L.h/rect.height];
  }
  function endGesture(){pointer=null;view.drag=null;}
  canvas.addEventListener('pointerdown',e=>{
    if(pointer || !L || e.button!==0) return;
    const [x,y]=point(e);
    pointer={x,y,id:e.pointerId,hit:hitTest(hits,x,y)};
    canvas.setPointerCapture(e.pointerId);
    view.last=time();
  });
  canvas.addEventListener('pointermove',e=>{
    if(pointer?.id!==e.pointerId || !pointer.hit?.move) return;
    const [x,y]=point(e);
    if(!view.drag && Math.hypot(x-pointer.x,y-pointer.y)<13) return;
    view.action=null;
    view.drag={...pointer.hit,x,y};
    render();
  });
  canvas.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId) return;
    const [x,y]=point(e);
    const {hit}=pointer, drag=view.drag;
    endGesture();
    view.last=time();
    if(hit) {
      if(drag) {
        let target=hitTest(hits,x,y,hit.id)?.id;
        const kid=hit.id==='baby'||hit.id==='boy';
        if(kid) {
          const other=hit.id==='baby'?'boy':'baby';
          const k=view[other];
          if(!s.nap && Math.abs(k.x*L.w-x)<L.boy*.374 && Math.abs(y-L.feet+L[other]*.4)<L.boy*.47) target=other;
          if(target!==other && !(hit.id==='baby' && target==='nap' && !s.nap)) {
            if(hit.id==='baby') s.nap=false;
            move(hit.id,x,y+L[hit.id]*.335,true);
            audio.footstep();render();return;
          }
        }
        act(hit,target,[x,y]);
      } else act(hit);
      return;
    }
    if(s.album) act({id:'tab4'});
    else if(y<L.bar-L.tab*.66) {
      view.action=null;
      const id=Math.abs(x-view.boy.x*L.w)<Math.abs(x-view.baby.x*L.w)?'boy':'baby';
      if(id==='baby' && s.nap) act({id:'nap',x,y});
      else {
        move(id,x,y);
        if(id==='boy') audio.footstep(); else react('babble');
      }
    }
    render();
  });
  canvas.addEventListener('pointercancel',()=>{endGesture();render();});
  canvas.addEventListener('lostpointercapture',()=>{if(pointer){endGesture();render();}});
  const visibility=()=>{
    endGesture();
    if(document.hidden) {audio.stopWeatherBed();view.action=null;clearTimeout(wake);}
    else {bed();render();}
  };
  document.addEventListener('visibilitychange',visibility);
  const observer=new ResizeObserver(resize);
  observer.observe(scene);
  resize();
  return ()=>{
    alive=false;cancelAnimationFrame(frame);clearTimeout(wake);
    document.removeEventListener('visibilitychange',visibility);
    observer.disconnect();audio.stopWeatherBed();audio.stopPlayback();scene.remove();
  };
}
