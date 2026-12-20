import { pigments, jars } from './palette.js';
import { svg } from './tools.js';

export function potIcon(id) {
  const i=jars.indexOf(id);
  return `<svg viewBox="${i%2*320} ${Math.floor(i/2)*320} 320 320" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" overflow="hidden"><image href="assets/studio/pots.webp" width="640" height="640"/></svg>`;
}
export const mixIcon=svg('<circle cx="35" cy="34" r="26" fill="#f5553e"/><circle cx="66" cy="40" r="26" fill="#ffcc19"/><circle cx="47" cy="66" r="26" fill="#378af3"/><path d="M40 41Q45 17 60 20L60 43Z" fill="#ff8c1a"/>');
export const targetIcon=svg('<circle cx="50" cy="50" r="43" fill="#fa6546" stroke="#ad4b29" stroke-width="3"/><circle cx="50" cy="50" r="33" fill="#fff6df"/><circle cx="50" cy="50" r="22" fill="#fa6546"/><circle cx="50" cy="50" r="12" fill="#ffd853"/>');
export const drop=color=>svg(`<path d="M50 6C46 17 17 43 17 64A33 32 0 0 0 83 64C83 43 54 17 50 6Z" fill="${color}" stroke="#794838" stroke-width="3"/><path d="M30 61Q30 53 40 42" stroke="white" stroke-width="7" opacity=".7" fill="none" stroke-linecap="round"/>`);

export const bowl=`<svg viewBox="0 0 240 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" overflow="visible">
  <defs>
    <linearGradient id="bowl-clay">
      <stop stop-color="#c77935"/><stop offset=".13" stop-color="#fab447"/><stop offset=".33" stop-color="#ffe698"/>
      <stop offset=".63" stop-color="#ffcb5a"/><stop offset=".93" stop-color="#e28a30"/><stop offset="1" stop-color="#ae5c30"/>
    </linearGradient>
    <linearGradient id="bowl-inner" x2="0" y2="1">
      <stop stop-color="#a86542"/><stop offset=".29" stop-color="#e7b177"/><stop offset="1" stop-color="#fff1ce"/>
    </linearGradient>
    <linearGradient id="brush-wood"><stop stop-color="#c86c2c"/><stop offset=".4" stop-color="#ffb94e"/><stop offset="1" stop-color="#ab4e26"/></linearGradient>
    <linearGradient id="brush-band"><stop stop-color="#6d929b"/><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#7399a6"/></linearGradient>
    <clipPath id="wet-paint"><ellipse cx="120" cy="85" rx="93" ry="39"/></clipPath>
  </defs>
  <ellipse cx="120" cy="151" rx="69" ry="12" fill="#204839" opacity=".22"/>
  <path d="M16 78C19 127 55 158 120 158S220 127 224 78Z" fill="url(#bowl-clay)" stroke="#934625" stroke-width="3"/>
  <path d="M23 106C57 148 184 148 217 106L212 116C181 155 59 155 28 116Z" fill="#e76f36"/>
  <ellipse cx="120" cy="81" rx="105" ry="50" fill="#fff2c7" stroke="#ae542b" stroke-width="3"/>
  <ellipse cx="120" cy="81" rx="98" ry="44" fill="url(#bowl-inner)" stroke="#ffc668" stroke-width="3"/>
  <g clip-path="url(#wet-paint)">
    <ellipse cx="120" cy="88" rx="93" ry="39" fill="#fff4d6"/>
    <g class="paint-wells" stroke-width="2.4" stroke-dasharray="5 5" stroke="#c79766" fill="#f6dfb4">
      <ellipse cx="85" cy="87" rx="26" ry="19"/><ellipse cx="155" cy="87" rx="26" ry="19"/>
    </g>
    <g class="wet">
      <ellipse class="puddle" cx="120" cy="85" rx="93" ry="39"/>
      <g transform="translate(120 85) scale(1 .455)">
        <path class="ribbon" d="M-4 2C-14 -13 12 -23 22 -5S17 34 -10 33S-59 13 -46 -20S5 -66 41 -48S94 11 63 47S-45 106 -86 38S-66 -93 -2 -94" fill="none" stroke-width="26" stroke-linecap="round"/>
      </g>
      <path d="M51 73Q61 63 85 61M158 110Q170 108 175 105" fill="none" stroke="white" stroke-width="6" stroke-linecap="round" opacity=".61"/>
    </g>
  </g>
  <g class="brush-arm"><g transform="translate(136 89) rotate(36)">
    <path d="M-8 -31L-6 -94Q0 -108 6 -94L8 -31Z" fill="url(#brush-wood)" stroke="#8f472e" stroke-width="2"/>
    <path d="M-3 -88L-4 -48" stroke="#ffe3a2" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M-11 -14C-12 2 -4 5 8 9Q4 6 10 -14Z" fill="#7c442d"/>
    <path class="tip" d="M-11 -6Q-8 7 8 9Q5 5 9 -5Q5 -9 0 -5T-11 -6Z"/>
    <rect x="-11" y="-36" width="22" height="24" rx="4" fill="url(#brush-band)" stroke="#50717e" stroke-width="2"/>
    <path d="M-10 -18H10M-10 -30H10" stroke="#607681" stroke-width="1.2"/>
  </g></g>
</svg>`;

export function tintBowl(el,pot) {
  const [a,b]=pot.drops;
  const color=pigments[pot.shade || a] || '#fff4d6';
  el.querySelector('.wet').style.opacity=(a || pot.shade) ? 1 : 0;
  el.querySelector('.puddle').setAttribute('fill',color);
  el.querySelector('.ribbon').setAttribute('stroke',b && !pot.shade ? pigments[b] : 'none');
  el.querySelector('.tip').setAttribute('fill',pigments[pot.shade || b || a] || '#633e31');
}
