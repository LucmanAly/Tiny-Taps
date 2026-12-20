import { studio, gestures, element, button, inside, center, paletteIcon } from './studio/tools.js';
import { jars, pigments, blend, newPot, pour, stir, mode, saveMode,
  nextGoal, colors, remember } from './studio/palette.js';
import { sheets, drawing } from './studio/pictures.js';
import { bowl, potIcon, mixIcon, targetIcon, drop, tintBowl } from './studio/bowl.js';
import { tapPlaceEnabled } from '../engine/drag.js';

function start(ctx) {
  const {stage,audio,celebrate}=ctx;
  const ui=studio(stage,'paint-room');
  const {root}=ui;
  const shelf=colors();
  let kind=mode(), sheet=0, pot=newPot(), goal=nextGoal(ctx.difficulty());
  let locked=false, lastMiss=false, made=0, open=false;

  const nav=element(root,'div','studio-nav');
  const mix=button(nav,'','Mix freely',mixIcon,()=>change('mix'));
  const make=button(nav,'','Make a color',targetIcon,()=>change('make'));
  const paints=button(nav,'','My mixed colors',paletteIcon,()=>toggleColors(!open));
  const desk=element(root,'div','desk');
  const page=element(desk,'div','sheet');
  const art=button(page,'paper','','',paint);
  const next=button(page,'turn-page','','',()=>{
    if (locked || hand.busy()) return;
    audio.rustle();
    newSheet();
  });
  const goalChip=button(page,'goal-chip','','',hint);
  const bench=element(desk,'div','workbench');
  const well=button(bench,'mixing-bowl','Mixing bowl',bowl);
  well.dataset.grab='bowl';
  const row=element(bench,'div','paint-row');
  const bottles=jars.map(id=>{
    const b=button(row,'paint-jar',id+' paint',potIcon(id));
    b.dataset.grab=id;
    return b;
  });
  const box=element(root,'div','color-case');
  box.hidden=true;
  const quiet=ui.quiet;
  const arm=well.querySelector('.brush-arm');
  const ribbon=well.querySelector('.ribbon');
  function newSheet() {
    sheet=(sheet+1)%sheets.length;
    if (kind==='make') goal=nextGoal(ctx.difficulty(),goal[2]);
    lastMiss=false;
    preview();
    update();
  }

  function preview() {
    art.innerHTML=drawing(sheets[sheet]);
    art.classList.remove('painted');
    const following=sheets[(sheet+1)%sheets.length];
    next.innerHTML=drawing(following,'#ffbf40');
    next.setAttribute('aria-label','New picture, '+following.name);
    next.hidden=kind==='make';
    goalChip.hidden=kind!=='make';
    goalChip.innerHTML=drop(pigments[goal[2]]);
    goalChip.setAttribute('aria-label','Make '+goal[2]+'. Show the two colors');
  }

  function update() {
    const full=pot.drops.length===2;
    const ready=!!pot.shade;
    mix.setAttribute('aria-pressed',kind==='mix');
    make.setAttribute('aria-pressed',kind==='make');
    paints.hidden=kind!=='mix' || shelf.length===0;
    paints.setAttribute('aria-expanded',open);
    paints.style.setProperty('--latest',pigments[shelf[0]]||'transparent');
    art.setAttribute('aria-label',ready ? 'Paint the '+sheets[sheet].name+' '+pot.shade : sheets[sheet].name+' picture');
    well.setAttribute('aria-label',ready ? 'Use '+pot.shade+' paint' : full ? 'Stir paint' :
      pot.drops.length ? pot.drops[0]+' in the bowl. Add one more color' : 'Mixing bowl. Choose two colors');
    for (const [i,b] of bottles.entries()) {
      b.dataset.amount=pot.shade ? 0 : pot.drops.filter(id=>id===jars[i]).length;
      b.classList.remove('guide');
    }
    well.classList.toggle('ready',full && !ready);
    page.classList.toggle('loaded',ready && !art.classList.contains('painted'));
    arm.removeAttribute('transform');
    ribbon.removeAttribute('transform');
    well.querySelector('.puddle').style.fill='';
    ribbon.style.opacity='';
    tintBowl(well,pot);
    if (lastMiss && !ready && !full) hint();
  }

  function hint() {
    if (locked || open) return;
    if (pot.shade) { ui.pulse(art); return; }
    if (pot.drops.length===2) { ui.pulse(well); return; }
    const choices=kind==='make' ? goal.slice(0,2) : [pot.drops[0]==='red' ? 'yellow' : 'red'];
    for (const [i,b] of bottles.entries()) {
      const id=jars[i];
      if (choices.includes(id) && !pot.drops.includes(id)) {
        b.classList.add('guide');
        ui.pulse(b);
      }
    }
  }

  function change(value) {
    if (hand.busy()) return;
    toggleColors(false);
    if (kind===value) { hint();return; }
    ui.clear();
    root.querySelectorAll('.paint-flight').forEach(el=>el.remove());
    locked=false;
    kind=value;
    saveMode(kind);
    pot=newPot();
    lastMiss=false;
    goal=nextGoal(ctx.difficulty(),goal[2]);
    preview();
    update();
    audio.pop();
  }

  function toggleColors(show) {
    if (hand.busy() || (show && (locked || !shelf.length))) return;
    box.replaceChildren();
    box.hidden=!show;
    desk.inert=show;
    open=show;
    paints.setAttribute('aria-expanded',open);
    if (!show) return;
    const swatches=element(box,'div','color-samples');
    for (const id of shelf) {
      const b=button(swatches,'','Use my '+id+' paint',drop(pigments[id]),()=>{
        pot={...newPot(),shade:id};
        toggleColors(false);
        art.classList.remove('painted');
        update();
        audio.pluck();
        art.focus({preventScroll:true});
      });
      b.setAttribute('aria-pressed',id===pot.shade);
    }
    swatches.firstElementChild.focus({preventScroll:true});
  }
  box.addEventListener('click',e=>{ if (e.target===box) toggleColors(false); });
  root.addEventListener('keydown',e=>{
    if (e.key==='Escape' && open) {toggleColors(false);paints.focus();}
  });

  function splash(id,from) {
    if (!pour(pot,id)) { hint();return; }
    audio.splash();
    ui.say(id+' paint');
    update();
    ui.pulse(well);
    if (quiet) return;
    const dot=element(root,'div','paint-flight',drop(pigments[id]));
    const dest=center(well);
    const frames=[from,{x:(from.x+dest.x)/2,y:Math.min(from.y,dest.y)-47},dest].map(({x,y})=>
      ({transform:'translate('+x+'px,'+y+'px) translate(-50%,-50%)'}));
    ui.motion(dot,frames,310);
    ui.later(310,()=>dot.remove());
  }

  function swirl(progress) {
    if (quiet) return;
    const a=progress*Math.PI*4;
    arm.setAttribute('transform','translate('+(48*Math.sin(a))+' '+(19*Math.cos(a)-14)+')');
    ribbon.setAttribute('transform','rotate('+(720*progress)+')');
    ribbon.style.opacity=String(1-progress*.55);
    well.querySelector('.puddle').style.fill=progress>.55 ? pigments[blend(...pot.drops)] : '';
  }

  function finish(amount) {
    const result=stir(pot,amount);
    swirl(pot.progress);
    if (!result) return;
    remember(shelf,result);
    ui.say(result+' paint');
    art.classList.remove('painted');
    update();
    const {x,y}=center(well);
    celebrate.burst(x,y,{count:10,sound:false});
    if (kind==='make') {
      const match=result===goal[2];
      ctx.recordOutcome(match,'make:'+goal[2]);
      if (!match) {
        lastMiss=true;
        audio.boing();
        locked=true;
        ui.pulse(goalChip);
        ui.later(810,()=>{
          locked=false;
          pot=newPot();
          update();
        });
        return;
      }
      applyPaint();
    } else {
      ctx.recordOutcome(true,'mix:'+result);
      audio.chime();
      ui.pulse(paints);
      made++;
      if (made%3===0) celebrate.big({quick:true});
    }
  }

  function autoStir() {
    if (pot.shade) {paint();return;}
    if (pot.drops.length!==2) { hint();return; }
    audio.whoosh();
    if (quiet) { finish(1); return; }
    locked=true;
    const initial=pot.progress;
    let frame=0;
    function tick() {
      if (++frame>=22) { locked=false;finish(1);return; }
      swirl(initial+(1-initial)*frame/22);
      ui.later(28,tick);
    }
    tick();
  }

  function paint() {
    if (locked || open || hand.busy()) return;
    if (!pot.shade) { hint();return; }
    applyPaint();
  }
  function applyPaint() {
    art.classList.remove('painted');
    void art.offsetWidth;
    art.firstElementChild.style.color=pigments[pot.shade];
    art.classList.add('painted');
    page.classList.remove('loaded');
    audio[sheets[sheet].sound]();
    ui.say(pot.shade+' '+sheets[sheet].name);
    const {x,y}=center(art);
    celebrate.burst(x,y,{count:14,sound:false});
    if (kind==='make') {
      locked=true;
      ui.later(560,()=>celebrate.big({quick:true}));
      ui.later(2210,()=>{ locked=false;pot=newPot();newSheet(); });
    }
  }

  const hand=gestures(root,{
    begin(el) {
      if (locked || open) return;
      const id=el.dataset.grab;
      return {idName:id,stirring:id==='bowl' && !pot.shade && pot.drops.length===2,
        color:id==='bowl' ? pot.shade : id,lastAngle:null};
    },
    move(h,x,y) {
      if (h.stirring) {
        if (pot.shade) return;
        const p=center(well);
        const a=Math.atan2(y-p.y,x-p.x);
        if (h.lastAngle!==null) {
          const delta=a-h.lastAngle;
          const turns=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/(2*Math.PI);
          if (Math.floor((pot.progress+turns)*3)>Math.floor(pot.progress*3)) audio.whoosh();
          finish(turns);
        }
        h.lastAngle=a;
      } else if (h.color) {
        if (!h.ghost) h.ghost=element(root,'div','paint-flight',drop(pigments[h.color]));
        h.ghost.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
      }
    },
    end(h,x,y) {
      h.ghost?.remove();
      if (locked) return;
      if (h.stirring) { if (!pot.shade) autoStir();return; }
      if (h.idName==='bowl') {
        if (!h.moved || inside(art,x,y,38)) autoStir();
      } else if (h.keyboard || (!h.moved && tapPlaceEnabled()) || inside(well,x,y,32)) {
        splash(h.idName,h.moved ? {x,y} : center(h.el));
      } else hint();
    },
    cancel(h) { h.ghost?.remove(); },
  });
  preview();
  update();
  ctx.setReprompt(hint);
  return ()=>{hand.stop();ui.destroy();};
}

export default {id:'paintpots',title:'Paint Pots',icon:paletteIcon,start};
