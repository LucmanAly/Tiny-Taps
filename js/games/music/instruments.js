// The ten instruments, drawn in code. One unit is 1/200 of the square picture of
// the animal that plays them; 0,0 is the point that goes to its mouth, its chest
// or the floor before it. `icon` is how one looks lying there with nobody.

import { f1, painted } from '../../engine/storybook.js';

export const INK = '#3a3357';
const line = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const art = (vb, body) => ({ vb, body: painted(body, { wobble: false, grain: 0.22 }) });
const GOLD = '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".45" stop-color="#ffc93a"/><stop offset="1" stop-color="#d98a1c"/></linearGradient>';
export const RAINBOW = ['#f04e3e', '#ff8c2e', '#ffcf3d', '#4db84d', '#2ba49a', '#3d7ef0', '#9b5fe0', '#ff9fce'];

const drum = (x, y, rx, h, a, b, tilt = 0.32) => { const ry = rx * tilt; return `<path d="M${x - rx} ${y}V${y + h}A${rx} ${ry} 0 0 0 ${x + rx} ${y + h}V${y}Z" fill="${a}" ${line()}/><path d="M${x - rx * 0.62} ${y + ry * 0.8}V${y + h + ry * 0.75}" stroke="#fff" stroke-width="5" opacity=".4" stroke-linecap="round"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${b}" ${line()}/>`; };
const star = (x, y, r, c) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283 - 1.571, d = i % 2 ? r * 0.46 : r; return `${f1(x + Math.cos(a) * d)} ${f1(y + Math.sin(a) * d)}`; }).join('L')}Z" fill="${c}" ${line(2.4)}/>`;

const ART = {
  drums: art([-104, -132, 208, 140], `
    <path d="M-80 -112L-66 2M80 -114L70 2" ${line(4)}/><g fill="#ffc93a" ${line(2.8)}><ellipse cx="-78" cy="-113" rx="25" ry="7.500" transform="rotate(-12 -78 -113)"/><ellipse cx="79" cy="-115" rx="25" ry="7.500" transform="rotate(12 79 -115)"/></g>
    ${drum(-31, -92, 25, 22, '#ff5f7a', '#fff6e8')}${drum(31, -92, 25, 22, '#ff5f7a', '#fff6e8')}
    ${drum(66, -52, 29, 44, '#ff5f7a', '#fff6e8')}${drum(-66, -50, 27, 26, '#ffd23f', '#fff6e8')}
    <circle cx="0" cy="-41" r="46" fill="#d8324f" ${line(3.4)}/><circle cx="0" cy="-41" r="37" fill="#fff6e8" ${line(2.6)}/>${star(0, -40, 23, '#ffc93a')}
    <path d="M-34 -9L-44 4M34 -9L44 4" ${line(5)}/>`),
  plate: art([-46, -20, 92, 40], `${GOLD}<ellipse rx="42" ry="14" fill="url(#gold)" ${line(3)}/><ellipse rx="28" ry="8" fill="none" stroke="#c57a14" stroke-width="1.600" opacity=".7"/><ellipse cy="-3" rx="11" ry="5" fill="#ffe88a" ${line(2)}/>`),
  guitar: art([-52, -96, 170, 146], `
    <g transform="rotate(-32)"><path d="M26 -8H112V8H26Z" fill="#8a5733" ${line(3)}/><path d="M108 -13L136 -10V9L108 12Z" fill="#3d7ef0" ${line(3)}/><g fill="#ffd23f" ${line(1.6)}><circle cx="115" cy="-15" r="3.600"/><circle cx="126" cy="-13.500" r="3.600"/><circle cx="115" cy="14.500" r="3.600"/><circle cx="126" cy="13" r="3.600"/></g>
    <path d="M-44 -6Q-60 -44 -18 -36Q2 -30 18 -40Q46 -46 34 -14Q28 0 34 14Q44 46 14 38Q-4 30 -20 37Q-58 42 -44 -6Z" fill="#3d9ef5" ${line(3.4)}/><path d="M-34 -12Q-42 -32 -18 -27" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>
    <path d="M-22 20Q0 10 18 22Q22 30 12 30Q-4 22 -18 28Z" fill="#fff" opacity=".85"/><rect x="-22" y="-10" width="8" height="20" rx="3" fill="${INK}"/><rect x="2" y="-10" width="6" height="20" rx="3" fill="${INK}"/><path d="M-18 -5H120M-18 0H122M-18 5H120" stroke="#fff6d8" stroke-width="1.500"/><path d="M42 -7V7M56 -7V7M70 -7V7M84 -7V7M98 -7V7" stroke="#e8d0a0" stroke-width="2"/></g>`),
  tuba: art([-62, -140, 136, 196], `${GOLD}
    <path d="M22 -96Q26 -30 34 4Q40 46 0 47Q-46 47 -42 10Q-38 -24 -2 -20Q24 -14 18 8Q10 24 -6 16" fill="none" stroke="${INK}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 -96Q26 -30 34 4Q40 46 0 47Q-46 47 -42 10Q-38 -24 -2 -20Q24 -14 18 8Q10 24 -6 16" fill="none" stroke="#ffc93a" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M18 -92Q24 -30 30 2" fill="none" stroke="#fff0a0" stroke-width="5" stroke-linecap="round"/><path d="M12 -78Q8 -108 -24 -122H70Q38 -108 34 -78Q23 -72 12 -78Z" fill="url(#gold)" ${line(3.4)}/><ellipse cx="23" cy="-122" rx="48" ry="14" fill="#e09a24" ${line(3.4)}/><ellipse cx="23" cy="-120" rx="32" ry="8" fill="#8a4f14"/>
    <g fill="#fff6e8" ${line(2.4)}><circle cx="-26" cy="-22" r="6"/><circle cx="-10" cy="-27" r="6"/><circle cx="6" cy="-24" r="6"/></g>`),
  trumpet: art([-128, -40, 138, 70], `${GOLD}
    <path d="M2 0H-92" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M-26 0V20Q-26 25 -34 25H-66Q-74 25 -74 18V0" fill="none" stroke="${INK}" stroke-width="13"/><path d="M-26 0V20Q-26 25 -34 25H-66Q-74 25 -74 18V0" fill="none" stroke="#ffb62a" stroke-width="7"/><path d="M0 0H-92" stroke="#ffc93a" stroke-width="9" stroke-linecap="round"/>
    <path d="M-84 -5Q-104 -8 -118 -30V31Q-104 9 -84 6Z" fill="url(#gold)" ${line(3)}/><ellipse cx="-118" cy="0" rx="8" ry="30" fill="#e09a24" ${line(3)}/><rect x="0" y="-6" width="7" height="12" rx="3" fill="#fff0a0" ${line(2.4)}/>
    <g fill="#fff6e8" ${line(2.2)}><rect x="-42" y="-16" width="8" height="18" rx="3"/><rect x="-54" y="-16" width="8" height="18" rx="3"/><rect x="-66" y="-16" width="8" height="18" rx="3"/></g><path d="M-20 -2H-84" stroke="#fff6c8" stroke-width="2.600" stroke-linecap="round"/>`),
  piano: art([-100, -96, 200, 102], `
    <path d="M-86 -34L-80 2M86 -34L80 2" ${line(9)}/><path d="M-94 -70Q-96 -88 -80 -90H80Q96 -88 94 -70V-38Q94 -28 82 -28H-82Q-94 -28 -94 -38Z" fill="#9b5fe0" ${line(3.4)}/><path d="M-82 -40H82" stroke="#c9a0ff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <path d="M-86 -82H86L90 -54H-90Z" fill="#fffaf0" ${line(3)}/>${Array.from({ length: 9 }, (_, i) => { const a = -86 + 172 * (i + 1) / 10, b = -90 + 180 * (i + 1) / 10; return `<path d="M${a} -82L${b} -54" ${line(1.8)}/>`; }).join('')}${[1, 2, 4, 5, 6, 8, 9].map(i => { const a = -86 + 172 * i / 10; return `<path d="M${a - 5} -82H${a + 5}L${a + 5.500} -66H${a - 5.500}Z" fill="${INK}"/>`; }).join('')}
    ${star(-62, -40, 7, '#ffd23f')}${star(0, -40, 7, '#ffd23f')}${star(62, -40, 7, '#ffd23f')}`),
  xylo: art([-104, -92, 208, 98], `
    <path d="M-78 -40L-90 3M78 -48L88 3" ${line(7)}/><path d="M-96 -66L92 -70M-92 -40L86 -50" stroke="#a26a3c" stroke-width="9" stroke-linecap="round"/>
    ${RAINBOW.map((c, i) => { const x = -88 + i * 25, half = 27 - i * 1.7; return `<rect x="${f1(x - 10)}" y="${f1(-56 - half)}" width="21" height="${f1(half * 2)}" rx="8" fill="${c}" ${line(3)}/><path d="M${f1(x - 4)} ${f1(-56 - half + 8)}V${f1(-56 + half - 12)}" stroke="#fff" stroke-width="4" opacity=".55" stroke-linecap="round"/><circle cx="${x}" cy="-66" r="1.900" fill="${INK}"/>`; }).join('')}`),
  accordion: art([-78, -42, 156, 84], `
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${-40 + i * 9} -34L${-35.500 + i * 9} -28V28L${-40 + i * 9} 34L${-31 + i * 9} 34L${-35.500 + i * 9 + 9} 28V-28L${-31 + i * 9} -34Z" fill="${i % 2 ? '#ffe9a8' : '#ff9f3c'}" ${line(1.8)}/>`).join('')}
    <rect x="-74" y="-38" width="38" height="76" rx="9" fill="#2ba49a" ${line(3.4)}/><rect x="42" y="-38" width="32" height="76" rx="9" fill="#2ba49a" ${line(3.4)}/>
    <path d="M-68 -30H-54V30H-68Z" fill="#fffaf0" ${line(2)}/><path d="M-68 -18H-54M-68 -6H-54M-68 6H-54M-68 18H-54" ${line(1.500)}/><g fill="#ffd23f" ${line(1.8)}><circle cx="58" cy="-24" r="4.500"/><circle cx="58" cy="-8" r="4.500"/><circle cx="58" cy="8" r="4.500"/><circle cx="58" cy="24" r="4.500"/></g>`),
  shaker: art([-24, -58, 48, 104], `<path d="M0 4V40" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M0 4V40" stroke="#ffd23f" stroke-width="7.500" stroke-linecap="round"/><ellipse cy="-26" rx="20" ry="28" fill="#4db84d" ${line(3.2)}/><path d="M-19 -32Q0 -22 19 -32L18 -20Q0 -10 -18 -20Z" fill="#ffd23f" ${line(1.800)}/><path d="M-10 -44Q-6 -50 0 -50" stroke="#fff" stroke-width="4.500" fill="none" stroke-linecap="round" opacity=".75"/>`),
  mic: art([-20, -22, 40, 56], `<path d="M-9 8L-5 32H5L9 8Z" fill="${INK}" ${line(2)}/><circle cy="-3" r="16" fill="#dfe6f2" ${line(3.200)}/><path d="M-13 -9H13M-15 -1H15M-12 7H12M-7 -16V11M0 -18V13M7 -16V11" stroke="#8f9bb8" stroke-width="1.600"/><path d="M-15 6H15" stroke="#ffc93a" stroke-width="5"/><circle cx="-5" cy="-9" r="3.500" fill="#fff" opacity=".9"/>`),
};
const nest = (key, t) => `<g transform="${t}">${ART[key].body.replaceAll('id="art"', '').replace(/<use[^>]*>/g, '')}</g>`;
ART.maracasIcon = art([-78, -66, 156, 132], nest('shaker', 'translate(-30 8) rotate(-24) scale(1.25)') + nest('shaker', 'translate(30 8) rotate(24) scale(1.25)'));
ART.cymbalsIcon = art([-78, -70, 156, 140], nest('plate', 'translate(-26 0) rotate(68) scale(1.45)') + nest('plate', 'translate(28 0) rotate(112) scale(1.45)'));
ART.micIcon = art([-52, -76, 104, 152], `<path d="M0 -20V66M-34 68Q0 50 34 68" ${line(8)}/>${nest('mic', 'translate(0 -36) scale(1.7)')}`);
export const INSTRUMENT_ART = ART;

// How each is held: where its 0,0 goes, how high the player is lifted behind it,
// where the paws are (in the drawing's own units) and how they move, `big` for
// how large it is, and the picture that stands for it alone.
export const HOLD = {
  drums: { at: 'floor', lift: 52, paws: [[-30, -112], [34, -110]], move: 'beat', sticks: '#ffe0a0', icon: 'drums' },
  piano: { at: 'floor', lift: 40, paws: [[-40, -76], [40, -76]], move: 'beat', icon: 'piano' },
  xylo: { at: 'floor', lift: 34, paws: [[-52, -90], [22, -90]], move: 'beat', sticks: '#ff5f7a', icon: 'xylo' },
  guitar: { at: 'belly', paws: [[-8, 4], [62, -40]], move: 'strum', icon: 'guitar' },
  tuba: { at: 'belly', off: [26, 6], paws: [[-22, -14], [34, 6]], move: 'press', icon: 'tuba', pipe: [-8, 14] },
  trumpet: { at: 'mouth', paws: [[-50, -16], [-34, 26]], move: 'press', icon: 'trumpet', rot: 0.16 },
  accordion: { at: 'belly', paws: [[-66, 6], [66, 6]], move: 'squeeze', icon: 'accordion' },
  maracas: { at: 'belly', move: 'shake', icon: 'maracasIcon' },
  cymbals: { at: 'belly', move: 'clang', icon: 'cymbalsIcon' },
  mic: { at: 'mouth', move: 'sing', icon: 'micIcon' },
};

