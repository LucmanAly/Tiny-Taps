'use strict';
const $=q=>document.querySelector(q);
const game=$('#game'), games=$('#games'), fx=$('#fx'), porch=$('#porch');
const still=matchMedia('(prefers-reduced-motion: reduce)');
let quiet=false;
game.insertAdjacentHTML('afterbegin',defs);
function anim(el,frames,duration,easing='ease-in-out'){
  if(still.matches||!el.animate)return;
  return el.animate(frames,{duration,easing});
}
function point(el,frac=.4){
  const rect=el.getBoundingClientRect();
  return {x:rect.x+rect.width/2,y:rect.y+rect.height*frac,w:rect.width};
}
function burst({x,y,w},type='star',count=8){
  if(still.matches)return;
  const colors=['#ffef81','#fda4ee','#fff7d0','#a2ffed','#ffc655'];
  for(let i=0;i<count&&fx.childElementCount<60;i++){
    const heart=type==='heart',music=type==='music';
    const content=music?notes:svg(`<use href="#${heart?'heart':i%3===2?'shine':'star'}" fill="${heart?(i%2?'#ff7094':'#ffadc7'):colors[i%5]}" stroke="#fff5ca" stroke-width="1.5"/>`,'-25 -25 50 50','');
    let p=document.createElement('span');p.innerHTML=content;
    const angle=(i+.5)/count*Math.PI*2,spread=(.38+Math.random()*.35)*w;
    let dx=spread*Math.sin(angle),dy=spread*Math.cos(angle)*.64-w*.15;
    if(music){dx=w*(i?-.42:.42);dy=-w*.37}
    p.className='particle';p.style.left=x+'px';p.style.top=y+'px';fx.append(p);
    const pos=(t,s,rot)=>`translate(-50%,-50%) translate(${dx*t}px,${dy*t - (t===1 ? .25*w : 0)}px) rotate(${rot}deg) scale(${s})`;
    const a=anim(p,[{transform:pos(.28,.05,0),opacity:0},{transform:pos(.75,1.06,12),opacity:1,offset:.3},{transform:pos(1,.48,50),opacity:0}],760+Math.random()*350,'ease-out');
    if(a)a.onfinish=()=>p.remove();else p.remove();
  }
}
$('#sound').addEventListener('click',e=>{
  quiet=!quiet;soundscape.mute(quiet);
  e.currentTarget.classList.toggle('muted',quiet);
  e.currentTarget.setAttribute('aria-pressed',String(!quiet));
});

const mainTap=$('#mainTap'),caption=$('#caption'),story=$('#story'),cue=$('#cue');
const door=$('#door'),friend=$('#friend'),toys=$('#toys'),motion=friend.firstElementChild;
door.innerHTML=front;
cue.innerHTML=pointerArt;
for(let i=0;i<29;i++){
  const s=document.createElement('i');
  s.style.cssText=`left:${(i*73+8)%98}%;top:${(i*53+9)%91+2}%;animation-delay:-${i*.51}s;animation-duration:${2.3+i%4*.55}s`;
  $('#sparkles').append(s);
}

let step,round=0,who=0,deck=[],magic=0,paused=false,drag=null,swipe=null;
let hintTimer,happyTimer,movement;
const jobs=new Set();
function later(ms,fn){
  const id=setTimeout(()=>{jobs.delete(id);fn()},ms);
  jobs.add(id);
}
function cancelJobs(){
  jobs.forEach(clearTimeout);jobs.clear();
  clearTimeout(happyTimer);
  movement?.cancel();movement=null;
}
function hideHint(){
  clearTimeout(hintTimer);cue.hidden=true;
}
function showHintLater(delay=3600){
  hideHint();
  if(paused||drag||document.hidden||!['ready','feed','pop'].includes(step))return;
  hintTimer=setTimeout(()=>{
    const target=step==='ready'?door:nearest(innerWidth*.5);
    if(!target)return;
    const pt=point(target,step==='ready'?.677:.5);
    cue.style.left=pt.x+'px';cue.style.top=pt.y+'px';cue.hidden=false;
  },delay);
}
function sayWithSigns(label){
  caption.hidden=!label;
  if(!label)return;
  caption.innerHTML=sparkle+'<span data-text="'+label+'">'+label+'</span>'+sparkle;
  anim(caption,[{scale:.65,opacity:0},{scale:1.09,opacity:1},{scale:1,opacity:1}],280);
}
function state(next,action,label='',announcement=action){
  step=porch.dataset.step=next;
  mainTap.setAttribute('aria-label',action);
  story.textContent=announcement;
  sayWithSigns(label);showHintLater();
}
function playSound(id,k){
  if(!paused&&!document.hidden)soundscape.fx(id,k);
}
// Visit everyone before the bag refills. The first knock always brings the vampire.
function nextVisitor(){
  if(!deck.length){
    deck=[0,1,2,3,4,5];
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    if(deck[0]===who)[deck[0],deck[1]]=[deck[1],deck[0]];
  }
  who=deck.shift();
}
function resetDoor(){
  cancelJobs();
  door.classList.remove('ajar','rattle');
  friend.className='';friend.hidden=true;
  friend.querySelector('.figure').replaceChildren();
  toys.replaceChildren();toys.className='';
  porch.style.setProperty('--iris',guests[who][3]);
  state('ready','Knock on the door','Knock knock!');
}
function knock(){
  state('knock','Who is there?','Knock knock!');
  door.classList.add('rattle');
  playSound('knock');
  burst(point(door,.68),'star',8);
  later(335,()=>{
    door.classList.remove('rattle');
    door.classList.add('ajar');
    const [id,name,art]=guests[who];
    friend.querySelector('.figure').innerHTML=art;
    friend.className=id+' hello';
    friend.hidden=false;
    // Keep horizontal centering on the outer element even during a hop.
    movement=anim(motion,[
      {transform:'translateY(-14%) scale(0)'},
      {transform:'translateY(-15%) scale(.1)',offset:.17},
      {transform:'translateY(-16%) scale(.62)',offset:.45},
      {transform:'translateY(-6%) scale(1.035)',offset:.79},
      {transform:'none'}
    ],565,'ease-in-out');
    state('reveal','Say hello to the '+name.toLowerCase(),'Boo!',name+' says boo!');
    playSound('boo',who);
    later(285,()=>burst(point(friend,.36),'star',11));
    later(610,offerFood);
  });
}
function newToy(index,label,art){
  const b=document.createElement('button');
  b.className='toy';b.setAttribute('aria-label',label);b.dataset.index=index;
  b.style.setProperty('--delay',index*-.53+'s');
  b.innerHTML='<span class="bob">'+art+'</span>';
  toys.append(b);
  return b;
}
function offerFood(){
  toys.className='snacks';
  toys.setAttribute('aria-label','Treats to share');
  // Switch the middle treat too, so tapping one spot still reveals every effect.
  const menu=[(round+2)%3,round%3,(round+1)%3];
  for(const k of menu){
    const {name,art}=goodies[k];
    newToy(k,'Share the '+name,art);
  }
  const name=guests[who][1].toLowerCase();
  state('feed','Feed the '+name,'','Tap any treat to feed the '+name+'.');
  later(550,()=>friend.classList.remove('hello'));
}
// Buttons keep a stable touch area while the drawing flies down to meet it.
function toySpot(button){
  const tray=toys.getBoundingClientRect(),w=button.offsetWidth;
  return {x:tray.left+button.offsetLeft+w/2,y:tray.top+w/2,w};
}
function nearest(x){
  let pick=null,dist=Infinity;
  for(const b of toys.children){
    if(b.disabled)continue;
    const d=Math.abs(toySpot(b).x-x);
    if(d<dist){pick=b;dist=d}
  }
  return pick;
}
function flyFood(el){
  const b=el.querySelector('.food'),from=point(b,.5);
  const mouth=point(friend.querySelector('.smile'),.5);
  const copy=b.cloneNode(true);
  copy.style.cssText=`position:absolute;left:${from.x-from.w/2}px;top:${from.y-from.w/2}px;width:${from.w}px;height:${from.w}px`;
  fx.append(copy);
  const x=mouth.x-from.x,y=mouth.y-from.y;
  const a=anim(copy,[
    {transform:'none'},
    {transform:`translate(${x*.44}px,${y*.55-20}px) rotate(-15deg) scale(1.15)`,offset:.53},
    {transform:`translate(${x}px,${y}px) rotate(6deg) scale(.13)`}
  ],350,'ease-in-out');
  if(a)a.onfinish=()=>copy.remove();else copy.remove();
}
function happy(kind=0){
  clearTimeout(happyTimer);movement?.cancel();
  friend.classList.add('happy');
  happyTimer=setTimeout(()=>friend.classList.remove('happy'),490);
  const poses=[
    ['translateY(-10%) rotate(-6deg)','translateY(-6%) rotate(4deg)'],
    ['translateY(-6%) rotate(9deg)','translateY(-3%) rotate(-9deg)'],
    ['translateY(-11%) rotate(5deg)','translateY(-2%) rotate(-6deg)']
  ];
  movement=anim(motion,['none','scale(1.06,.93)',...poses[kind],'none'].map(transform=>({transform})),510);
}
function eat(btn){
  if(!btn||step!=='feed')return;
  magic=Number(btn.dataset.index);
  state('eat','Yum yum!');
  friend.classList.remove('hello');
  friend.classList.add('hungry');
  playSound('bite');flyFood(btn);
  if(toys.contains(document.activeElement))mainTap.focus({preventScroll:true});
  toys.replaceChildren();
  later(340,()=>{
    friend.classList.remove('hungry');happy(magic);
    playSound('yum');sayWithSigns('Yum yum!');
    burst(point(friend,.42),'heart',9);
  });
  later(895,blowBubbles);
}
function blowBubbles(){
  toys.setAttribute('aria-label','Bubbles');
  toys.className='bubbles';
  state('pop','Pop a bubble','','Pop the three bubbles.');
  const mouth=point(friend.querySelector('.smile'),.5);
  for(let i=0;i<3;i++){
    const b=newToy(i,'Pop bubble '+(i+1),bubbleArt(magic));
    const dest=point(b,.5);
    anim(b,[
      {transform:`translate(${mouth.x-dest.x}px,${mouth.y-dest.y}px) scale(.13)`,opacity:.4},
      {transform:'scale(1.07)',opacity:1,offset:.82},
      {transform:'scale(1)',opacity:1}
    ],410+i*65,'ease-out');
  }
  playSound('chime');
}
function pop(btn){
  if(!btn||btn.disabled||step!=='pop')return;
  const from=toySpot(btn);
  const hadFocus=btn===document.activeElement;
  btn.disabled=true;
  btn.getAnimations?.().forEach(a=>a.cancel());
  const left=[...toys.children].filter(el=>!el.disabled);
  playSound('pop',2-left.length);
  const kind=goodies[magic].symbol;
  burst({...from,w:from.w*1.34},kind,kind==='music'?2:9);
  happy((2-left.length)%3);
  makeRing(from.x,from.y,from.w*1.1);
  if(!left.length){
    if(hadFocus)mainTap.focus({preventScroll:true});
    toys.replaceChildren();
    celebrate();
  }else{
    if(hadFocus)left[0].focus({preventScroll:true});
    story.textContent=left.length===2?'Two bubbles left!':'One more bubble!';
    showHintLater(2400);
  }
}
function celebrate(){
  const surprise=giveGift(friend,who);
  state('dance','Dance with the '+guests[who][1].toLowerCase(),'Yay, Zohan!',guests[who][1]+' has '+surprise+'!');
  if(!paused&&!document.hidden)soundscape.dance(magic);
  friend.classList.add('dancing');
  later(190,()=>burst(point(friend,.41),'star',13));
  later(680,()=>burst(point(friend,.32),'music',2));
  later(1170,()=>burst(point(friend,.43),'heart',9));
  later(1710,()=>burst(point(friend,.38),'star',7));
  later(2220,()=>{
    state('bye','Wave goodbye','Bye-bye!');
    friend.classList.remove('dancing');friend.classList.add('hello');
    playSound('laugh');
    movement=anim(motion,[
      {transform:'none'},
      {transform:'translateY(-7%) scale(.84)',offset:.36},
      {transform:'translateY(-13%) scale(.04)'}
    ],470,'ease-in');
    later(464,()=>{
      friend.hidden=true;
      door.classList.remove('ajar');
      round++;nextVisitor();
      porch.style.setProperty('--iris',guests[who][3]);
    });
    later(920,resetDoor);
  });
}
function makeRing(x,y,w=76){
  if(still.matches||fx.childElementCount>60)return;
  const ring=document.createElement('span');
  ring.className='ring';
  ring.style.cssText=`width:${w}px;height:${w}px;left:${x}px;top:${y}px`;
  fx.append(ring);
  const a=anim(ring,[{opacity:1,scale:.24},{opacity:0,scale:1.46}],390,'ease-out');
  if(a)a.onfinish=()=>ring.remove();else ring.remove();
}
function pet(el){
  const cat=el.id==='kitten';
  el.hop?.cancel();
  playSound(cat?'cat':'pumpkin');
  const jump=cat?-16:-11;
  el.hop=anim(el.firstChild,[
    {translate:'0 0',rotate:'0deg',filter:'brightness(1)'},
    {translate:'0 '+jump+'%',rotate:cat?'-8deg':'9deg',filter:'brightness('+(cat?1.18:1.46)+')',offset:.38},
    {translate:'0 -5%',rotate:cat?'6deg':'-7deg',filter:'brightness(1.12)',offset:.74},
    {translate:'0 0',rotate:'0deg',filter:'brightness(1)'}
  ],540);
  burst(point(el,.29),cat?'heart':'star',6);
  if(!cat){
    const glow=$('#house');
    anim(glow,[{filter:'none'},{filter:'brightness(1.12)'},{filter:'none'}],600);
  }
}
function act(target,x,y){
  if(paused)return;
  soundscape.wake();
  const side=target.closest('.pet');
  if(side){pet(side);showHintLater();return}
  makeRing(x,y);
  if(step==='ready')knock();
  else if(step==='feed')eat(target.closest('.toy')||nearest(x));
  else if(step==='pop')pop(target.closest('.toy:not(:disabled)')||nearest(x));
  else{
    // Extra taps still play a note and leave a visible mark, even mid-animation.
    playSound('tap');burst({x,y,w:106},step==='dance'?'heart':'star',5);
    if(step==='dance')happy(round%3);
  }
}

// Touch starts the response immediately. A treat follows a dragging finger,
// but even the shortest tap or an off-target drop completes the same action.
porch.addEventListener('pointerdown',e=>{
  if(e.button!==0||paused||drag)return;
  soundscape.wake();
  if(e.target.closest('.toy')&&step==='feed'){
    const b=e.target.closest('.toy');
    hideHint();friend.classList.add('hungry');
    drag={id:e.pointerId,b,x:e.clientX,y:e.clientY};
    b.classList.add('held');
    porch.setPointerCapture(e.pointerId);
    return;
  }
  if(step==='pop'&&!swipe&&!e.target.closest('.pet')){
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
    porch.setPointerCapture(e.pointerId);
  }
  act(e.target,e.clientX,e.clientY);
});
porch.addEventListener('pointermove',e=>{
  if(drag&&drag.id===e.pointerId){
    drag.b.style.translate=`${e.clientX-drag.x}px ${e.clientY-drag.y}px`;
    return;
  }
  sweep(e);
});
function sweep(e){
  if(!swipe||swipe.id!==e.pointerId||step!=='pop')return;
  // A fast swipe can cross several targets between consecutive pointer events.
  const {x,y}=swipe,dx=e.clientX-x,dy=e.clientY-y,d2=dx*dx+dy*dy;
  if(d2<4)return;
  const line=[...toys.children];
  if(dx<0)line.reverse();
  for(const b of line){
    if(b.disabled||step!=='pop')continue;
    const p=toySpot(b);
    const u=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/d2));
    if(Math.hypot(x+u*dx-p.x,y+u*dy-p.y)<p.w*.58)pop(b);
  }
  swipe.x=e.clientX;swipe.y=e.clientY;
}
function release(e,commit){
  if(swipe?.id===e.pointerId)swipe=null;
  if(drag?.id!==e.pointerId)return;
  const b=drag.b;drag=null;
  if(commit){eat(b);return}
  b.style.translate='';b.classList.remove('held');
  friend.classList.remove('hungry');showHintLater();
}
porch.addEventListener('pointerup',e=>{soundscape.wake();sweep(e);release(e,true)});
for(const type of ['pointercancel','lostpointercapture'])porch.addEventListener(type,e=>release(e,false));
porch.addEventListener('click',e=>{
  // Synthesized clicks from a keyboard or an assistive switch have no pointer.
  if(e.detail===0){
    const p=point(e.target,.5);
    act(e.target,p.x,p.y);
  }
});
porch.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('keydown',e=>{
  if(paused||e.repeat||!['Enter',' '].includes(e.key)||e.target.closest('button'))return;
  e.preventDefault();act(mainTap,innerWidth/2,innerHeight/2);
});
function pausePorch(){
  paused=true;
  if(drag)release({pointerId:drag.id},false);
  swipe=null;hideHint();soundscape.stop();fx.replaceChildren();
  if(!['ready','feed','pop'].includes(step))resetDoor();
}
function resumePorch(){
  paused=false;showHintLater();
}
window.addEventListener('resize',()=>showHintLater(2400));
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    soundscape.stop();hideHint();
    if(drag)release({pointerId:drag.id},false);
    swipe=null;
  }else showHintLater();
});
deck=[1,2,3,4,5];
resetDoor();
