import { animalArt } from '../../data/animal-art.js';

export const rooms = ['nest', 'kitchen', 'bath', 'yard'];
export const signs = ['cottage', 'muffin', 'duck', 'flower', 'album'];
export const names = ['Playroom', 'Kitchen', 'Bath', 'Garden', 'Family album'];
const sheets = {
  kids: 'stand walk step wave sit crawl scoot cheer',
  actions: 'kneel leap clap stride giggle hide sleep reach',
  toys: 'teddy ball bottle train duck apple soap can rattle book weather cottage tractor flower moon album',
  extras: 'carrot berry bananas muffin spoon egg milk bowl sponge brush towel boat kite boot pumpkin seed',
};
// Trimmed frame rectangles in backing pixels. Keep the feet on the baseline.
const bounds = {
  kids: [[109,3,175,386],[485,3,206,386],[868,3,225,386],[1254,3,236,386],[63,395,266,386],[400,395,377,386],[792,395,377,386],[1211,395,322,386]],
  actions: [[57,3,279,386],[448,3,280,386],[869,3,223,386],[1257,3,230,386],[78,395,237,386],[476,395,225,386],[787,469,386,238],[1216,395,312,386]],
  toys: [[23,3,210,250],[259,4,250,248],[571,3,139,250],[771,21,250,213],[20,259,217,250],[271,259,226,250],[515,285,250,198],[771,298,250,172],[29,515,199,250],[259,554,250,172],[515,532,250,215],[771,528,250,224],[3,784,250,223],[301,771,166,250],[525,771,231,250],[771,778,250,235]],
  extras: [[24,3,208,250],[278,3,212,250],[518,3,244,250],[771,10,250,235],[18,259,220,250],[280,259,208,250],[548,259,184,250],[771,262,250,243],[3,531,250,218],[259,516,250,247],[515,540,250,200],[771,516,250,248],[35,771,187,250],[268,771,232,250],[515,777,250,238],[781,771,230,250]],
};
const frames = {};
for (const [sheet, list] of Object.entries(sheets)) {
  list.split(' ').forEach((id, i) => { frames[id] = [sheet, ...bounds[sheet][i]]; });
}
export const sources = Object.fromEntries([...rooms, 'night', 'rug', ...Object.keys(sheets)]
  .map(id => [id, 'assets/cottage/' + id + '.webp']));
for (const id of ['bunny', 'budgie', 'budgie-flight', 'butterfly', 'cat', 'owl']) {
  sources[id] = animalArt(id);
}

export function loadArt(redraw) {
  const images = {};
  for (const [name, url] of Object.entries(sources)) {
    const img = new Image();
    images[name] = img;
    img.onload = redraw;
    img.src = url;
  }
  return images;
}

export function painter(g, art) {
  // Centered sprites, measured on the longest side, with optional ground anchor.
  return function draw(key, x, y, size, angle = 0, flip = false, anchor = .5) {
    const frame = frames[key];
    const img = art[frame ? frame[0] : key];
    const width = img?.naturalWidth || img?.width;
    if (!width || !size) return;
    const [, sx, sy, sw, sh] = frame || [key, 0, 0, width, img.naturalHeight || img.height];
    const k = size / Math.max(sw, sh);
    g.save();
    g.translate(x, y);
    if (angle) g.rotate(angle);
    if (flip) g.scale(-1, 1);
    g.drawImage(img, sx, sy, sw, sh, -sw*k/2, -sh*k*anchor, sw*k, sh*k);
    g.restore();
  };
}
