// Whose face it is. Every head is drawn in the same 200 by 220 frame, so every
// part fits every head. `skin` is its color, `shade` the darker one, `outline`
// the edge; `behind` is drawn before the skin and `front` on top of it. `voice`
// is how high it sings and which sound it makes when it is poked.

import { INK } from './pen.js';

const round = 'M100 32 C146 32 180 68 180 112 C180 158 146 192 100 192 C54 192 20 158 20 112 C20 68 54 32 100 32 Z';
const kid = (id, skin, shade, hair) => ({
  id, skin, shade, outline: round, voice: { up: 0, poke: 'giggle' },
  behind(p) { for (const x of [-1, 1]) { p.ell(100 + x * 74, 112, 20, 21, skin, INK, 4); p.ell(100 + x * 77, 113, 9, 11, shade, null, 0, 0.8); } },
  front(p, s) { if (!s.hat) p.stroke('M96 34 C88 14 106 6 110 18 C113 27 100 30 98 22 M104 33 C112 18 126 20 124 30', hair, 5.5); },
});
const spots = (p, list, color) => list.forEach(([x, y, rx, ry]) => p.ell(x, y, rx, ry || rx, color, null, 0));

export const HEADS = [
  kid('kid', '#ffdcbf', '#f0b48c', '#a9672c'),
  { id: 'monster', skin: '#7ed67e', shade: '#4fae58', voice: { up: -7, poke: 'burp' },
    outline: 'M100 30 C160 30 186 70 184 120 C182 172 150 196 100 196 C50 196 18 172 16 120 C14 70 40 30 100 30 Z',
    behind(p) { for (const x of [-1, 1]) { p.push(100, 0, 0, x, 1); p.path('M28 40 C40 34 50 16 48 2 C66 14 66 40 54 58 Z', '#ffd54a', INK, 4); p.stroke('M40 28 Q48 30 57 34 M47 14 Q52 16 58 21', '#d99a12', 3); p.pop(); } },
    front(p) { spots(p, [[50, 156, 10], [152, 60, 8], [164, 158, 7], [38, 78, 6], [66, 176, 5]], '#5fbf62'); } },
  { id: 'potato', skin: '#d6a874', shade: '#b07f4b', voice: { up: -4, poke: 'thud' },
    outline: 'M96 24 C142 20 172 66 172 118 C174 168 146 208 102 208 C54 210 26 172 28 120 C28 74 50 28 96 24 Z',
    front(p) { spots(p, [[58, 62, 5, 3.4], [146, 88, 4, 3], [62, 172, 4.4, 3], [138, 178, 5, 3.4], [154, 138, 3.4], [44, 128, 3.4], [112, 42, 3.4]], '#b98957'); p.stroke('M96 26 C94 12 104 8 106 -2 M100 16 C108 14 114 10 118 4', '#6b4a3a', 4); p.path('M106 -2 C100 -12 110 -20 118 -14 C116 -6 112 -2 106 -2 Z M118 4 C124 -6 136 -4 136 4 C130 10 124 8 118 4 Z', '#7dbd66', INK, 2.6); } },
  { id: 'robot', skin: '#b8c4dc', shade: '#8a98b8', voice: { up: -2, robot: true, poke: 'robot' },
    outline: 'M52 34 H148 Q176 34 176 62 V170 Q176 198 148 198 H52 Q24 198 24 170 V62 Q24 34 52 34 Z',
    behind(p, s) { p.stroke('M100 36 V12', INK, 8); p.stroke('M100 36 V12', '#dfe6f4', 3); const lit = Math.sin(s.t * 6) > 0; p.ell(100, 8, 10, 10, lit ? '#ff6a5a' : '#c23028', INK, 3.4); for (const x of [-1, 1]) { p.push(100, 0, 0, x, 1); p.path('M74 92 H86 Q92 92 92 98 V134 Q92 140 86 140 H74 Z', '#8a98b8', INK, 4); p.pop(); } },
    front(p) { for (const [x, y] of [[42, 52], [158, 52], [42, 180], [158, 180]]) { p.ell(x, y, 5, 5, '#dfe6f4', INK, 2.4); p.stroke(`M${x - 2.6} ${y - 2} L${x + 2.6} ${y + 2}`, INK, 2); } p.stroke('M30 72 H36 M30 160 H36 M164 72 H170 M164 160 H170', '#8a98b8', 3); } },
  { id: 'fuzzy', skin: '#7fb6ff', shade: '#4f86dc', voice: { up: -9, poke: 'raspberry' },
    outline: (() => { let d = ''; for (let i = 0; i <= 44; i++) { const a = i / 44 * 6.2832 - 1.571, r = i % 2 ? 0.93 : 1.06; d += `${i ? 'L' : 'M'}${(100 + Math.cos(a) * 84 * r).toFixed(1)} ${(114 + Math.sin(a) * 84 * r).toFixed(1)} `; } return d + 'Z'; })(),
    behind(p, s) { for (const x of [-1, 1]) { p.push(100 + x * 52, 44, x * (0.35 + Math.sin(s.t * 2.6 + x) * 0.07)); p.path('M-12 8 C-16 -20 -8 -40 0 -42 C8 -40 16 -20 12 8 Z', '#ff9f3c', INK, 4); p.stroke('M-9 -12 H9 M-7 -26 H7', '#d96f10', 3); p.pop(); } },
    front(p) { p.stroke('M60 58 L64 68 L70 58 M134 170 L138 180 L144 170 M44 150 L48 160 L54 150 M150 74 L154 84 L160 74 M92 176 L96 186 L102 176', '#4f86dc', 3.4); } },
  { id: 'pumpkin', skin: '#ff9a3c', shade: '#d96f10', voice: { up: -5, poke: 'thud' },
    outline: 'M100 44 C112 32 140 34 150 46 C178 50 190 84 188 120 C186 164 164 192 136 192 C124 202 76 202 64 192 C36 192 14 164 12 120 C10 84 22 50 50 46 C60 34 88 32 100 44 Z',
    behind(p, s) { p.path('M90 46 C94 30 84 20 80 14 L98 6 C104 18 110 32 112 46 Z', '#6a9a4a', INK, 4); p.stroke(`M108 26 C130 8 146 ${22 + Math.sin(s.t * 2) * 4} 134 30`, '#6a9a4a', 4.5); },
    front(p) { p.stroke('M100 46 C94 80 94 160 100 196 M58 48 C34 84 34 156 66 190 M142 48 C166 84 166 156 134 190', '#e07f1c', 3.6); } },
  kid('kid2', '#c98f62', '#a06a40', '#3b2620'),
  { id: 'moon', skin: '#fff0b0', shade: '#e6c25a', voice: { up: 5, poke: 'shimmer' }, outline: round,
    behind(p, s) { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + s.t * 0.25, r = 96 + Math.sin(s.t * 3 + i) * 5; p.push(100 + Math.cos(a) * r, 112 + Math.sin(a) * r, a + 1.571); p.path('M-9 8 L0 -14 L9 8 Z', '#ffd54a', INK, 3); p.pop(); } },
    front(p) { spots(p, [[56, 66, 13, 11], [150, 150, 15, 12], [146, 66, 7], [48, 146, 8], [112, 178, 7, 5]], '#f0d47a'); } },
  { id: 'cheese', skin: '#ffd84a', shade: '#e0a41e', voice: { up: 7, poke: 'squeak' },
    outline: 'M22 62 C20 48 34 40 48 38 L166 26 C180 24 188 34 187 48 L180 172 C179 188 170 196 154 196 L46 198 C30 198 24 190 23 176 Z',
    front(p) { for (const [x, y, r] of [[48, 64, 11], [158, 54, 9], [44, 172, 9], [160, 160, 12], [122, 42, 5], [92, 184, 6]]) { p.ell(x, y, r, r * 0.9, '#e0a41e', INK, 2.6); p.ell(x + r * 0.12, y + r * 0.2, r * 0.74, r * 0.6, '#f0bb30', null, 0); } } },
  { id: 'egg', skin: '#fff6ee', shade: '#e2c9bd', voice: { up: 9, poke: 'pop' },
    outline: 'M100 20 C142 20 176 78 176 124 C176 170 144 200 100 200 C56 200 24 170 24 124 C24 78 58 20 100 20 Z',
    front(p) { p.stroke('M28 146 L42 158 L52 146 L64 160 M172 96 L160 88 L154 98 L144 88', '#c9a898', 3); spots(p, [[62, 56, 3.4], [140, 170, 4], [150, 60, 2.8], [72, 184, 3]], '#e8c9b4'); } },
  kid('kid3', '#8a5a3c', '#653e28', '#241a22'),
  { id: 'berry', skin: '#ff5a6e', shade: '#cc2f48', voice: { up: 3, poke: 'boing' },
    outline: 'M100 40 C136 26 178 40 182 84 C184 130 140 184 100 204 C60 184 16 130 18 84 C22 40 64 26 100 40 Z',
    front(p) { p.path('M100 42 C82 24 60 26 46 36 C62 40 66 50 70 60 C78 54 86 52 92 48 C96 58 98 64 102 68 C104 60 106 54 110 48 C118 52 126 56 134 62 C134 50 142 42 156 38 C142 24 118 26 100 42 Z', '#6cc25a', INK, 3.4); p.stroke('M100 42 V22', INK, 9); p.stroke('M100 42 V22', '#6cc25a', 4); for (const [x, y] of [[40, 92], [58, 128], [80, 168], [120, 170], [142, 130], [162, 92], [30, 70], [100, 188]]) p.ell(x, y, 2.6, 4, '#ffd98a', null, 0); } },
];
export const HEAD = new Map(HEADS.map(h => [h.id, h]));
