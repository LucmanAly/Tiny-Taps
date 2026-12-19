// Short, locally synthesized sounds. Nothing plays until a user gesture.
const soundscape=(()=>{
  let ctx,master,score,enabled=true;
  function wake(){
    if(!enabled)return;
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        master=ctx.createGain();master.gain.value=enabled ? .35 : 0;
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-17;limiter.ratio.value=5;
        master.connect(limiter);limiter.connect(ctx.destination);
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{}
  }
  function mute(value){
    enabled=!value;
    wake();
    if(master)master.gain.setTargetAtTime(enabled ? .35 : 0,ctx.currentTime,.015);
    if(enabled)fx('on');
  }
  const hz=n=>440*2**((n-69)/12);
  function note(n,t,d,volume=.18,type='sine',port=0,bus=master){
    if(!ctx||!bus||!enabled)return;
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type;
    o.frequency.setValueAtTime(hz(n),t);
    if(port)o.frequency.exponentialRampToValueAtTime(hz(n+port),t+d*.65);
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(volume,t+.012);
    g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+.05);
  }
  // A little voiced "oo" with gliding pitch. Keep it soft and rounded.
  function voice(t,d,pitches,volume=.12,bright=.28){
    if(!enabled||!ctx)return;
    for(const [harmonic,weight] of [[1,1],[2,bright],[3,.105],[4,.042]]){
      const o=ctx.createOscillator(),g=ctx.createGain();
      const curve=Float32Array.from(pitches,n=>hz(n)*harmonic);
      o.frequency.setValueCurveAtTime(curve,t,d);
      g.gain.setValueAtTime(.0001,t);
      g.gain.linearRampToValueAtTime(volume*weight,t+.04);
      g.gain.linearRampToValueAtTime(.82*volume*weight,t+d*.58);
      g.gain.exponentialRampToValueAtTime(.0001,t+d);
      o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02);
    }
  }
  let last=-1;
  function fx(id,k=0){
    if(!ctx||!enabled||ctx.state==='closed')return;
    const t=ctx.currentTime;
    if(t-last<.075&&['chime','cat','pumpkin','tap'].includes(id))return;
    last=t;
    const arp=(ns,s,d=.43,v=.19)=>ns.forEach((n,i)=>note(n,t+i*s,d,v));
    switch(id){
      case 'knock':
        for(const dt of [0,.16]){
          note(55,t+dt,.18,.41,'triangle',-5);
          note(67,t+dt,.1,.26,'sine',-7);
          note(81,t+dt,.065,.1,'triangle',-13);
        }break;
      case 'boo':{
        const n=[60,66,57,63,62,55][k];
        note(n-7,t,.095,.15,'triangle',-4);
        voice(t+.035,.53,[n-4,n+6,n+9,n+8,n+5,n-2,n-5],.15,.37);
        note(79,t+.22,.64,.072);note(84,t+.31,.58,.067);break;}
      case 'laugh':
        for(const [i,p] of [67,71,69].entries())voice(t+i*.146,.18,[p-3,p+2,p-4],.097,.4);
        break;
      case 'cat':voice(t,.57,[66,70,72,72,69,63,58],.12,.49);break;
      case 'pumpkin':note(57,t,.37,.22,'triangle',12);note(69,t+.1,.5,.17,'sine',-9);break;
      case 'bite':note(66,t,.4,.16,'sine',8);break;
      case 'yum':
        voice(t,.24,[59,61,56],.16,.33);voice(t+.17,.29,[61,65,58],.15,.33);break;
      case 'pop':
        note([59,62,66][k],t,.175,.31,'sine',17);
        note([72,76,79][k],t+.053,.47,.19);break;
      case 'tap':note(69+Math.floor(Math.random()*4),t,.17,.14,'sine',7);break;
      case 'treat':arp([67,72,76],.12);break;
      case 'win':arp([72,76,79,84],.14,.77,.2);break;
      case 'on':arp([72,79],.11);break;
      default:note([72,76,79,81][Math.floor(Math.random()*4)],t,.4,.13);
    }
  }
  function stop(){
    if(score&&ctx){const old=score;old.gain.setTargetAtTime(0,ctx.currentTime,.02);setTimeout(()=>old.disconnect(),240);score=null}
  }
  function dance(k){
    stop();
    if(!ctx||!enabled)return;
    score=ctx.createGain();score.connect(master);
    const tune=[[72,76,79,76,77,81,79,0,76,74,72],[76,79,84,0,81,79,76,0,74,71,72],[72,74,76,79,84,79,81,77,79,0,84]][k];
    const t=ctx.currentTime+.035;
    tune.forEach((n,i)=>{
      if(!n)return;
      note(n,t+.145*i,.43,.17,'sine',0,score);
      note(n+12,t+.145*i,.18,.034,'triangle',0,score);
      if(i%2===0)note([48,55,53,48,55,48][i/2],t+.145*i,.46,.19,'triangle',0,score);
    });
  }
  return {wake,mute,fx,dance,stop,get context(){return ctx}};
})();
