import { STICKER_SETS, TOTAL, earned, stickerArt, playSticker } from '../engine/stickers.js';
import { studio, element, button, gestures, inside, center, svg, album, star } from './studio/tools.js';
import { readScenes, scenes, roles, gifts, piece, trayFor, fit, placeNearFriends, cast, edit } from './studio/scenes.js';
import { perform } from './studio/show.js';

const undoIcon=svg('<path d="M34 33Q79 14 86 55Q90 87 43 84" fill="none" stroke="#387990" stroke-width="14" stroke-linecap="round"/><path d="M11 36L42 9V60Z" fill="#387990" stroke="#387990" stroke-width="6" stroke-linejoin="round"/>');
const playIcon=svg(star+'<path fill="#9d5024" d="M44 36Q42 36 42 40V66Q42 70 46 68L66 55Q69 53 66 51Z"/>');
const picture=item=>'<span class="paper-piece">'+stickerArt(item,{cutout:true})+'</span>';

function start(ctx) {
  const {audio,stage,celebrate}=ctx;
  const ui=studio(stage,'sticker-room');
  const {root}=ui;
  const saved=readScenes(), have=new Set(earned());
  const completed=new Set();
  const history=Object.fromEntries(scenes.map(id=>[id,[]]));
  const nav=element(root,'div','studio-nav');
  const tabs=new Map();
  for (const id of scenes) {
    const thumb='<img alt="" draggable="false" src="assets/studio/'+id+'.webp">'+
      '<img class="place-icon" alt="" draggable="false" src="'+gifts[id][0].img+'">';
    const tab=button(nav,'landscape-tab',id+' scene',thumb,()=>visit(id));
    tabs.set(id,tab);
  }
  tabs.set('book',button(nav,'','Sticker book',album,()=>visit(bookOpen ? saved.view : 'book')));
  const stageArea=element(root,'div','sticker-play');
  const board=element(stageArea,'div','sticker-stage');
  board.setAttribute('role','group');
  const tray=element(stageArea,'div','studio-tray');
  const undo=button(tray,'paper-tool','Undo last change',undoIcon,goBack);
  const rail=element(tray,'div','paper-roll');
  const play=button(tray,'paper-tool show-button','Play together',playIcon,()=>playTogether());
  const book=element(root,'div','studio-album');
  const nodes=new Map();
  let bookOpen=false,size=80,active=null,epoch=0;
  const list=()=>saved.pages[saved.view];
  const stack=()=>history[saved.view];
  function stopShow() {
    ui.clear();
    epoch++;
    board.querySelectorAll('.paper-pop').forEach(el=>el.remove());
    board.getAnimations({subtree:true}).forEach(a=>a.cancel());
    nodes.forEach(el=>{el.style.zIndex='';el.classList.remove('playing');});
  }
  function sound(item) {
    const current=epoch;
    playSticker(audio,item,()=>ui.live() && current===epoch);
  }

  function fillBook() {
    const group=(title,items,starters=false)=>{
      const heading=element(book,'h2','');
      heading.textContent=title;
      const grid=element(book,'div','album-grid');
      for (const item of items) {
        if (!starters && !have.has(item.id)) {
          const place=element(grid,'div','album-locked',picture(item));
          place.setAttribute('aria-hidden','true');
          continue;
        }
        button(grid,'album-stamp','Place '+item.name+' in the scene',picture(item),()=>{
          visit(saved.view);
          add(item.id);
        });
      }
    };
    group('Starter stickers',Object.values(gifts).flat(),true);
    const count=element(book,'h2','earned-count');
    count.textContent='My stickers · '+have.size+' / '+TOTAL;
    for (const set of STICKER_SETS) group(set.label,set.items);
  }

  function visit(id) {
    hand.abort();
    stopShow();
    ui.say('');
    const previous=bookOpen;
    bookOpen=id==='book';
    stageArea.hidden=bookOpen;
    book.hidden=!bookOpen;
    tabs.forEach((el,key)=>el.setAttribute('aria-pressed',String(key===id)));
    if (bookOpen) {
      root.dataset.page='book';
      book.scrollTop=0;
      return;
    }
    if (id!==saved.view) saved.visit(id);
    root.dataset.page=id;
    board.setAttribute('aria-label',id+' sticker picture');
    active=null;
    rail.replaceChildren();
    for (const item of trayFor(id,have)) {
      const chip=button(rail,'paper-chip','Put the '+item.name+' in the picture',picture(item));
      chip.dataset.grab=item.id;
    }
    rail.scrollLeft=0;
    measure();
    redraw();
    if (previous) tabs.get(id).focus({preventScroll:true});
  }

  function measure() {
    if (bookOpen) return;
    const w=board.clientWidth,h=board.clientHeight;
    size=Math.max(48,Math.min(200,w*.283,h*.361,Math.sqrt(w*h)*.255));
    root.style.setProperty('--piece',size+'px');
    nodes.forEach((el,p)=>position(el,p));
  }
  function position(el,p) {
    const q=fit(p.x,p.y,board.clientWidth,board.clientHeight,size);
    el.style.left=100*q.x+'%';
    el.style.top=100*q.y+'%';
  }
  function point(x,y) {
    const r=board.getBoundingClientRect();
    return fit((x-r.left)/r.width,(y-r.top)/r.height,r.width,r.height,size);
  }
  function select(p) {
    active=p;
    nodes.forEach((el,item)=>el.setAttribute('aria-pressed',String(item===active)));
  }
  function redraw() {
    const focused=board.contains(document.activeElement);
    board.replaceChildren();
    nodes.clear();
    for (const p of list()) {
      const item=piece(p.id);
      const el=button(board,'placed-stamp',item.name+' sticker',picture(item));
      el.dataset.grab='move';
      nodes.set(p,el);
      position(el,p);
      el.addEventListener('keydown',e=>{
        if (hand.busy()) return;
        const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
        if (e.key==='Delete' || e.key==='Backspace') {
          e.preventDefault();
          apply({item:p});
        } else if (Object.hasOwn(dirs,e.key)) {
          e.preventDefault();
          const [dx,dy]=dirs[e.key], pos=center(el);
          apply({item:p,id:p.id,to:point(pos.x+dx*24,pos.y+dy*24)});
        }
      });
    }
    select(active);
    if (focused) (nodes.get(active) || rail.firstElementChild).focus({preventScroll:true});
    const ready=cast(list()).filter(Boolean).length===3;
    play.classList.toggle('is-ready',ready);
    play.setAttribute('aria-label',ready ? 'Play together' : 'Show the next sticker');
    undo.disabled=stack().length===0;
    for (const b of rail.children) {
      b.classList.toggle('used',list().some(p=>p.id===b.dataset.grab));
      b.classList.remove('guide');
    }
  }
  function apply(op) {
    stopShow();
    const page=list(), before=page.slice();
    if (!edit(page,op)) {
      ui.say('The picture is full. Move a sticker to the tray.');
      ui.pulse(tray);
      return false;
    }
    stack().push(before);
    if (stack().length>40) stack().shift();
    active=op.to ? page.at(-1) : null;
    saved.save();
    redraw();
    if (op.item) ui.say(piece(op.item.id).name+(op.to ? ' moved' : ' removed'));
    audio.pop();
    return true;
  }
  function goBack() {
    if (!stack().length || hand.busy()) return;
    stopShow();
    saved.pages[saved.view]=stack().pop();
    active=null;
    saved.save();
    redraw();
    ui.say('Last change undone');
    audio.rustle();
  }

  function guide() {
    if (bookOpen || hand.busy()) return;
    const missing=roles.find(role=>!list().some(p=>piece(p.id).set===role));
    if (!missing) { ui.pulse(play);return; }
    const chip=Array.from(rail.children).find(b=>piece(b.dataset.grab).set===missing);
    if (!chip) return;
    if (chip.offsetLeft<rail.scrollLeft || chip.offsetLeft+chip.offsetWidth>rail.scrollLeft+rail.clientWidth) {
      rail.scrollLeft=chip.offsetLeft;
    }
    chip.classList.add('guide');
    ui.pulse(chip);
  }
  function playTogether(lead=active) {
    if (bookOpen || hand.busy()) return;
    stopShow();
    const group=cast(list(),lead||list().at(-1));
    if (group.filter(Boolean).length<2) { guide();return; }
    perform(ctx,ui,board,nodes,group,saved.view);
    if (!group.every(Boolean)) guide();
  }

  function add(id,to) {
    const auto=to || placeNearFriends(list(),board.clientWidth,board.clientHeight,size);
    const before=cast(list()).filter(Boolean).length;
    if (!apply({id,to:auto})) return;
    const group=cast(list(),active);
    const after=group.filter(Boolean).length;
    const el=nodes.get(active);
    const {x,y}=center(el);
    celebrate.burst(x,y,{sound:false,count:7});
    ui.say(piece(id).name+' placed');
    if (after===3 && before<3 && !completed.has(saved.view)) {
      completed.add(saved.view);
      ctx.recordOutcome(true,saved.view);
    }
    if (after>before && after>=2) playTogether(active);
    else {ui.pulse(el);sound(piece(id));}
  }

  // Tapping a sticker selects it. Tapping an empty patch moves it there.
  board.addEventListener('click',e=>{
    if (e.target===board && active && !hand.busy() && e.detail>0) {
      apply({item:active,id:active.id,to:point(e.clientX,e.clientY)});
    }
  });
  const hand=gestures(root,{
    begin(el) {
      if (bookOpen) return;
      stopShow();
      if (el.dataset.grab!=='move') return {key:el.dataset.grab};
      const p=list().find(p=>nodes.get(p)===el);
      if (!p) return;
      return {key:p.id,p,pos:center(el)};
    },
    move(h,x,y) {
      if (h.p) {
        h.el.style.zIndex='120';
        h.el.classList.toggle('removing',inside(tray,x,y,5));
        position(h.el,point(h.pos.x+x-h.sx,h.pos.y+y-h.sy));
      } else {
        if (!h.ghost && y>=h.sy-10) return;
        if (!h.ghost) h.ghost=element(root,'div','flying-stamp',picture(piece(h.key)));
        h.ghost.style.left=x+'px';
        h.ghost.style.top=y+'px';
      }
    },
    end(h,x,y) {
      h.ghost?.remove();
      if (h.p) {
        h.el.style.zIndex='';
        h.el.classList.remove('removing');
        if (!h.moved) {
          select(h.p);
          sound(piece(h.key));
          ui.pulse(h.el);
          return;
        }
        if (inside(tray,x,y,5)) apply({item:h.p});
        else apply({item:h.p,id:h.key,to:point(h.pos.x+x-h.sx,h.pos.y+y-h.sy)});
      } else if (!h.moved) add(h.key);
      else if (inside(board,x,y,8)) add(h.key,point(x,y));
    },
    cancel(h) {
      h.ghost?.remove();
      if (h.p) {
        h.el.classList.remove('removing');
        h.el.style.zIndex='';
        position(h.el,h.p);
      }
    },
  });
  const observer=new ResizeObserver(()=>{
    if (!bookOpen) { hand.abort();stopShow();measure(); }
  });
  fillBook();
  visit(saved.view);
  observer.observe(board);
  ctx.setReprompt(guide);
  return ()=>{hand.stop();observer.disconnect();stopShow();ui.destroy();};
}
export default {id:'stickers',title:'Stickers',icon:album,start};
