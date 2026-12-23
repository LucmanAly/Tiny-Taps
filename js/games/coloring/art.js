// The worlds behind the pictures, each drawn twice from the same lines: like a page
// of a coloring book, and in full color. Everything big stands along the edges,
// because the picture itself fills the middle.

const f = n => Math.round(n * 10) / 10;

function kit(L, colored) {
  const { u } = L, ink = colored ? '#3a3357' : '#b4aecb', sw = f((colored ? 3.6 : 3) * u);
  const c = fill => (colored ? fill : '#ffffff');
  const at = (x, y, s, body, flip = 1) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * flip * 100) / 100} ${f(s * 100) / 100})" stroke-width="${f(sw / s)}">${body}</g>`;
  const p = (d, fill, more = '') => `<path d="${d}" fill="${fill === 'none' ? 'none' : c(fill)}" ${more}/>`;
  const o = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill === 'none' ? 'none' : c(fill)}" ${more}/>`;
  const wrap = (sky, body) => ({ vb: [0, 0, L.w, L.h], body: `${sky}<g stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</g>` });
  const sky = (a, b) => (colored ? `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${L.w}" height="${L.h}" fill="url(#s)"/>` : `<rect width="${L.w}" height="${L.h}" fill="#fffdf8"/>`);
  return { c, at, p, o, wrap, sky, u, ink };
}
const ray = (n, r0, r1) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return `M${f(Math.cos(a) * r0)} ${f(Math.sin(a) * r0)}L${f(Math.cos(a) * r1)} ${f(Math.sin(a) * r1)}`; }).join('');
const cloud = (k, fill = '#ffffff') => k.p('M-52 14Q-66 -8 -40 -14Q-34 -38 -8 -30Q12 -46 28 -24Q56 -26 54 0Q64 16 44 18H-40Q-50 20 -52 14Z', fill);
const flower = (k, col) => `${k.p('M0 0V-34', 'none')}${k.p('M0 -8Q14 -22 20 -8Q10 0 0 -8Z', '#6fc95a')}${[0, 1, 2, 3, 4].map(i => k.o(f(Math.cos(i * 1.257 - 1.57) * 11), f(-44 + Math.sin(i * 1.257 - 1.57) * 11), 8, col)).join('')}${k.o(0, -44, 6.500, '#ffd93a')}`;
const tree = k => `${k.p('M-9 0V-40H9V0Z', '#a86a3a')}${k.p('M-44 -44Q-62 -74 -36 -88Q-34 -122 0 -120Q34 -122 36 -88Q62 -74 44 -44Q0 -24 -44 -44Z', '#5dbb4d')}${k.o(-18, -70, 6, '#ff5a4f')}${k.o(14, -88, 6, '#ff5a4f')}${k.o(20, -58, 6, '#ff5a4f')}`;
const hill = (k, w, y, h, bot, fill, seed) => k.p(`M-10 ${f(y)}Q${f(w * (0.2 + seed * 0.1))} ${f(y - h)} ${f(w * 0.5)} ${f(y - h * 0.2)}T${f(w + 10)} ${f(y - h * 0.4)}V${f(bot)}H-10Z`, fill);
const star = (k, r, fill = '#ffe14a') => k.p(`M${Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283 - 1.571, q = i % 2 ? r * 0.46 : r; return `${f(Math.cos(a) * q)} ${f(Math.sin(a) * q)}`; }).join('L')}Z`, fill);

const DRAW = {
  meadow(L, k) {
    const { w, h, floor, u } = L, G = floor;
    const house = `${k.p('M-40 0V-52H40V0Z', '#ffe0a8')}${k.p('M-52 -50L0 -94L52 -50Z', '#ff6a55')}${k.p('M-10 0V-30Q0 -40 10 -30V0Z', '#a86a3a')}${k.p('M18 -40H34V-24H18Z', '#8fdcff')}${k.p('M-34 -40H-18V-24H-34Z', '#8fdcff')}${k.p('M22 -74V-96H34V-64', '#ffb03a')}`;
    return k.wrap(k.sky('#7fd4ff', '#e4f8ff'), `
      ${k.at(w * 0.86, L.page.y0 + 66 * u, u, `${k.p(ray(12, 42, 56), 'none')}${k.o(0, 0, 32, '#ffd93a')}${k.p('M-11 -5v1M11 -5v1M-10 8Q0 17 10 8', 'none')}`)}
      ${k.p(`M${f(w * -0.1)} ${f(G * 0.62)}Q${f(w * 0.5)} ${f(G * 0.16)} ${f(w * 1.1)} ${f(G * 0.62)}`, 'none')}
      ${['#ff5a5a', '#ffb13a', '#ffe64a', '#6fd06a', '#54b4ff'].map((c, i) => `<path d="M${f(w * (-0.1 + i * 0.022))} ${f(G * (0.62 + i * 0.012))}Q${f(w * 0.5)} ${f(G * (0.16 + i * 0.05))} ${f(w * (1.1 - i * 0.022))} ${f(G * (0.62 + i * 0.012))}" fill="none" stroke="${k.c(c)}" stroke-width="${f(G * 0.021)}"/>`).join('')}
      ${k.at(w * 0.16, L.page.y0 + 88 * u, u * 0.95, cloud(k))}${k.at(w * 0.62, L.page.y0 + 150 * u, u * 0.7, cloud(k))}
      ${hill(k, w, G * 0.7, G * 0.16, h, '#a6e07c', 0.4)}
      ${k.at(w * 0.14, G * 0.66, u * 1.05, house)}${k.at(w * 0.9, G * 0.69, u * 1.1, tree(k))}
      ${hill(k, w, G * 0.86, G * 0.1, h, '#7fd062', 1.6)}
      ${[0.07, 0.24, 0.44, 0.66, 0.83, 0.96].map((x, i) => k.at(w * x, G * (0.985 - (i % 2) * 0.045), u * (0.95 + (i % 3) * 0.12), flower(k, ['#ff7aa8', '#ffffff', '#b98cff', '#ff9a3c', '#6cc4ff', '#ff7aa8'][i]))).join('')}`);
  },
  sea(L, k) {
    const { w, h, floor, u } = L, G = floor;
    const fish = c => `${k.p('M26 0L48 -16Q42 0 48 16Z', c)}${k.p('M-34 0Q-14 -26 28 0Q-14 26 -34 0Z', c)}${k.o(-16, -4, 3, '#3a3357')}`;
    const weed = (c, n) => Array.from({ length: n }, (_, i) => k.p(`M${i * 18} 0Q${i * 18 - 16} -26 ${i * 18 + 2} -48T${i * 18} ${-86 - (i % 2) * 22}Q${i * 18 + 18} -62 ${i * 18 + 10} -40T${i * 18 + 12} 0Z`, c)).join('');
    const coral = c => k.p('M-8 0V-30Q-36 -34 -34 -62Q-24 -70 -20 -58Q-20 -46 -8 -46V-84Q0 -96 8 -84V-58Q22 -58 22 -76Q32 -86 36 -74Q38 -46 8 -38V0Z', c);
    const wreck = `${k.p('M-58 0L-66 -34H60L48 0Z', '#b9793f')}${k.p('M-8 -34V-96', 'none')}${k.p('M-6 -94Q34 -72 -6 -46Z', '#fff2cf')}${k.o(-36, -17, 7, '#8fdcff')}${k.o(-8, -17, 7, '#8fdcff')}${k.o(20, -17, 7, '#8fdcff')}`;
    const crab = `${k.p('M-28 -14Q-46 -20 -44 -38M28 -14Q46 -20 44 -38', 'none')}${k.o(-44, -42, 8, '#ff5a4f')}${k.o(44, -42, 8, '#ff5a4f')}${k.p('M-32 -6Q-32 -34 0 -34Q32 -34 32 -6Q0 6 -32 -6Z', '#ff5a4f')}${k.o(-9, -38, 6, '#ffffff')}${k.o(9, -38, 6, '#ffffff')}`;
    return k.wrap(k.sky('#55d0f5', '#1478c9'), `
      ${k.p(`M-10 ${f(L.page.y0 + 34 * u)}${Array.from({ length: 10 }, () => `q${f(w / 18)} ${f(18 * u)} ${f(w / 9)} 0`).join('')}V-20H-20Z`, '#c9f3ff')}
      ${[[0.1, 0.36, 15], [0.2, 0.3, 9], [0.88, 0.42, 13], [0.93, 0.35, 8], [0.8, 0.31, 6], [0.06, 0.55, 8]].map(([x, y, r]) => `${k.o(f(w * x), f(G * y), f(r * u), '#a9ecff')}`).join('')}
      ${k.at(w * 0.2, L.page.y0 + 128 * u, u * 1.05, fish('#ffb03a'))}${k.at(w * 0.8, L.page.y0 + 104 * u, u * 0.9, fish('#ff7aa8'), 1)}
      ${hill(k, w, G * 0.8, G * 0.08, h, '#f0c883', 0.6)}
      ${k.at(w * 0.82, G * 0.79, u * 1.05, wreck)}${k.at(w * 0.04, G * 0.82, u * 1.25, weed('#3fbf6a', 3))}
      ${hill(k, w, G * 0.93, G * 0.05, h, '#ffe0a0', 1.8)}
      ${k.at(w * 0.2, G * 0.98, u * 1.1, coral('#ff6f91'))}${k.at(w * 0.95, G * 0.99, u * 1.15, coral('#b98cff'))}${k.at(w * 0.62, G * 0.985, u * 0.95, crab)}
      ${k.at(w * 0.4, G * 0.99, u * 0.9, star(k, 24, '#ff9a3c'))}`);
  },
  space(L, k) {
    const { w, h, floor, u } = L, G = floor;
    const rocket = `${k.p('M-20 14L-40 40L-16 34ZM20 14L40 40L16 34Z', '#ff5a5a')}${k.p('M-22 34Q-28 -26 0 -62Q28 -26 22 34Z', '#f4f1ff')}${k.o(0, -10, 11, '#6cc4ff')}${k.p('M-14 36Q-8 74 0 82Q8 74 14 36Z', '#ffb03a')}`;
    const saucer = `${k.p('M-26 -8Q-24 -40 0 -40Q24 -40 26 -8Z', '#b8f0ff')}${k.o(-7, -22, 4, '#3a3357')}${k.o(7, -22, 4, '#3a3357')}${k.p('M-54 0Q-40 -16 0 -16Q40 -16 54 0Q40 18 0 18Q-40 18 -54 0Z', '#8ee06a')}${k.o(-30, 1, 4.500, '#ffe14a')}${k.o(0, 6, 4.500, '#ff7aa8')}${k.o(30, 1, 4.500, '#ffe14a')}`;
    const saturn = `${k.o(0, 0, 32, '#ffb03a')}${k.p('M-30 -8Q0 4 31 -6M-28 12Q0 22 28 12', 'none')}${k.p('M-31 4Q-66 22 -58 28Q-40 36 10 14Q62 -10 58 -22Q52 -28 30 -12Q56 -20 44 -10Q24 6 -8 16Q-46 28 -31 4Z', '#ff8fc0')}`;
    return k.wrap(k.sky('#1d1450', '#6a3fb5'), `
      ${[[0.08, 0.3], [0.5, 0.17], [0.93, 0.46], [0.3, 0.22], [0.72, 0.27], [0.05, 0.62], [0.95, 0.68], [0.42, 0.3], [0.62, 0.36]].map(([x, y], i) => k.at(w * x, G * y, u, star(k, 7 + (i % 3) * 4))).join('')}
      ${k.at(w * 0.17, L.page.y0 + 118 * u, u * 1.05, saturn)}${k.at(w * 0.86, L.page.y0 + 122 * u, u, `<g transform="rotate(24)">${rocket}</g>`)}
      ${hill(k, w, G * 0.84, G * 0.09, h, '#c9b8f0', 0.5)}
      ${k.at(w * 0.14, G * 0.76, u * 1.05, saucer)}
      ${hill(k, w, G * 0.94, G * 0.05, h, '#e6dcff', 1.7)}
      ${[[0.12, 0.965, 22], [0.4, 0.985, 16], [0.66, 0.96, 26], [0.92, 0.985, 18]].map(([x, y, r]) => `<ellipse cx="${f(w * x)}" cy="${f(G * y)}" rx="${f(r * 1.5 * u)}" ry="${f(r * 0.5 * u)}" fill="${k.c('#b5a2e2')}"/>`).join('')}
      ${k.at(w * 0.87, G * 0.86, u * 1.05, `${k.p('M0 0V-66', 'none')}${k.p('M2 -66H44L34 -52L44 -38H2Z', '#ff5a8a')}`)}`);
  },
  volcano(L, k) {
    const { w, h, floor, u } = L, G = floor;
    const palm = `${k.p('M-8 0Q-2 -44 -14 -86L0 -88Q14 -44 10 0Z', '#c98d4a')}${[[-60, -78], [-46, -112], [-4, -130], [38, -114], [50, -80]].map(([x, y]) => k.p(`M-6 -88Q${x * 0.4} ${y - 20} ${x} ${y}Q${x * 0.5} ${y + 12} -6 -88Z`, '#4fbf5a')).join('')}${k.o(-12, -80, 7, '#8a5733')}${k.o(4, -80, 7, '#8a5733')}`;
    const egg = `${k.p('M-24 0Q-34 -50 0 -58Q34 -50 24 0Q0 8 -24 0Z', '#fff1cf')}${k.o(-8, -34, 6, '#6cc4ff')}${k.o(10, -20, 7, '#ff9a3c')}${k.o(-8, -10, 4, '#8ee06a')}`;
    const fern = `${k.p('M0 0Q-34 -20 -40 -52Q-12 -40 0 0Q0 -46 14 -66Q24 -36 0 0Q22 -30 48 -34Q36 -6 0 0Z', '#7fd062')}`;
    return k.wrap(k.sky('#ffb27a', '#ffeec2'), `
      ${k.at(w * 0.14, L.page.y0 + 80 * u, u, `${k.o(0, 0, 34, '#ff6a4a')}`)}${k.at(w * 0.86, L.page.y0 + 66 * u, u * 0.85, cloud(k, '#fff4e0'))}
      ${k.p(`M${f(w * 0.34)} ${f(G * 0.74)}L${f(w * 0.66)} ${f(G * 0.3)}Q${f(w * 0.74)} ${f(G * 0.325)} ${f(w * 0.82)} ${f(G * 0.3)}L${f(w * 1.16)} ${f(G * 0.74)}Z`, '#a05a4a')}
      ${k.p(`M${f(w * 0.66)} ${f(G * 0.3)}Q${f(w * 0.74)} ${f(G * 0.325)} ${f(w * 0.82)} ${f(G * 0.3)}L${f(w * 0.87)} ${f(G * 0.37)}Q${f(w * 0.85)} ${f(G * 0.42)} ${f(w * 0.81)} ${f(G * 0.38)}Q${f(w * 0.78)} ${f(G * 0.5)} ${f(w * 0.74)} ${f(G * 0.42)}Q${f(w * 0.7)} ${f(G * 0.44)} ${f(w * 0.69)} ${f(G * 0.38)}Q${f(w * 0.64)} ${f(G * 0.4)} ${f(w * 0.61)} ${f(G * 0.37)}Z`, '#ff6a2a')}
      ${k.at(w * 0.74, G * 0.25, u * 1.05, cloud(k, '#d9c9d6'))}
      ${hill(k, w, G * 0.76, G * 0.12, h, '#8fd06a', 0.5)}
      ${k.at(w * 0.1, G * 0.8, u * 1.25, palm)}${k.at(w * 0.93, G * 0.83, u * 1.05, palm, -1)}
      ${hill(k, w, G * 0.92, G * 0.06, h, '#63b84e', 1.7)}
      ${k.at(w * 0.26, G * 0.985, u, egg)}${k.at(w * 0.42, G * 0.995, u * 0.8, egg)}${k.at(w * 0.06, G * 0.99, u, fern)}${k.at(w * 0.72, G * 0.99, u * 1.05, fern)}${k.at(w * 0.95, G * 0.99, u * 0.9, flower(k, '#ff7aa8'))}`);
  },
};
export const WORLDS = ['meadow', 'sea', 'space', 'volcano'];
export const TOP = { meadow: '#7fd4ff', sea: '#c9f3ff', space: '#1d1450', volcano: '#ffb27a' };
export const worldArt = (id, L, colored) => DRAW[id](L, kit(L, colored));
