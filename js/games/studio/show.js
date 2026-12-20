import { element, center, svg, star } from './tools.js';
import { piece } from './scenes.js';

const heart=svg('<path d="M50 91C40 78 3 61 3 33C3 4 36 1 50 24C67 1 97 5 97 33C97 58 64 80 50 91Z" fill="#fc5460" stroke="white" stroke-width="6"/><path d="M16 35Q16 23 28 21" stroke="#ffceda" fill="none" stroke-width="6" stroke-linecap="round"/>');
const bubble=svg('<circle cx="50" cy="50" r="43" fill="#caffff" fill-opacity=".4" stroke="#edffff" stroke-width="5"/><path d="M18 50Q18 30 40 22" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>');

// Stage the little performance in open space. Animate only the picture inside
// each button. The normalized positions and order of the scene stay intact.
export function perform(ctx,ui,board,nodes,cast,scene) {
  const {audio,celebrate}=ctx;
  const [friend,ride,food]=cast;
  const full=friend && ride && food;
  const snack=friend && food;
  const r=board.getBoundingClientRect();
  const c=center(board);
  const size=nodes.values().next().value.offsetWidth;
  const step=Math.min(size,r.width*.28,r.height*.31);
  const time=full ? 2590 : 1660;

  if (ui.quiet) {
    for (const p of cast.filter(Boolean)) nodes.get(p).classList.add('playing');
    audio.chime();
    ui.later(1200,()=>nodes.forEach(el=>el.classList.remove('playing')));
    return;
  }
  const y=c.y+step*.39;
  const stageX=c.x-step*.48;
  function move(item,z,path) {
    if (!item) return;
    const node=nodes.get(item);
    const from=center(node);
    node.style.zIndex=z;
    const frames=path.map(([offset,x,h,rotation,scale=1])=>({
      offset,transform:'translate('+(stageX+step*x-from.x)+'px,'+(y+step*h-from.y)+'px) rotate('+rotation+'deg) scale('+(step/size*scale)+')',
    }));
    ui.motion(node.firstElementChild,[{offset:0,transform:'none'},...frames,{offset:1,transform:'none'}],time);
  }
  if (ride) {
    move(ride,105,[
      [.18,-.25,.12,-5,1.34],[.34,.08,.05,3,1.34],[.55,.18,0,-3,1.34],
      [.68,.22,.04,3,1.34],[.84,.87,0,-6,1.34],
    ]);
    const beep=piece(ride.id).sfx;
    if (typeof audio[beep]==='function') audio[beep]();
    else audio.pluck();
  } else audio.pluck();
  if (friend) {
    const h=ride ? -.61 : -.16;
    move(friend,104,[
      [.14,-.3,h-.39,-12,.94],[.24,-.14,h,4,.85],[.35,.05,h-.07,-4,.85],
      [.51,.37,h+.08,9,.91],[.59,.37,h,5,.86],[.68,.2,h-.2,-7,.88],
      [.84,ride ? .84 : .4,h,-5,.86],
    ]);
  }
  if (food) {
    const h=ride && friend ? -.63 : -.12;
    move(food,106,[
      [.2,1.38,h+.12,12,.68],[.33,1.18,h-.38,-10,.7],
      [.5,.84,h,17,.57],[.59,.68,h,32,snack ? .12 : .46],
      [.7,1.12,h-.26,-6,snack ? .12 : .57],[.82,1.54,h,17,.65],
    ]);
    ui.later(time*.51,()=>audio.chomp());
  }
  ui.later(time*.56,()=>{
    celebrate.burst(c.x,c.y,{count:full ? 19 : 7,sound:false});
    if (full) audio.chime();
  });
  for (let i=0;i<(full ? 7 : 3);i++) {
    const icon=element(board,'span','paper-pop',i===0 ? heart : scene==='ocean' ? bubble : i%2===0 ? heart : svg(star));
    const angle=i*2.4;
    const x=Math.sin(angle)*Math.min(step*1.28,r.width*.32);
    const dy=Math.cos(angle)*step*.53;
    icon.style.width=step*(i===0 ? .55 : .32)+'px';
    icon.style.left=r.width/2+x+'px';
    icon.style.top=r.height/2+dy+'px';
    ui.motion(icon,[{opacity:0,transform:'scale(.25)'},{opacity:1,transform:'translateY(-40%)'},
      {opacity:0,transform:'translateY(-230%) scale(.55)'}],time*.41,time*(.41+.02*i));
    ui.later(time,()=>icon.remove());
  }
  ui.later(time,()=>nodes.forEach(el=>el.style.zIndex=''));
}
