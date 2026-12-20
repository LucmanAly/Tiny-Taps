import { animal } from '../../data/animals.js';
import { quietMotion } from '../../engine/calm.js';
import { tapPlaceEnabled } from '../../engine/drag.js';
import { visitors, newRound, serve, wash } from './model.js';
import { layout, targets, hitTest, touched } from './layout.js';
import { loadArt, backdrop } from './art.js';
import { paint } from './paint.js';

const durations = {
  arrive:340, choose:330, prepare:690, chew:780, retry:390, hint:320,
  soap:340, shower:1030, towel:350, duck:520, joy:1540,
};
const busy = new Set(['choose','prepare','chew','shower','joy']);

export function runCare(ctx,mode) {
  const { stage, audio, speech, celebrate } = ctx;
  const feed = mode === 'feed';
  const next = visitors(mode);
  const root = document.createElement('div');
  root.className = 'care-stage';
  const background = document.createElement('canvas');
  const canvas = document.createElement('canvas');
  const controls = document.createElement('div');
  controls.className = 'care-controls';
  for (const layer of [background, canvas]) layer.setAttribute('aria-hidden','true');
  root.append(background,canvas,controls);
  stage.append(root);
  const g = canvas.getContext('2d');
  const view = { fx:null, hint:false, drag:null, quiet:quietMotion() };
  let round, L, hits=[], hand=null;
  let alive=true, frame=0, timer=0;
  const art=loadArt(() => {
    if (!alive || !L) return;
    backdrop(background.getContext('2d'),art,L);
    draw();
  });
  art.item('props');
  art.item('bites');
  art.item(feed ? 'board' : 'tub');

  function draw() {
    if (!alive || !L) return;
    g.clearRect(0,0,L.w,L.h);
    paint(g,art,L,round,view);
  }

  // Keep keyboard focus on the same object through a change of step. The
  // canvas handles pointer capture, including slides between targets.
  function syncControls() {
    hits = L ? targets(L,round) : [];
    const old = new Map(Array.from(controls.children, b => [b.dataset.key,b]));
    const refocus = controls.contains(document.activeElement);
    for (const t of hits) {
      let button = old.get(t.id);
      if (!button) {
        button=document.createElement('button');
        button.dataset.key=t.id;
        button.type='button';
        button.addEventListener('click', () => {
          if (!hand && ready()) act(button.dataset.key);
        });
        controls.append(button);
      }
      old.delete(t.id);
      button.setAttribute('aria-label',t.name);
      Object.assign(button.style,{
        left:t.x-t.w/2+'px', top:t.y-t.h/2+'px', width:t.w+'px', height:t.h+'px',
      });
    }
    for (const button of old.values()) button.remove();
    if (refocus && !controls.contains(document.activeElement)) {
      controls.firstElementChild?.focus({preventScroll:true});
    }
  }

  function resize() {
    if (!alive) return;
    hand=null;
    view.drag=null;
    const w=root.clientWidth, h=root.clientHeight;
    const style=getComputedStyle(root);
    const px=edge => parseFloat(style['padding'+edge]) || 0;
    L=layout(w,h,round,{top:px('Top'),bottom:px('Bottom'),left:px('Left'),right:px('Right')});
    syncControls();
    if (!L) return;
    const ratio=Math.min(devicePixelRatio || 1,2,Math.sqrt(3600000/(w*h)));
    for (const layer of [background,canvas]) {
      const width=Math.round(w*ratio), height=Math.round(h*ratio);
      if (layer.width!==width || layer.height!==height) {
        layer.width=width;
        layer.height=height;
      }
      layer.getContext('2d').setTransform(width/w,0,0,height/h,0,0);
    }
    backdrop(background.getContext('2d'),art,L);
    draw();
  }

  // Resting scenes do no frame work. The deadline also releases the input
  // gate if the browser throttles animation frames in a background tab.
  function animate(kind,params={},then=null) {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    const fx = view.fx = {kind,p:0,...params};
    const started=performance.now();
    const duration=view.quiet && kind!=='joy' ? Math.min(280,durations[kind]) : durations[kind];
    function tick() {
      if (!alive || view.fx!==fx) return;
      fx.p=view.quiet ? .59 : Math.min(1,(performance.now()-started)/duration);
      draw();
      if (!view.quiet && fx.p<1) frame=requestAnimationFrame(tick);
    }
    tick();
    timer=setTimeout(() => {
      if (!alive || view.fx!==fx) return;
      cancelAnimationFrame(frame);
      view.fx=null;
      if (then) then();
      else draw();
    },duration);
  }

  function voice(visitor) {
    const a=animal(visitor.id);
    if (!a.sound) return;
    const key='animal:'+visitor.id;
    audio.load(key,a.sound).then(clip => {
      if (alive && clip && visitor===round && !document.hidden &&
          (round.phase==='choose' || round.phase==='done')) {
        audio.play(key,{maxDuration:1.25});
      }
    });
  }

  function begin(id) {
    round=newRound(mode,id,ctx.difficulty());
    hand=null;
    view.hint=false;
    view.drag=null;
    view.fx=null;
    art.animal(id);
    if (feed) voice(round);
    resize();
    if (feed && !view.quiet) animate('arrive');
  }

  function finish() {
    const upcoming=next();
    art.animal(upcoming);
    celebrate.big({quick:feed,nextAnimalId:upcoming});
    animate('joy',{},() => begin(upcoming));
  }

  function ready() {
    return alive && L && round.phase!=='done' && !busy.has(view.fx?.kind);
  }

  function act(key,from,spots=[],stroke=false) {
    if (!ready()) return;
    let kind, spot;
    if (feed) {
      if (round.phase==='serve' && !key.startsWith('bite')) key='bite'+round.bites[0];
      const target=hits.find(t => t.id===key);
      from ??= target ? [target.x,target.y] : [L.cx,L.row];
      kind=serve(round,key);
    } else if (key==='duck') {
      kind='duck';
    } else {
      const pending=round.phase==='soap' ? round.muddy : round.wet;
      spot=spots.find(i => pending.includes(i)) ?? pending[0];
      kind=wash(round,key,spots,stroke);
    }
    if (!kind) return;
    view.hint=kind==='hint' || kind==='retry';
    switch (kind) {
      case 'retry':
        ctx.recordOutcome(false,round.id);
        audio.boing();
        speech.encourage();
        break;
      case 'hint': audio.bell(0); break;
      case 'choose': audio.pluck(); break;
      case 'prepare':
        if (['grass','lettuce','corn','carrot','leaves','flower'].includes(round.order)) audio.trickle();
        else audio.bell(2);
        break;
      case 'chew': audio.chomp(); break;
      case 'soap': audio.pop(); break;
      case 'shower': audio.splash(); break;
      case 'towel': audio.rustle(); break;
      case 'duck': audio.quack(); break;
    }
    const won=round.phase==='done';
    if (won) {
      hand=null;
      view.drag=null;
      ctx.recordOutcome(true,round.id);
      voice(round);
    }
    syncControls();
    animate(kind,{key,from,spot},won ? finish : null);
  }

  function point(e) {
    const r=canvas.getBoundingClientRect();
    return [(e.clientX-r.left)*L.w/r.width,(e.clientY-r.top)*L.h/r.height];
  }
  function down(e) {
    if (hand || !ready() || e.button!==0) return;
    const start=point(e);
    const t=hitTest(hits,...start);
    if (!t) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    hand={pointer:e.pointerId,key:t.id,phase:round.phase,start,last:start,moved:false,cleaned:false};
  }
  function move(e) {
    if (!hand || e.pointerId!==hand.pointer || round.phase!==hand.phase) return;
    const [x,y]=point(e);
    const {key,start,last}=hand;
    if (!hand.moved && Math.hypot(x-start[0],y-start[1])<10) return;
    hand.moved=true;
    hand.last=[x,y];
    if (feed) {
      if (key==='pet' || key==='cue') return;
      const id=key==='board' && round.phase==='serve' ? 'bite'+round.bites[0] : key;
      view.drag={id,x,y};
    } else {
      if (!['pet','tub',round.phase].includes(key)) return;
      view.drag={id:round.phase,x,y};
      if (round.phase!=='shower') {
        const spots=touched(L,last,[x,y]);
        const pending=round.phase==='soap' ? round.muddy : round.wet;
        if (spots.some(i => pending.includes(i))) {
          hand.cleaned=true;
          act(key,undefined,spots,true);
          if (!hand || round.phase!==hand.phase) view.drag=null;
        }
      }
    }
    draw();
  }
  function up(e) {
    if (!hand || e.pointerId!==hand.pointer) return;
    move(e);
    if (!hand) return;
    const {key,phase,moved,cleaned}=hand;
    const end=point(e);
    hand=null;
    view.drag=null;
    draw();
    if (round.phase!==phase || cleaned || !ready()) return;
    // With tap-to-place off, preparing still takes one tap, but serving a
    // physical bite requires a drag. Keyboard actions remain available.
    if (feed && phase==='serve' && !tapPlaceEnabled() && (key==='pet' || key==='cue')) {
      view.hint=true;
      draw();
      return;
    }
    if (feed && key!=='pet' && key!=='cue') {
      const overGuest=Math.abs(end[0]-L.ax)<L.scale*.68 && end[1]<L.rim+L.size*.55;
      if (moved && !overGuest && hitTest(hits,...end)?.id!==key) return;
      if (phase!=='prepare' && !tapPlaceEnabled() && !(moved && overGuest)) {
        view.hint=true;
        draw();
        return;
      }
      act(key,moved ? end : undefined);
    } else {
      // A single tap handles one patch even if a child's finger overlaps two.
      const spots=feed ? [] : touched(L,end,end).filter(i =>
        (phase==='soap' ? round.muddy : round.wet).includes(i)).slice(0,1);
      act(key,undefined,spots);
    }
  }
  function cancel(e) {
    if (!hand || (e?.pointerId!=null && e.pointerId!==hand.pointer)) return;
    hand=null;
    view.drag=null;
    draw();
  }

  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);
  canvas.addEventListener('pointercancel',cancel);
  canvas.addEventListener('lostpointercapture',cancel);
  document.addEventListener('visibilitychange',cancel);
  window.addEventListener('resize',resize);
  const observer=new ResizeObserver(resize);
  observer.observe(root);
  ctx.setReprompt(() => {
    if (!hand && ready()) {
      view.hint=true;
      draw();
    }
  });
  begin(next());
  return () => {
    alive=false;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    observer.disconnect();
    document.removeEventListener('visibilitychange',cancel);
    window.removeEventListener('resize',resize);
    art.release();
    root.remove();
  };
}
