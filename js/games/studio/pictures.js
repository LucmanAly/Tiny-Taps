// Each sheet keeps its own moving parts and a single, generous paint target.
// The colored region follows currentColor so every shade, even white, works.
const sky=`<path fill="#9ce0f1" d="M9 55C3 31 26 6 57 9Q94 12 91 49Q89 79 53 86Q14 88 9 55"/><g fill="#fff" opacity=".9"><path d="M13 31Q11 26 18 25C20 16 31 18 32 24Q39 23 40 31Z"/><path d="M66 39Q66 34 72 34Q78 21 85 34Q91 34 92 39Z"/></g>`;
const grass=`<path fill="#a8ce68" d="M6 73Q42 58 93 73Q103 86 58 90Q15 92 6 73"/><g fill="none" stroke="#639b4c" stroke-width="1.4"><path d="M12 72l-2 -3m4 3l1 -4M80 85l2 -3m-4 3l-2 -4"/></g>`;
const twinkle=`<path d="M0 -6Q1 -1 5 0Q1 1 0 6Q-1 1 -5 0Q-1 -1 0 -6" fill="#fff88e"/>`;
const stroke='stroke="#503742" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const shine=`<path d="M0 0Q1 -4 6 -6" stroke="#fff" stroke-width="2.2" fill="none" opacity=".75"/>`;
const wheel=x=>`<g transform="translate(${x} 72)"><g class="roll"><circle r="11" fill="#384155" stroke="#402d39" stroke-width="1.9"/><circle r="7" fill="#f7e5ae"/><circle r="3.3" fill="#f38e32"/><path d="M0 -9L0 -6M9 0H6M0 9V6M-9 0H-6" stroke="#626376" stroke-width="2"/></g></g>`;
const water=`<path d="M3 73Q17 67 28 73T55 73T81 73L96 70Q94 93 52 93T3 73" fill="#2d9ed0"/><path d="M12 80Q18 77 27 80M42 85Q48 82 59 85M69 79L81 78" fill="none" stroke="#d4ffff" stroke-width="2.3"/>`;

export const sheets=[
  {name:'car',sound:'beepBeep',art:sky+grass+`
    <ellipse cx="49" cy="81" rx="40" ry="4" fill="#3f683d" opacity=".34"/>
    <g class="drive">
      <g ${stroke}>
        <path d="M10 61Q10 52 19 49L26 33Q29 25 39 25H54Q66 25 74 47L85 51Q91 53 91 63V68Q91 74 85 74H15Q9 74 9 68Z" fill="currentColor"/>
        <path d="M10 63Q51 69 91 60V68Q91 74 85 74H15Q9 74 9 68Z" stroke="none" fill="#b04736" opacity=".19"/>
        <path d="M26 47L32 34Q33 31 41 31H43V47ZM50 31H54Q61 31 68 47H50Z" fill="#8adeee"/>
        <path d="M33 42L39 34M55 43L59 38" stroke="#e4ffff" stroke-width="3"/>
        <path d="M50 51V68M54 54h4" fill="none" stroke-width="1.5"/>
        <rect x="85" y="54" width="7" height="9" rx="3" fill="#ffd764"/>
        <path d="M10 57H15V62H10" fill="#f45939"/>
        <rect x="83" y="66" width="11" height="5" rx="2" fill="#e0edf1"/>
      </g>
      ${wheel(28)}${wheel(71)}
    </g>`},
  {name:'sailboat',sound:'foghorn',art:sky+`
    <g class="sail" ${stroke}>
      <path d="M49 10V66" stroke-width="3.7"/>
      <path d="M48 11L30 15L48 21Z" fill="#ff674c"/>
      <path d="M54 17Q79 32 86 58L54 56Z" fill="currentColor"/>
      <path d="M45 25Q24 37 16 58L45 55Z" fill="currentColor"/>
      <path d="M57 24L58 52L67 52Q59 37 57 24" fill="white" opacity=".42" stroke="none"/>
      <path d="M10 62H91L80 77H21Z" fill="#f9b638"/>
      <path d="M14 69H85" stroke="#cc5e33" stroke-width="3"/>
    </g>`+water},
  {name:'flower',sound:'sprout',art:sky+grass+`
    <g ${stroke}>
      <path d="M49 84Q54 72 49 46" stroke="#377d49" fill="none" stroke-width="5"/>
      <path d="M50 78Q25 78 23 60Q46 60 50 78M52 70Q59 53 77 56Q75 72 52 70Z" fill="#72bf54"/>
      <g class="bloom" transform="translate(50 38)">
        ${Array.from({length:8},(_,i)=>`<ellipse transform="rotate(${i*45})" cy="-18" rx="9.7" ry="14" fill="currentColor"/>`).join('')}
        <circle r="14" fill="#ffd54f"/><path d="M-5 -2V0M5 -2V0M-4 5Q0 9 4 5" fill="none"/>
      </g>
    </g>`},
  {name:'rocket',sound:'jet',art:`
    <path fill="#476ab1" d="M8 57Q5 12 47 7Q87 4 93 49Q91 95 56 92Q11 92 8 57"/>
    <g transform="translate(24 31)">${twinkle}</g><g transform="translate(78 50)">${twinkle}</g>
    <g transform="translate(60 18)">${twinkle}</g>
    <ellipse cx="20" cy="59" rx="9" ry="9" fill="#f6a670"/><ellipse cx="20" cy="59" rx="15" ry="3" transform="rotate(-20 20 59)" fill="none" stroke="#ffdda0" stroke-width="2"/>
    <g transform="rotate(24 50 50)" ${stroke}>
      <g class="launch">
        <path class="flame" d="M43 71Q40 80 50 93Q60 81 57 71Z" fill="#ffd34c" stroke="#fa7426"/>
        <path d="M38 48Q26 57 26 76L43 64M62 48Q74 57 74 76L57 64" fill="#ff694f"/>
        <path d="M39 70Q25 32 50 9Q75 32 61 70Z" fill="currentColor"/>
        <path d="M38 27Q42 16 50 9Q58 16 62 27Z" fill="#ff775d"/>
        <circle cx="50" cy="43" r="10" fill="#fff1bf"/><circle cx="50" cy="43" r="6" fill="#64d4e6"/>
        <rect x="39" y="67" width="22" height="6" rx="2" fill="#e7bf79"/>
      </g>
    </g>`},
  {name:'balloon',sound:'whoosh',art:sky+grass+`
    <g class="float" ${stroke}>
      <path d="M41 60L44 76H56L59 60" fill="none"/>
      <path d="M40 73H60L58 85H42Z" fill="#d78c3f"/>
      <path d="M43 65C-20 -9 120 -9 57 65Z" fill="currentColor"/>
      <path d="M48 65Q23 17 50 10Q77 17 52 65Z" stroke="none" fill="white" opacity=".45"/>
      <path d="M26 38Q33 51 41 40Q50 52 59 40Q67 51 74 38" fill="none" stroke="#e95857"/>
      <g transform="translate(32 27)">${shine}</g>
    </g>`},
  {name:'cupcake',sound:'chime',art:`
    <ellipse cx="50" cy="84" rx="41" ry="8" fill="#8cd9d5"/>
    <g ${stroke}>
      <path d="M19 50H81L73 80Q50 87 27 80Z" fill="#f9c65d"/>
      <path d="M32 57L36 77M44 57L45 78M56 57L55 78M68 57L64 77" stroke="#d78a45" stroke-width="3.4"/>
      <g class="frost">
        <path d="M22 40Q18 29 37 26Q35 21 50 15Q57 22 65 21Q79 26 76 37Q94 45 81 56Q72 61 65 55Q57 62 50 55Q43 62 35 55Q17 64 14 51Q13 42 22 40Z" fill="currentColor"/>
        <path d="M22 40Q37 44 55 35M37 26Q46 30 56 26" opacity=".48" fill="none"/>
        <path d="M50 17Q51 9 59 5" fill="none"/><circle cx="50" cy="18" r="7" fill="#ef4a45"/>
        <path d="M32 31l2 3M65 41l-2 3" stroke="#3eab9c" stroke-width="3"/>
        <path d="M27 45l-2 2M46 48l2 -2M69 31l-3 2" stroke="#e95a62" stroke-width="3"/>
      </g>
    </g>`},
];

export function drawing(sheet,color='#fffefa') {
  return `<svg class="sheet-drawing" viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" style="color:${color}" stroke-linecap="round" stroke-linejoin="round">${sheet.art}</svg>`;
}
