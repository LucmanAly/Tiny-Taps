// The crayons: twelve colors and one magic crayon that changes its paint every
// time it is touched. A color is kept as '#0062E0' or as 'magic:rainbow'.

export const PALETTE = [
  { color: '#0062E0', name: 'Blue' },
  { color: '#FF8800', name: 'Orange' },
  { color: '#75D018', name: 'Green' },
  { color: '#FFDE00', name: 'Yellow' },
  { color: '#FF3B94', name: 'Pink' },
  { color: '#FFFFFF', name: 'White' },
  { color: '#BD0D19', name: 'Red' },
  { color: '#000000', name: 'Black' },
  { color: '#8B5CF6', name: 'Purple' },
  { color: '#17B7D6', name: 'Cyan' },
  { color: '#8B5A2B', name: 'Brown' },
  { color: '#D8A17D', name: 'Kashmiri skin tone' },
];

export const MAGIC = [
  { id: 'rainbow', base: '#ff9a3c' },
  { id: 'stars', base: '#343a9a' },
  { id: 'candy', base: '#ff5470' },
  { id: 'leopard', base: '#ffb52e' },
  { id: 'hearts', base: '#ffb3cf' },
  { id: 'gold', base: '#ffcf33' },
];
const RAINBOW = ['#ff4d4d', '#ff9a2e', '#ffe03a', '#57cf5c', '#3fa4ff', '#a05cf0'];
const PREFIX = 'cz-magic-';

const magic = color => (color.startsWith('magic:') ? MAGIC.find(m => m.id === color.slice(6)) : null);
export const isMagic = color => !!magic(color);
// One plain color for drops, sparks and everything else that cannot be a pattern.
export const baseOf = color => { const m = magic(color); return m ? m.base : color.startsWith('magic:') ? '#ffffff' : color; };
export const fillOf = (color, prefix = PREFIX) => { const m = magic(color); return m ? `url(#${prefix}${m.id})` : baseOf(color); };

const star = (x, y, r) => `<path fill="#ffe14a" d="M${Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283 - 1.571, q = i % 2 ? r * 0.45 : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('L')}Z"/>`;
const heart = (x, y, s) => `<path fill="#ff2f6d" transform="translate(${x} ${y}) scale(${s})" d="M0 4C-6 -1 -4 -6 0 -3C4 -6 6 -1 0 4Z"/>`;
const PAINT = {
  rainbow: (id, k) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${54 * k}" y2="${66 * k}" spreadMethod="repeat">${RAINBOW.map((c, i) => `<stop offset="${i / 6 + 0.02}" stop-color="${c}"/><stop offset="${(i + 1) / 6 - 0.02}" stop-color="${c}"/>`).join('')}</linearGradient>`,
  gold: (id, k) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${30 * k}" y2="${46 * k}" spreadMethod="repeat"><stop offset="0" stop-color="#d99a10"/><stop offset=".35" stop-color="#ffd23c"/><stop offset=".5" stop-color="#fffbd6"/><stop offset=".65" stop-color="#ffd23c"/><stop offset="1" stop-color="#d99a10"/></linearGradient>`,
  stars: (id, k) => `<pattern id="${id}" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><path fill="#343a9a" d="M0 0H28V28H0Z"/>${star(8, 9, 6)}${star(21, 21, 4)}<circle cx="22" cy="6" r="1.5" fill="#fff"/><circle cx="6" cy="22" r="1.5" fill="#fff"/></pattern>`,
  hearts: (id, k) => `<pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><path fill="#ffc4da" d="M0 0H26V26H0Z"/>${heart(7, 8, 1.15)}${heart(20, 20, 0.85)}</pattern>`,
  candy: (id, k) => `<pattern id="${id}" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="scale(${k}) rotate(38)"><path fill="#fff" d="M0 0H16V16H0Z"/><path fill="#ff3d5e" d="M0 0H8V16H0Z"/></pattern>`,
  leopard: (id, k) => `<pattern id="${id}" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><path fill="#ffbe3c" d="M0 0H30V30H0Z"/><g fill="#d9821a" stroke="#5a3214" stroke-width="2.6" stroke-dasharray="9 3" stroke-linecap="round"><circle cx="8" cy="9" r="4.4"/><ellipse cx="22" cy="21" rx="5" ry="4"/></g><g fill="#5a3214"><circle cx="21" cy="6" r="1.8"/><circle cx="7" cy="23" r="1.8"/></g></pattern>`,
};
// `k` is how many units of the drawing one unit of a pattern is.
export const magicDefs = (k, only = MAGIC.map(m => m.id), prefix = PREFIX) => only.map(id => PAINT[id](prefix + id, k)).join('');
// Saved pictures stand next to each other, so each keeps paints of its own.
export const ownPaints = (svgText, tag) => svgText.replaceAll(PREFIX, `cz${tag}-`);

/* ---- a crayon with a face ---- */

const INK = '#3a3357';
const light = color => { const n = parseInt(color.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 90; };
export function crayon(color) {
  const m = magic(color), fill = m ? 'url(#czc)' : color, ink = light(baseOf(color)) ? INK : '#ffffff';
  return `<svg viewBox="0 0 60 92" aria-hidden="true">${m ? `<defs>${PAINT[m.id]('czc', 0.62)}</defs>` : ''}
    <path d="M19 26L25 9Q30 2 35 9L41 26Z" fill="${fill}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M7 100V40Q7 26 21 26H39Q53 26 53 40V100Z" fill="${fill}" stroke="${INK}" stroke-width="3.4"/>
    <path d="M14 98V43Q14 35 21 34" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>
    <g class="cz-eyes"><circle cx="22" cy="50" r="7" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="38" cy="50" r="7" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="23" cy="49" r="3.4" fill="${INK}"/><circle cx="39" cy="49" r="3.4" fill="${INK}"/></g>
    <path class="cz-smile" d="M24 62Q30 68 36 62" fill="none" stroke="${m ? INK : ink}" stroke-width="3" stroke-linecap="round"/><path class="cz-laugh" d="M22 60H38Q37 72 30 72Q23 72 22 60Z" fill="#8c3047" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    ${m ? `<path d="M50 8l2.500 5.500 6 .6-4.500 4 1.300 5.900-5.300-3-5.300 3 1.300-5.900-4.500-4 6-.6z" fill="#ffe14a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` : ''}
  </svg>`;
}
