'use strict';
(() => {
  const room = $('#monsterRoom');
  const stand = $('#stand');
  const actor = $('#actor');
  const stars = $('#stars');
  const glass = $('#glass');
  const magnified = $('#magnified');
  const item = $('#item');
  const album = $('#album');
  const name = $('#monsterName');
  const hint = $('#hint');
  const back = $('#goPlay');
  const speaker = $('#sound');
  const status = $('#announcement');
  // Crop and detail coordinates are in the original 1254-square character sheets.
  // Each window frames the entire figure; the crop edges also constrain the magnifier.
  const fullW=660, sheet=1254;
  const creatures = [
    {id:'vampire',title:'Vampire',pic:'midnight',origin:-14,edges:[0,644],
     face:[235,116,282],color:'#be316b',aura:'#fb8998',
     description:'A tall smiling vampire with silver-streaked hair, little fangs, a red velvet cape, a jeweled collar and polished shoes. A bat perches on his gloved hand.',
     finds:[
       ['Fangs',248,137,142,70,111],['Tiny bat',529,226,218,577,98],['Red cape',122,752,312,-44,774]
     ]},
    {id:'witch',title:'Witch',pic:'midnight',origin:635,edges:[654,1254],
     face:[965,162,327],color:'#ad49b1',aura:'#f8b2ff',
     description:'A witch with curly orange hair, a tall hat with a golden moon, potion bottles, a starry purple dress, striped stockings, and curled boots. She carries a broom.',
     finds:[
       ['Moon hat',910,88,225,688,86],['Potions',948,556,174,768,586],['Broom',1165,908,244,1269,772]
     ]},
    {id:'ghost',title:'Ghost',pic:'starlight',origin:-6,edges:[0,682],
     face:[342,157,342],color:'#3895c3',aura:'#65e7ff',
     description:'A glowing ghost captain with a twirly white mustache and a long sea-blue coat. He holds a bright star lantern and floats in his boots.',
     finds:[
       ['Mustache',363,174,176,562,130],['Star lantern',550,636,249,685,493],['Floating boots',299,1102,304,108,1107]
     ]},
    {id:'skeleton',title:'Skeleton',pic:'starlight',origin:652,edges:[700,1254],
     face:[953,132,321],color:'#eb8347',aura:'#ffbb68',
     description:'A smiling skeleton in a flowered top hat, orange bow tie and two-tone tap shoes. A wooden ukulele rests just below the ribs.',
     finds:[
       ['Ribs',955,352,235,753,284],['Ukulele',983,453,292,1194,549],['Tap shoes',955,1125,282,789,1060]
     ]},
    {id:'werewolf',title:'Werewolf',pic:'harvest',origin:-17,edges:[0,636],
     face:[347,134,330],color:'#bd5a39',aura:'#ffb462',
     description:'A furry werewolf ranger with pointed ears, a big waving paw, a bushy tail, a red checked shirt, blue jeans and furry feet.',
     finds:[
       ['Furry paw',125,197,231,52,68],['Ranger badge',476,348,163,601,287],['Fluffy tail',118,665,319,46,852]
     ]},
    {id:'zombie',title:'Zombie',pic:'harvest',origin:620,edges:[641,1254],
     face:[957,139,310],color:'#4ead8a',aura:'#93ffc2',
     description:'A green zombie gardener with purple curls, a sunflower, a watering can, patched overalls and bright yellow rain boots.',
     finds:[
       ['Sunflower',1148,192,193,1163,64],['Watering can',779,748,304,707,567],['Yellow boots',967,1103,303,1165,1052]
     ]}
  ];
  const bat=svg(`<g stroke="#2c1443" stroke-width="2.9">
    <path fill="url(#grape)" d="M25 28Q15 13 2 22Q10 24 5 34Q14 31 14 41Q24 38 26 47M39 28Q49 13 62 22Q54 24 59 34Q50 31 50 41Q40 38 38 47"/>
    <path d="M18 28L18 10Q27 13 28 20Q32 18 36 20Q39 13 47 11L46 28C55 53 9 53 18 28Z" fill="url(#plum)"/>
    <path fill="#ff9fcb" stroke="none" d="M21 23L20 15L25 21M40 21L45 15L43 24"/>
    <circle cx="25" cy="30" r="3.2" fill="white" stroke="none"/><circle cx="39" cy="30" r="3.2" fill="white" stroke="none"/>
    <circle cx="26" cy="30" r="1.9" stroke="none" fill="#341437"/><circle cx="38" cy="30" r="1.9" stroke="none" fill="#341437"/>
    <path d="M26 35Q32 44 38 35Z" fill="#ff8aa2" stroke-width="1.5"/>
    <path d="M28 35L30 39L31 35M34 35L35 39L37 35" fill="ivory" stroke="none"/>
  </g>`,'0 2 64 52','icon');
  const starArt=svg(`<g class="tagStar"><use href="#star" fill="url(#yellow)" stroke="#6f390d" stroke-width="2"/>
    <path d="M-4-9L-1-15M-10-5L-16-4" stroke="#fff" stroke-width="3"/></g>
    <path class="check" d="M-13 0L-4 10L15-11" stroke="white" stroke-width="7"/>`,'-25 -25 50 50','');
  const badge=svg('<use href="#star" fill="url(#yellow)" stroke="#3d1753" stroke-width="3"/>','-25 -25 50 50','badge');
  const button = document.createElement('button');
  button.id='openBook';
  button.className='action';
  button.setAttribute('aria-label','Meet the Monsters');
  button.setAttribute('aria-controls','monsterRoom');
  button.innerHTML=bat+'<span>Monsters</span>';
  games.append(button);

  // One shared image per pair, clipped in the browser for portrait, full view and loupe.
  function sprite(c,x,y,w){
    const wrap=document.createElement('span');
    wrap.className='piece';
    const img=new Image();
    img.alt='';
    img.draggable=false;
    img.src='monsters/'+c.pic+'.webp';
    img.style.width=(100*sheet/w)+'%';
    img.style.left=(-100*x/w)+'%';
    img.style.top=(-100*y/w)+'%';
    img.style.clipPath='inset(0 '+(100-100*c.edges[1]/sheet)+'% 0 '+100*c.edges[0]/sheet+'%)';
    wrap.append(img);
    return wrap;
  }
  let selected=0,hideTimer,resetTimer,lensAnim,guide,drag,zoomImage,raf,zoomSpan;
  const starSets = creatures.map(()=>new Set());
  const choices=creatures.map((c,i)=>{
    const choice=document.createElement('button');
    choice.className='choice';
    choice.style.setProperty('--color',c.color);
    choice.innerHTML='<span class="portrait"></span><span class="caption">'+c.title+'</span>'+badge;
    choice.setAttribute('aria-label',c.title);
    const [x,y,size]=c.face;
    choice.firstElementChild.append(sprite(c,x-size/2,y-size/2,size));
    choice.addEventListener('click',()=>{
      if(selected===i)discover(starSets[i].size===3 ? 0 : [0,1,2].find(k=>!starSets[i].has(k)));
      else choose(i,true);
    });
    album.append(choice);
    return choice;
  });

  // Optional on-device read-aloud. The game and chimes also work without a voice.
  const speech=window.speechSynthesis;
  let speaking=false;
  function stopVoice(){
    if(speaking) speech?.cancel();
    speaking=false;
  }
  function say(phrase){
    stopVoice();
    if(quiet||!speech||!window.SpeechSynthesisUtterance)return;
    try{
      const voices=speech.getVoices().filter(v=>v.localService&&/^en[-_]/i.test(v.lang));
      if(!voices.length)return;
      const voice=voices.find(v=>/samantha|ava|enhanced|natural/i.test(v.name))||voices.find(v=>v.lang==='en-US')||voices[0];
      const words=new SpeechSynthesisUtterance(phrase);
      words.lang=voice.lang;words.voice=voice;words.volume=.72;words.rate=.87;
      speech.speak(words);speaking=true;
    }catch{}
  }
  speaker.addEventListener('click',()=>{if(quiet)stopVoice()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});

  function resetHint(){
    clearTimeout(resetTimer);
    hint.textContent='Tap the stars to look closer!';
  }
  function dismiss(){
    clearTimeout(hideTimer);
    if(drag)clearTimeout(drag.timer);
    drag=null;cancelAnimationFrame(raf);
    lensAnim?.cancel();guide?.remove();guide=null;
    glass.hidden=true;
    stars.classList.remove('inspecting');
    zoomImage=null;
  }
  function setAddress(i,push=false){
    const url=new URL(location.href);
    if(i==null)url.searchParams.delete('monster');
    else url.searchParams.set('monster',creatures[i].id);
    const method=push?'pushState':'replaceState';
    try{history[method](push?{cameFromGames:true}:history.state,'',url)}catch{}
  }
  function choose(i,byHand=false){
    dismiss();resetHint();selected=i;
    const c=creatures[i];
    status.textContent='';
    name.setAttribute('aria-label',c.title);
    name.innerHTML=sparkle+'<span class="letters" aria-hidden="true" data-name="'+c.title+'">'+c.title+'</span>'+sparkle;
    document.title=c.title+' • Meet the Monsters • Boo Crew!';
    room.style.setProperty('--aura',c.aura);
    actor.setAttribute('role','img');
    actor.setAttribute('aria-label',c.description);
    actor.replaceChildren(sprite(c,c.origin,0,fullW));
    stars.replaceChildren();
    c.finds.forEach(([label,x,y,size,markX,markY],j)=>{
      const marker=document.createElement('button');
      marker.className='find';
      marker.style.setProperty('--x',100*(markX-c.origin)/fullW+'%');
      marker.style.top=100*markY/sheet+'%';
      marker.style.setProperty('--delay',(-.56*j)+'s');
      marker.innerHTML=starArt;
      marker.setAttribute('aria-label','Look closer at '+label.toLowerCase());
      marker.classList.toggle('discovered',starSets[i].has(j));
      marker.addEventListener('click',()=>discover(j));
      stars.append(marker);
    });
    choices.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
    if(byHand){
      soundscape.wake();soundscape.fx('chime');say(c.title);
      setAddress(i);
      anim(actor.firstChild,[{opacity:.38},{opacity:1}],280,'ease-out');
    }
  }
  function enter(i,byHand){
    pausePorch();game.classList.add('in-book');room.hidden=false;
    if(byHand)setAddress(i,true);
    choose(i,byHand);
    if(byHand)back.focus({preventScroll:true});
  }
  function leave(){
    dismiss();stopVoice();clearTimeout(resetTimer);fx.replaceChildren();
    document.title='Boo Crew! • Knock Knock!';
    room.hidden=true;game.classList.remove('in-book');resumePorch();
    button.focus({preventScroll:true});
  }
  function goBack(){
    if(history.state?.cameFromGames&&location.search.includes('monster='))history.back();
    else{setAddress(null);leave()}
  }
  function route(){
    const which=new URL(location.href).searchParams.get('monster');
    const i=creatures.findIndex(c=>c.id===which);
    if(i>=0)enter(i,false);else if(!room.hidden)leave();
  }
  back.addEventListener('click',goBack);
  button.addEventListener('click',()=>enter(selected,true));
  window.addEventListener('popstate',route);
  window.addEventListener('resize',dismiss);
  document.addEventListener('keydown',e=>{
    if(room.hidden)return;
    if(e.key==='Escape'){
      if(!glass.hidden)dismiss();else goBack();
    }
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();
      const step=e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1;
      choose((selected+creatures.length+step)%creatures.length,true);
      choices[selected].focus({preventScroll:true});
    }
  });

  const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
  function look(x,y,span,label='',moving=false){
    const c=creatures[selected];
    const bounds=stand.getBoundingClientRect();
    const factor=bounds.width/fullW;
    const sourceX=bounds.left+(x-c.origin)*factor;
    const sourceY=bounds.top+y*factor;
    const area=room.getBoundingClientRect();
    const scene=$('#monsterScene').getBoundingClientRect();
    const first=glass.hidden;
    glass.hidden=false;
    item.textContent=label;
    const d=glass.offsetWidth;
    const r=d/2;
    const padding=Math.max(12,(item.offsetWidth-d)/2+6);
    const goesRight=sourceX<area.width/2;
    const side=goesRight?1:-1;
    let left=goesRight?Math.max(bounds.right-r*.7,sourceX+r*.6):Math.min(bounds.left-r*1.3,sourceX-r*2.6);
    const minY=Math.max(scene.top+5,8);
    const maxY=scene.bottom-d-(label?item.offsetHeight*.93:10);
    left=clamp(left,padding,area.width-d-padding);
    let top=clamp(sourceY-r,minY,maxY);
    if(Math.abs(sourceX-left-r)<r+30){
      top=clamp(sourceY<area.height*.48 ? sourceY+r*.67 : sourceY-d-r*.76,minY,maxY);
    }
    if(moving){
      // Keep the magnifier on the opposite side from the child's finger.
      left=clamp(sourceX+side*(r+34)-r,padding,area.width-padding-d);
      top=clamp(sourceY-d-28,minY,maxY);
      if(Math.abs(sourceX-left-r)<r*.95 && sourceY-top<d+15)top=clamp(sourceY+38,minY,maxY);
    }
    glass.style.left=left+'px';glass.style.top=top+'px';
    if(!zoomImage||zoomSpan!==span){
      zoomSpan=span;
      const picture=sprite(c,x-span/2,y-span/2,span);
      magnified.replaceChildren(picture);
      zoomImage=picture.firstChild;
    }else{
      zoomImage.style.left=(50-100*x/span)+'%';
      zoomImage.style.top=(50-100*y/span)+'%';
    }
    if(!guide){
      guide=document.createElementNS('http://www.w3.org/2000/svg','svg');
      guide.id='roomTrail';
      guide.setAttribute('aria-hidden','true');
      guide.innerHTML='<path stroke="#ffe688" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round" fill="none"/><circle stroke="#fff2b2" stroke-width="2.7" fill="#fff9ad14"/>';
      room.append(guide);
    }
    const ring=guide.lastElementChild;
    ring.setAttribute('cx',sourceX);ring.setAttribute('cy',sourceY);
    const reach=clamp(span*factor*.34,12,r*.75);
    ring.setAttribute('r',reach);
    const dx=left+r-sourceX,dy=top+r-sourceY,len=Math.max(1,Math.hypot(dx,dy));
    guide.firstElementChild.setAttribute('d','M'+(sourceX+reach*dx/len)+' '+(sourceY+reach*dy/len)+'L'+(left+r)+' '+(top+r));
    stars.classList.add('inspecting');
    if(first&&!moving)lensAnim=anim(glass,[{opacity:.6,transform:'scale(.7)'},{opacity:1,transform:'scale(1)'}],195,'ease-out');
  }

  function discover(j){
    dismiss();
    const [label,x,y,size]=creatures[selected].finds[j];
    const found=starSets[selected];
    const last=found.size===2&&!found.has(j);
    found.add(j);
    stars.children[j].classList.add('discovered');
    look(x,y,size,label);
    soundscape.wake();soundscape.fx(last?'win':'treat');
    say(label);
    status.textContent=label+'. '+found.size+' of 3 stars found.';
    const pt=point(glass,.43);
    burst(pt,last?'heart':'star',last?11:5);
    if(last){
      choices[selected].classList.add('earned');
      hint.textContent='Three stars! Hooray, Zohan!';
      resetTimer=setTimeout(resetHint,3700);
    }
    hideTimer=setTimeout(dismiss,2950);
  }
  // A coarse hit map keeps the lens on the artwork when little fingers
  // wander into open space between the legs or beside a narrow silhouette.
  const hitMaps = new Map();
  function snapToPaint(c,p){
    if(!hitMaps.has(c.id)){
      const image=actor.querySelector('img');
      if(!image?.naturalWidth)return p;
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=165;
      const ctx=canvas.getContext('2d');
      if(!ctx)return p;
      ctx.drawImage(image,0,0,165,165);
      const pixels=ctx.getImageData(0,0,165,165).data;
      const coords=[];
      for(let k=0;k<pixels.length;k+=4){
        if(pixels[k+3]<105)continue;
        const x=((k/4)%165+.5)*sheet/165;
        if(x<c.edges[0]||x>c.edges[1])continue;
        const y=(Math.floor(k/660)+.5)*sheet/165;
        coords.push(x,y);
      }
      hitMaps.set(c.id,coords);
    }
    const points=hitMaps.get(c.id);
    let distance=Infinity,best=p;
    for(let i=0;i<points.length;i+=2){
      const dx=points[i]-p.x,dy=points[i+1]-p.y;
      const d=dx*dx+dy*dy;
      if(d<520)return p;
      if(d<distance){distance=d;best={x:points[i],y:points[i+1]}}
    }
    return best;
  }
  function coords(e){
    const rect=stand.getBoundingClientRect();
    const c=creatures[selected];
    return snapToPaint(c,{
      x:clamp(c.origin+(e.clientX-rect.left)*fullW/rect.width,c.edges[0],c.edges[1]),
      y:clamp((e.clientY-rect.top)*sheet/rect.height,0,sheet)
    });
  }
  function explore(p){
    if(!drag)return;
    drag.moving=true;
    look(p.x,p.y,190,'',true);
  }
  stand.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||e.target.closest('.find'))return;
    dismiss();
    stand.setPointerCapture(e.pointerId);
    const p=coords(e);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moving:false,timer:setTimeout(()=>explore(p),230)};
    soundscape.wake();
  });
  stand.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.moving&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    clearTimeout(drag.timer);drag.moving=true;
    cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>explore(coords(e)));
  });
  stand.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    clearTimeout(drag.timer);cancelAnimationFrame(raf);
    const p=coords(e),c=creatures[selected],moved=drag.moving;
    drag=null;
    if(moved){look(p.x,p.y,190,'',true);hideTimer=setTimeout(dismiss,960);return}
    const j=c.finds.findIndex(([,x,y,s])=>Math.hypot(x-p.x,y-p.y)<Math.max(107,s*.55));
    if(j>=0){discover(j);return}
    look(p.x,p.y,190);
    soundscape.fx('chime');
    hideTimer=setTimeout(dismiss,2500);
  });
  stand.addEventListener('pointercancel',dismiss);
  room.addEventListener('pointerdown',e=>{if(!stand.contains(e.target))dismiss()});
  route();
})();
