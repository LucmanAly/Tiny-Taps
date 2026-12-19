'use strict';
// Draw the hinged front and each of its moving parts in the same coordinates.
const front=(()=>{
  const pin=(x,y,r=6)=>`<g transform="translate(${x} ${y})"><circle cy="1" r="${r+1}" fill="#612f1d"/><circle r="${r}" fill="url(#stud)"/><circle cx="-2" cy="-2" r="${.27*r}" fill="#fff9ab"/></g>`;
  const seam=x=>`<g transform="translate(${x} 0)">
    <path d="M0 0V520" stroke="#0b363c" stroke-width="6"/>
    <path d="M4 0V520" stroke="#7cffe8" opacity=".48" stroke-width="3"/>
    <path d="M-4 0V520" stroke="#142538" opacity=".2" stroke-width="3"/>
    <path d="M8 58V214m0 32v18m0 86v88" stroke="#a0ffe8" opacity=".15" stroke-width="2"/></g>`;
  const grain=Array.from({length:7},(_,i)=>`<g transform="translate(${i*58} ${i%3*36-20})" stroke="#073543" stroke-width="2.4" opacity=".24">
     <path d="M12 9C31 71 2 210 18 261S16 354 19 418M24 12Q36 100 24 151M9 351Q19 422 7 522M48 31C49 203 34 262 46 377Q52 452 34 512M28 295Q23 272 32 268T36 301T28 295M32 366Q43 445 26 515"/>
     <path d="M29 40Q43 72 34 151M12 242Q30 343 23 386M42 400L41 423" stroke="#9ffff2" stroke-width="2"/></g>`).join('');
  const hinge=y=>`<g transform="translate(-6 ${y})">
    <path d="M0-22Q19-23 31-14L68-12Q98-12 101 0Q94 13 68 12L32 14Q19 24 0 22Z" fill="url(#iron)" stroke="#172235" stroke-width="4"/>
    <path d="M7-17Q22-17 31-10L71-8" stroke="#ad9cbc" stroke-width="3"/>
    <path d="M10 13H25M10-13H25" stroke="#171a33" stroke-width="2"/>
    ${pin(24,0,7)}${pin(74,0,5)}</g>`;
  const paw=x=>`<g transform="translate(${x} 219)" stroke="#341536" stroke-width="4">
    <path d="M-22 0C-27-24 22-29 24-4V4C23 14 15 15 9 10C7 18-5 20-10 12C-17 15-25 11-22 0Z" fill="url(#milk)"/>
    <path d="M9 10V1M-10 11V1" stroke="#9381bf" stroke-width="3"/>
    <path d="M-14-7Q-9-13 0-13" stroke="white"/></g>`;
  const peeper=x=>`<g transform="translate(${x} 171)">
    <g class="peeper">
      <ellipse rx="45" ry="48" fill="url(#milk)" stroke="#190f29" stroke-width="5"/>
      <g class="pupil">
        <ellipse cx="${x<200?6:-6}" cy="3" rx="31" ry="35" fill="var(--iris,#a57af3)"/>
        <ellipse cx="${x<200?6:-6}" cy="0" rx="29" ry="32" fill="#1e1230"/>
        <circle cx="${x<200?-4:-16}" cy="-12" r="10.6" fill="white"/><circle cx="${x<200?15:5}" cy="3" r="5" fill="#fffada"/>
      </g>
    </g>
  </g>`;
  return `<svg aria-hidden="true" viewBox="0 0 400 520" preserveAspectRatio="none" width="100%" height="100%" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <defs>
    <path id="arch" d="M0 525V201A200 200 0 0 1 400 201V525Z"/>
    <clipPath id="frame"><use href="#arch"/></clipPath>
    <radialGradient id="paint" cx=".46" cy=".38" r=".68"><stop stop-color="#38dccc"/><stop offset=".58" stop-color="#13b7ac"/><stop offset="1" stop-color="#066377"/></radialGradient>
    <radialGradient id="shade"><stop stop-color="#2d112f" stop-opacity="0"/><stop offset=".75" stop-color="#2d112f" stop-opacity="0"/><stop offset="1" stop-color="#140834" stop-opacity=".23"/></radialGradient>
    <radialGradient id="stud" cx=".34" cy=".23" r=".8"><stop stop-color="#fffbd3"/><stop offset=".4" stop-color="#ffca53"/><stop offset=".85" stop-color="#cf5b12"/><stop offset="1" stop-color="#fdaa29"/></radialGradient>
    <linearGradient id="brass" x1=".37" x2=".41" y1="0" y2="1"><stop stop-color="#ffe071"/><stop offset=".24" stop-color="#fd9b28"/><stop offset=".53" stop-color="#be501e"/><stop offset=".83" stop-color="#e89428"/><stop offset="1" stop-color="#ffe392"/></linearGradient>
    <linearGradient id="iron" x1="0" x2="0" y2="1"><stop stop-color="#79649c"/><stop offset=".46" stop-color="#373156"/><stop offset="1" stop-color="#1e183a"/></linearGradient>
    <linearGradient id="shineGold" x1=".4" y1="0" x2=".63" y2="1"><stop stop-color="#fffdba"/><stop offset=".23" stop-color="#ffed60"/><stop offset=".51" stop-color="#ffcc23"/><stop offset="1" stop-color="#ff8b06"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="#ffcd26"/><stop offset="1" stop-color="#ffd241" stop-opacity="0"/></radialGradient>
    <path id="bigstar" d="M-9-72Q0-90 9-72L28-35L69-29Q88-26 75-12L44 18L52 60Q54 78 37 69L0 50L-37 69Q-54 78-52 60L-44 18L-75-12Q-88-26-69-29L-28-35Z"/>
  </defs>
  <g clip-path="url(#frame)">
    <use href="#arch" fill="url(#paint)"/>
    ${grain}${[56,114,171,229,286,344].map(seam).join('')}
    <use href="#arch" fill="url(#shade)" stroke="#193644" stroke-width="7"/>
    <path d="M13 494V199A187 187 0 0 1 387 199V494" stroke="#032937" stroke-width="16" opacity=".43"/>
    <path d="M9 502V199A191 191 0 0 1 391 199V502" stroke="#0b6c72" stroke-width="15"/>
    <path d="M16 502V199A184 184 0 0 1 384 199V502" stroke="#6cfad8" stroke-width="3" opacity=".68"/>
    <path d="M-2 492H402V519H-2Z" fill="#08777e" stroke="#053749" stroke-width="5"/>
    <path d="M0 496H399M4 515H397" stroke="#57ccc0" stroke-width="3"/>
    ${hinge(283)}${hinge(444)}
    ${[34,125,272,366].map(x=>pin(x,505,6)).join('')}
    <g stroke="#5c291d">
      <rect x="60" y="113" width="280" height="128" rx="62" fill="#101a41" stroke="none" opacity=".46"/>
      <rect x="60" y="103" width="280" height="129" rx="63" stroke-width="5" fill="url(#brass)"/>
      <rect x="64" y="107" width="272" height="120" rx="60" stroke="#ffe58a" stroke-width="2"/>
      <rect x="75" y="118" width="250" height="99" rx="49.5" fill="#1c102e" stroke-width="4"/>
      <path d="M98 196Q200 163 302 196Q291 215 272 215H127Q106 215 98 196" fill="#31184d" stroke="none"/>
    </g>
    ${pin(105,115,4)}${pin(295,115,4)}${pin(68,169,4)}${pin(332,169,4)}
    <g class="look">${peeper(151)}${peeper(249)}</g>
    ${paw(103)}${paw(296)}
    <g transform="translate(200 65)">
      <use href="#star" fill="url(#brass)" stroke="#753523" stroke-width="3" transform="scale(.85)"/>
      <path d="M-31 3L-49 0M31 3L49 0" stroke="#f6c65e" stroke-width="5"/>
    </g>
    <g transform="translate(200 350)">
      <circle class="halo" r="123" fill="url(#glow)"/>
      <circle cy="7" r="79" fill="#112242" opacity=".53"/>
      <circle r="77" fill="url(#brass)" stroke="#693220" stroke-width="4"/>
      <circle r="66" fill="url(#iron)" stroke="#642839" stroke-width="4"/>
      <circle r="58" fill="#4a2061" stroke="#211c39" stroke-width="4"/>
      <g class="knocker">
        <use href="#bigstar" y="9" fill="#b94914" stroke="#672021" stroke-width="8"/>
        <use href="#bigstar" fill="url(#shineGold)" stroke="#fffea6" stroke-width="5"/>
        <path d="M-62-17L-32-22Q-24-22-19-29M-12-40L-1-61" stroke="#fff" stroke-width="8"/>
        <path d="M-39 57L0 37L40 57M45 4L63-12" stroke="#ffb128" stroke-width="6"/>
        <path d="M-32-1Q0-10 31-3" stroke="#ffeb6e" stroke-width="6" opacity=".45"/>
      </g>
      <use href="#shine" class="flash" fill="white" transform="translate(52 -36) scale(.82)"/>
      <use href="#shine" class="flash" fill="#fffba3" transform="translate(-61 47) scale(.56)"/>
    </g>
    <g transform="translate(349 344)">
      <rect x="-14" y="-32" width="28" height="73" rx="14" fill="url(#brass)" stroke="#602821" stroke-width="3"/>
      <path d="M-3 21A6 6 0 1 1 3 21L5 31H-5Z" fill="#411730"/>
      <circle cy="-7" r="23" fill="#80324a" opacity=".45"/>
      <circle cy="-12" r="23" fill="url(#stud)" stroke="#60241a" stroke-width="4"/>
      <path d="M-13-16Q-10-25-3-25" stroke="#fffaaf" stroke-width="5"/>
    </g>
  </g></svg>`;
})();
const pointerArt=svg(`<g transform="rotate(-23 52 56)" stroke="#402044" stroke-width="4">
  <rect x="36" y="81" width="49" height="14" rx="7" fill="url(#yellow)"/>
  <path d="M37 82C30 75 24 67 17 54C12 45 23 39 31 47L37 54V16C37 4 52 4 52 16L53 41C56 33 67 34 67 43C73 36 82 40 82 48C86 43 96 47 95 57C94 66 90 76 82 82Z" fill="url(#milk)"/>
  <path d="M39 68L33 60M53 42V49M67 43V51M82 48V54" stroke="#9972af" stroke-width="3"/>
  </g>`,'0 0 108 106','glove');
