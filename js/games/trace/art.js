// The four water parks, drawn in code: a blue lagoon, a land of sweets around a
// chocolate river, a swamp full of glowing slime and a warm spring in the ice.
// And the four small things that float along the way.

import { hill, palm, pine } from '../../engine/scenery.js';
import { f1, painted, rng } from '../../engine/storybook.js';
import { INK } from './slide.js';

const line = (w = 3, o = 1) => `stroke="${INK}" stroke-width="${f1(w)}" stroke-opacity="${o}" stroke-linejoin="round" stroke-linecap="round"`;
const at = (x, y, s, body, turn = 0) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${turn}) scale(${f1(s * 100) / 100})">${body}</g>`;
const sky = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${f1(i / (stops.length - 1) * 100) / 100}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const stars = (r, w, h, n, u) => Array.from({ length: n }, () => `<circle cx="${f1(r() * w)}" cy="${f1(r() * h)}" r="${f1((0.7 + r() * 1.7) * u)}" fill="#fff" opacity="${f1(0.35 + r() * 0.6)}"/>`).join('');
const puff = (x, y, s, c = '#ffffff', o = 0.95) => at(x, y, s, `<g fill="${c}" opacity="${o}"><circle cx="-44" cy="4" r="24"/><circle cx="-14" cy="-12" r="32"/><circle cx="24" cy="-8" r="28"/><circle cx="52" cy="6" r="20"/><rect x="-66" y="4" width="136" height="24" rx="12"/></g>`);

function lagoon(L) {
  const { w, h, u, pool, tall } = L, H = pool - (tall ? 150 : 70) * u;
  const falls = (x, wide, top) => `<path d="M${f1(x - wide * 0.8)} ${f1(pool + 30)}Q${f1(x - wide * 1.1)} ${f1(top + 30 * u)} ${f1(x - wide * 0.7)} ${f1(top)}H${f1(x + wide * 1.6)}V${f1(pool + 30)}Z" fill="#a98a6c" ${line(3 * u, 0.7)}/><path d="M${f1(x - wide * 0.8)} ${f1(top)}Q${f1(x + wide * 0.3)} ${f1(top - 20 * u)} ${f1(x + wide * 1.6)} ${f1(top - 4 * u)}V${f1(top + 16 * u)}H${f1(x - wide * 0.8)}Z" fill="#8fce6c"/><path d="M${f1(x - wide * 0.34)} ${f1(top + 4 * u)}H${f1(x + wide * 0.4)}V${f1(pool + 30)}H${f1(x - wide * 0.42)}Z" fill="#9adcff"/><path d="M${f1(x - wide * 0.16)} ${f1(top + 12 * u)}V${f1(pool)}M${f1(x + wide * 0.16)} ${f1(top + 20 * u)}V${f1(pool)}" stroke="#ffffff" stroke-width="${f1(5 * u)}" stroke-dasharray="${f1(26 * u)} ${f1(14 * u)}" stroke-linecap="round"/>`;
  const umbrella = `<path d="M0 0V-70" ${line(7)}/><path d="M0 0V-70" stroke="#fff6e8" stroke-width="3"/><path d="M-46 -62Q0 -124 46 -62Q34 -70 23 -62Q12 -70 0 -62Q-12 -70 -23 -62Q-34 -70 -46 -62Z" fill="#ff6f7f" ${line(3)}/><path d="M-23 -62Q-16 -92 0 -93Q16 -92 23 -62Q12 -70 0 -62Q-12 -70 -23 -62Z" fill="#fff6e8" ${line(2)}/>`;
  const castle = `<path d="M-34 0V-24H-28V-30H-20V-24H-14V-44H-8V-50H0V-44H8V-50H16V-24H22V-30H30V-24H34V0Z" fill="#f2cf8e" ${line(3)}/><path d="M-6 0V-14Q1 -22 8 -14V0Z" fill="#b98450"/><path d="M4 -50V-68L18 -62L4 -57" fill="#ffc93a" ${line(2.4)}/>`;
  return `${sky('tzS', ['#6fd0ff', '#b4ebff', '#fdf6d8'])}<rect width="${w}" height="${h}" fill="url(#tzS)"/>
    <g transform="translate(${f1(w * (tall ? 0.5 : 0.3))} ${f1(L.pad.top + 40 * u)})"><circle r="${f1(60 * u)}" fill="#fff3a8" opacity=".5"/><circle r="${f1(38 * u)}" fill="#ffe05a"/></g>
    ${puff(w * 0.2, h * 0.2, 0.8 * u)}${puff(w * 0.84, h * 0.29, 0.62 * u)}${puff(w * 0.12, h * 0.42, 0.5 * u, '#ffffff', 0.7)}
    <rect y="${f1(H + 20 * u)}" width="${w}" height="${f1(h)}" fill="#58c4ea"/><path d="M0 ${f1(H + 36 * u)}H${w}M${f1(w * 0.2)} ${f1(H + 52 * u)}H${f1(w * 0.7)}" stroke="#d6f6ff" stroke-width="${f1(3 * u)}" stroke-dasharray="${f1(30 * u)} ${f1(22 * u)}" stroke-linecap="round" opacity=".8"/>
    ${at(w * 0.3, H + 24 * u, u, `<path d="M-90 0Q-60 -30 -36 -34L-14 -86H16L38 -34Q66 -26 92 0Z" fill="#86c08a" ${line(2.6, 0.55)}/><path d="M-14 -86H16L22 -68Q8 -58 1 -72Q-8 -56 -21 -68Z" fill="#ff8a5a"/>`)}
    ${falls(w - (tall ? 24 : 60) * u, 40 * u, pool - (tall ? 260 : 150) * u)}
    ${hill(w, pool - 34 * u, 10 * u, 2, '#f7dfa4', h + 10)}
    ${palm(w * (tall ? 0.05 : 0.06), pool + 6 * u, (tall ? 250 : 160) * u, 16 * u, 1.25 * u)}${palm(w * (tall ? 0.16 : 0.14), pool + 14 * u, (tall ? 130 : 90) * u, 10 * u, 0.85 * u)}
    ${at(w * 0.8, pool + 4 * u, 0.95 * u, umbrella, 8)}${at(w * 0.62, pool + 6 * u, 0.85 * u, castle)}`;
}

function candy(L) {
  const { w, h, u, pool, tall } = L;
  const lolly = (x, y, s, a, b) => at(x, y, s, `<path d="M0 0V-96" ${line(11)}/><path d="M0 0V-96" stroke="#fffaf0" stroke-width="6"/><circle cy="-128" r="38" fill="${a}" ${line(3.4)}/><path d="M0 -128m-26 0a26 26 0 0 1 52 0a20 20 0 0 1 -40 0a13 13 0 0 1 26 0a6 6 0 0 1 -12 0" fill="none" stroke="${b}" stroke-width="8" stroke-linecap="round"/>`);
  const cane = (x, y, s, turn) => at(x, y, s, `<path d="M0 0V-92Q0 -122 24 -122Q48 -122 48 -96" fill="none" ${line(22)}/><path d="M0 0V-92Q0 -122 24 -122Q48 -122 48 -96" fill="none" stroke="#fffaf0" stroke-width="16" stroke-linecap="round"/><path d="M0 -4V-92Q0 -122 24 -122Q48 -122 48 -96" fill="none" stroke="#ff5f7a" stroke-width="16" stroke-dasharray="12 13"/>`, turn);
  const cake = `<path d="M-90 0V-44Q-90 -58 -76 -58H76Q90 -58 90 -44V0Z" fill="#c98a5a" ${line(3.4)}/><path d="M-90 -36V-44Q-90 -58 -76 -58H76Q90 -58 90 -44V-36Q78 -14 66 -34Q54 -8 40 -32Q26 -12 12 -34Q-2 -10 -16 -32Q-30 -12 -44 -34Q-56 -10 -68 -32Q-80 -18 -90 -36Z" fill="#fff6e8" ${line(2.6)}/><path d="M-56 -58V-92Q-56 -104 -44 -104H44Q56 -104 56 -92V-58Z" fill="#ff9fc0" ${line(3.4)}/><path d="M-56 -84V-92Q-56 -104 -44 -104H44Q56 -104 56 -92V-84Q44 -66 32 -82Q18 -62 4 -82Q-10 -64 -22 -82Q-38 -64 -56 -84Z" fill="#fff6e8" ${line(2.6)}/><circle cy="-116" r="14" fill="#f0324f" ${line(3)}/><path d="M2 -128Q8 -144 22 -146" fill="none" ${line(3)}/>`;
  const drop = (x, y, s, c) => at(x, y, s, `<path d="M-26 0Q-26 -44 0 -44Q26 -44 26 0Z" fill="${c}" ${line(3)}/><path d="M-14 -20Q-10 -32 0 -34" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`);
  return `${sky('tzS', ['#ff9fd0', '#ffc8e0', '#fff0d0'])}<rect width="${w}" height="${h}" fill="url(#tzS)"/>
    ${puff(w * 0.24, h * 0.17, 0.95 * u, '#fff0f8')}${puff(w * 0.86, h * 0.25, 0.7 * u, '#d8f4ff')}${puff(w * 0.1, h * 0.38, 0.55 * u, '#fff8d8')}
    <path d="M${f1(-20)} ${f1(pool - 40 * u)}A${f1(w * 0.62)} ${f1(w * 0.62)} 0 0 1 ${f1(w * 1.22)} ${f1(pool - 40 * u)}" fill="none" stroke="#ffffff" stroke-width="${f1(40 * u)}" opacity=".22"/>
    ${hill(w, pool - (tall ? 130 : 72) * u, 26 * u, 1, '#ffd0e4', h)}${hill(w, pool - (tall ? 86 : 48) * u, 22 * u, 4, '#c9f0dc', h)}
    ${at(w * (tall ? 0.72 : 0.78), pool - (tall ? 74 : 34) * u, (tall ? 0.95 : 0.8) * u, cake)}
    ${lolly(w * (tall ? 0.09 : 0.08), pool - 6 * u, 1.35 * u, '#ff6f9f', '#ffffff')}${lolly(w * 0.24, pool - 26 * u, 0.8 * u, '#8a6bf0', '#ffe05a')}${lolly(w * 0.93, pool - 4 * u, 1.05 * u, '#4fc4d8', '#ffffff')}
    ${hill(w, pool - 30 * u, 9 * u, 2, '#ffe9b8', h + 10)}
    ${cane(w * 0.4, pool + 10 * u, 0.66 * u, -8)}${cane(w * 0.86, pool + 12 * u, 0.6 * u, 10)}
    ${drop(w * 0.2, pool + 8 * u, 0.8 * u, '#ff7a5a')}${drop(w * 0.29, pool + 10 * u, 0.62 * u, '#5fc86a')}${drop(w * 0.68, pool + 10 * u, 0.8 * u, '#ffc93a')}${drop(w * 0.58, pool + 8 * u, 0.55 * u, '#a875ec')}`;
}

function swamp(L) {
  const { w, h, u, pool, tall } = L, r = rng(9);
  const shroom = (x, y, s, c, glow) => at(x, y, s, `<ellipse cy="-52" rx="64" ry="46" fill="${glow}" opacity=".2"/><path d="M-11 0Q-6 -24 -10 -46H10Q6 -24 11 0Z" fill="#f4e4ff" ${line(3)}/><path d="M-44 -42Q-40 -88 0 -88Q40 -88 44 -42Q0 -30 -44 -42Z" fill="${c}" ${line(3.4)}/><circle cx="-18" cy="-60" r="8" fill="#fffbe0"/><circle cx="8" cy="-72" r="6" fill="#fffbe0"/><circle cx="24" cy="-54" r="7" fill="#fffbe0"/>`);
  const tree = (x, s, flip) => at(x, pool + 14 * u, s, `<path d="M-34 0Q-16 -60 -26 -120Q-34 -176 -8 -236Q-46 -210 -76 -222Q-40 -238 -12 -276Q-14 -318 -44 -340Q0 -336 10 -292Q34 -330 74 -326Q32 -300 22 -250Q58 -258 82 -236Q38 -232 18 -200Q14 -120 26 -66Q32 -30 48 0Z" fill="#3a2458" stroke="#24143e" stroke-width="5" stroke-linejoin="round"/><path d="M-4 -128a10 13 0 1 1 1 0" fill="#ffe05a"/><path d="M18 -128a8 11 0 1 1 1 0" fill="#ffe05a"/><circle cx="-3" cy="-140" r="4" fill="#24143e"/><circle cx="18" cy="-139" r="4" fill="#24143e"/>`).replace('scale(', `scale(${flip ? -1 : 1} 1) scale(`);
  let flies = ''; for (let i = 0; i < 18; i++) { const x = r() * w, y = h * (0.2 + r() * 0.5); flies += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(9 * u)}" fill="#d8ff7a" opacity=".22"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(3 * u)}" fill="#f4ffb0"/>`; }
  return `${sky('tzS', ['#1c1048', '#4a2480', '#8a4a9c'])}<rect width="${w}" height="${h}" fill="url(#tzS)"/>${stars(r, w, h * 0.5, 60, u)}
    <circle cx="${f1(w * (tall ? 0.5 : 0.28))}" cy="${f1(L.pad.top + 62 * u)}" r="${f1(70 * u)}" fill="#fff3b8" opacity=".18"/><circle cx="${f1(w * (tall ? 0.5 : 0.28))}" cy="${f1(L.pad.top + 62 * u)}" r="${f1(46 * u)}" fill="#fff3b8"/><g fill="#f0dc94" opacity=".8"><circle cx="${f1(w * (tall ? 0.5 : 0.28) - 14 * u)}" cy="${f1(L.pad.top + 50 * u)}" r="${f1(9 * u)}"/><circle cx="${f1(w * (tall ? 0.5 : 0.28) + 16 * u)}" cy="${f1(L.pad.top + 74 * u)}" r="${f1(7 * u)}"/></g>
    ${hill(w, pool - (tall ? 120 : 60) * u, 30 * u, 3, '#5c3490', h)}${hill(w, pool - (tall ? 70 : 38) * u, 22 * u, 6, '#472a78', h)}
    ${tree(w * (tall ? 0.04 : 0.06), (tall ? 1.15 : 0.72) * u, false)}${tree(w * (tall ? 0.97 : 0.94), (tall ? 0.95 : 0.66) * u, true)}
    ${hill(w, pool - 24 * u, 9 * u, 2, '#3c5a34', h + 10)}
    ${shroom(w * 0.2, pool + 8 * u, 0.95 * u, '#ff5fa8', '#ff8fd0')}${shroom(w * 0.31, pool + 12 * u, 0.6 * u, '#5fd0ff', '#9ae8ff')}${shroom(w * 0.8, pool + 8 * u, 0.82 * u, '#ffb03a', '#ffe08a')}${shroom(w * 0.68, pool + 12 * u, 0.52 * u, '#b48aff', '#dcc8ff')}${flies}`;
}

function ice(L) {
  const { w, h, u, pool, tall } = L, r = rng(4), H = pool - (tall ? 96 : 50) * u;
  const ribbon = (y, c, o) => `<path d="M-9 ${f1(y)}Q${f1(w * 0.25)} ${f1(y - 70 * u)} ${f1(w * 0.5)} ${f1(y)}T${w + 9} ${f1(y - 24 * u)}V${f1(y + 60 * u)}Q${f1(w * 0.75)} ${f1(y + 96 * u)} ${f1(w * 0.5)} ${f1(y + 62 * u)}T-9 ${f1(y + 72 * u)}Z" fill="${c}" opacity="${o}"/>`;
  const berg = (x, s, a, b) => at(x, H + 26 * u, s, `<path d="M-84 0L-58 -66L-30 -84L-8 -132L26 -96L44 -104L86 0Z" fill="${a}" ${line(3, 0.6)}/><path d="M-8 -132L26 -96L14 -40L30 0H-30L-14 -58L-30 -84Z" fill="${b}" opacity=".75"/>`);
  const igloo = `<path d="M-66 0Q-66 -66 0 -66Q66 -66 66 0Z" fill="#eaf6ff" ${line(3.4)}/><path d="M-60 -26H60M-46 -48H46M-30 0V-26M10 0V-26M-10 -26V-48M34 -26V-48M8 -48V-65" fill="none" stroke="#9cc4e4" stroke-width="3"/><path d="M-26 0V-20Q-26 -40 -4 -40Q18 -40 18 -20V0Z" fill="#4a74b8" ${line(3.4)}/>`;
  return `${sky('tzS', ['#0c1c5c', '#1f4f9c', '#6fb8dc'])}<rect width="${w}" height="${h}" fill="url(#tzS)"/>${stars(r, w, h * 0.55, 70, u)}${ribbon(h * 0.2, '#6af0c0', 0.42)}${ribbon(h * 0.33, '#b48aff', 0.32)}
    ${berg(w * 0.16, 1.15 * u, '#b8dcf4', '#e4f4ff')}${berg(w * 0.84, 1.35 * u, '#a4d0f0', '#d8eeff')}${berg(w * 0.5, 0.8 * u, '#c4e2f8', '#eef8ff')}
    <rect y="${f1(H + 22 * u)}" width="${w}" height="${h}" fill="#dcefff"/>${hill(w, pool - 40 * u, 14 * u, 5, '#eef7ff', h + 10)}
    ${pine(w * 0.07, pool - 4 * u, 1.5 * u)}${pine(w * 0.18, pool - 16 * u, 0.95 * u)}${pine(w * 0.95, pool - 2 * u, 1.3 * u)}
    ${at(w * (tall ? 0.74 : 0.8), pool + 4 * u, 0.95 * u, igloo)}${hill(w, pool - 6 * u, 5 * u, 1, '#ffffff', h + 10)}`;
}

const PLACE = { lagoon, candy, swamp, ice };
export const parkArt = (park, L) => ({ vb: [0, 0, L.w, L.h], body: painted(PLACE[park.id](L), { wobble: false, grain: 0.2 }) });

// About 40 across, the middle at 0.
export const SNACKS = {
  duck: { vb: [-25, -25, 50, 50], body: `<path d="M-19 4Q-22 -8 -12 -4Q-4 -2 -2 -4Q-8 -8 -7 -14Q-5 -22 4 -22Q14 -21 14 -11Q14 -6 10 -3Q18 2 15 10Q12 18 0 18H-6Q-17 17 -19 4Z" fill="#ffd93a" ${line(2.6)}/><path d="M13 -14L23 -11L13 -7Z" fill="#ff8a3c" ${line(2.2)}/><circle cx="6" cy="-14" r="2.600" fill="${INK}"/><path d="M-9 5Q-2 10 5 4" fill="none" ${line(2.4)}/>` },
  donut: { vb: [-25, -25, 50, 50], body: `<circle r="19" fill="#e0a060" ${line(2.6)}/><path d="M0 -17Q17 -17 17 0Q18 8 12 11Q8 16 3 14Q-4 18 -9 13Q-17 11 -16 2Q-18 -16 0 -17Z" fill="#ff7fb0"/><circle r="6.500" fill="#fff0d0" ${line(2.4)}/><g stroke-width="3" stroke-linecap="round"><path d="M-10 -9l3 -2M10 8l-3 1" stroke="#fff"/><path d="M6 -12l3 2M-12 4l0 3" stroke="#ffe05a"/><path d="M12 -3l1 3M-4 11l3 1" stroke="#5fd0ff"/></g>` },
  blob: { vb: [-25, -25, 50, 50], body: `<path d="M-19 12Q-20 -4 -13 -9Q-14 -19 -8 -17Q-4 -14 -2 -15Q6 -22 9 -16Q9 -12 12 -8Q21 0 19 12Q17 19 11 15Q6 20 1 15Q-5 20 -9 15Q-17 19 -19 12Z" fill="#c78aff" ${line(2.6)}/><circle cx="0" cy="-3" r="8.500" fill="#fff" ${line(2.2)}/><circle cx="1" cy="-2" r="4" fill="${INK}"/><path d="M-6 9Q0 14 7 9" fill="none" ${line(2.4)}/>` },
  snowman: { vb: [-25, -25, 50, 50], body: `<circle cy="4" r="17" fill="#ffffff" ${line(2.6)}/><path d="M-13 -9Q0 -14 13 -9L11 -13H8V-23H-8V-13H-11Z" fill="#ff5f7a" ${line(2.4)}/><circle cx="-6" cy="1" r="2.400" fill="${INK}"/><circle cx="7" cy="1" r="2.400" fill="${INK}"/><path d="M0 4L11 8L0 9Z" fill="#ff8a3c" ${line(1.8)}/><path d="M-7 12Q0 17 7 12" fill="none" ${line(2.2)}/>` },
};
