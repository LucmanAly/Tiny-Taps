import { childKey } from '../engine/children.js';
// Boo Crew keeps its own complete stage and audio controls.
export default {
  id: 'boocrew',
  title: 'Boo Crew!',
  icon: '🎃',
  start(ctx) {
    const shell = ctx.stage.parentElement;
    const chrome = shell.querySelectorAll('.home-btn, .mute-btn');
    chrome.forEach(button => { button.hidden = true; button.style.display = 'none'; });
    const frame = document.createElement('iframe');
    frame.title = 'Boo Crew';
    frame.src = 'boo-crew/index.html?child=' + encodeURIComponent(childKey('boo-crew-quiz-v2'));
    frame.allow = 'autoplay';
    Object.assign(frame.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', border: '0' });
    ctx.stage.append(frame);
    const home = document.createElement('button');
    home.type = 'button';
    home.textContent = '⌂';
    home.setAttribute('aria-label', 'Back to Tiny Taps');
    Object.assign(home.style, { position:'absolute', bottom:'max(12px, env(safe-area-inset-bottom))', left:'max(12px, env(safe-area-inset-left))', zIndex:'501', width:'52px', height:'52px', borderRadius:'50%', border:'2px solid #ffdc83', background:'#49308c', color:'#fff', fontSize:'30px', cursor:'pointer' });
    home.addEventListener('click', ctx.exitToMenu);
    shell.append(home);
    return () => { frame.remove(); home.remove(); chrome.forEach(button => { button.hidden = false; button.style.display = ''; }); };
  }
};