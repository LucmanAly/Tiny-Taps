// Turns one painted cutout into a puppet that can open its mouth, swell up
// like a balloon and swim. The jaw is a second piece turning on the corner of
// the mouth; the body is then drawn in thin upright strips, so each strip can
// be stretched (a full tummy) or shifted (a waving tail).

// How much of the swelling each upright slice of the body takes.
const bulge = u => Math.exp(-(((u - 0.41) / 0.24) ** 2));
const grow = (u, fat) => 1 + fat * 0.82 * bulge(u);
// How far along a body swollen by `fat` the slice at `u` has moved.
function along(u, fat) {
  if (!fat) return u;
  let x = 0;
  for (let i = 0; i < 24; i++) x += grow((i + 0.5) / 24 * u, fat) * u / 24;
  return x;
}
const SAG = 0.07;   // a full tummy hangs a little

function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function sheet(n) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  return c;
}

// Moves one range of hues around the color wheel and leaves the rest alone.
function repaint(g, n, [hue, reach, turn, sat, light]) {
  const image = g.getImageData(0, 0, n, n), d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i] / 255, gr = d[i + 1] / 255, b = d[i + 2] / 255;
    const max = Math.max(r, gr, b), min = Math.min(r, gr, b), c = max - min;
    let l = (max + min) / 2;
    if (c < 0.02) continue;
    let s = c / (1 - Math.abs(2 * l - 1));
    let h = 60 * (max === r ? ((gr - b) / c + 6) % 6 : max === gr ? (b - r) / c + 2 : (r - gr) / c + 4);
    const off = Math.abs(((h - hue + 540) % 360) - 180);
    const k = Math.max(0, Math.min(1, (reach - off) / 12)) * Math.max(0, Math.min(1, (s - 0.12) / 0.25));
    if (!k) continue;
    h = (h + turn * k + 360) % 360;
    s = Math.min(1, s * (1 + (sat - 1) * k));
    l = Math.min(1, l * (1 + (light - 1) * k));
    const q = s * Math.min(l, 1 - l), f = m => l - q * Math.max(-1, Math.min((m + h / 30) % 12 - 3, 9 - (m + h / 30) % 12, 1));
    d[i] = f(0) * 255; d[i + 1] = f(8) * 255; d[i + 2] = f(4) * 255;
  }
  g.putImageData(image, 0, 0);
}

// `px` is the sharpness of the picture: the size it is mostly shown at.
export async function makePuppet(def, px) {
  const n = Math.round(Math.min(640, px));
  const img = await loadImage(def.art);
  if (!img) return null;
  const body = sheet(n), jaw = sheet(n), frame = sheet(n);
  const bg = body.getContext('2d');
  if (def.paint) {
    // Recolored on a sheet of its own, so the one drawn every frame stays fast.
    const work = sheet(n), wg = work.getContext('2d', { willReadFrequently: true });
    wg.drawImage(img, 0, 0, n, n);
    repaint(wg, n, def.paint);
    bg.drawImage(work, 0, 0);
  } else {
    bg.drawImage(img, 0, 0, n, n);
  }
  const outline = (g, points) => { g.beginPath(); points.forEach(([x, y]) => g.lineTo(x * n, y * n)); g.closePath(); };
  const jg = jaw.getContext('2d');
  outline(jg, def.jaw);
  jg.clip();
  jg.drawImage(body, 0, 0);
  bg.globalCompositeOperation = 'destination-out';
  outline(bg, def.jaw);
  bg.fill();
  const [px0, py0] = def.jaw[def.pivot];
  const lip = def.jaw.slice(0, def.pivot + 1);
  const first = lip[def.lip ?? 1];
  const fg = frame.getContext('2d');
  let shown = -1;
  // The cut edge gets a pencil line, only while the mouth is open.
  const edge = g => {
    g.beginPath();
    lip.forEach(([x, y]) => g.lineTo(x * n, y * n));
    g.lineWidth = n * 0.011;
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(92, 44, 40, .85)';
    g.stroke();
  };
  const inked = sheet(n), ig = inked.getContext('2d');
  ig.drawImage(jaw, 0, 0);
  ig.globalCompositeOperation = 'source-atop';
  edge(ig);

  // The picture with the mouth open by `open` (0 shut, 1 wide).
  function pose(open) {
    open = Math.round(Math.max(0, Math.min(1.25, open)) * 24) / 24;
    if (open === shown) return frame;
    shown = open;
    fg.setTransform(1, 0, 0, 1, 0, 0);
    fg.clearRect(0, 0, n, n);
    const a = -open * 0.62 * def.gape;
    fg.drawImage(body, 0, 0);
    if (open) {
      fg.globalCompositeOperation = 'source-atop';
      edge(fg);
      // The inside of the mouth goes behind, in the gap between the pieces.
      fg.globalCompositeOperation = 'destination-over';
      const turn = ([x, y]) => [px0 + (x - px0) * Math.cos(a) - (y - py0) * Math.sin(a), py0 + (x - px0) * Math.sin(a) + (y - py0) * Math.cos(a)];
      const inside = lip.filter(p => p[0] >= first[0] - 0.001);
      fg.fillStyle = '#7d1f2c';
      outline(fg, [...inside.map(([x, y]) => [x + 0.004, y - 0.012]), ...[...inside].reverse().map(turn).map(([x, y]) => [x + 0.004, y + 0.012])]);
      fg.fill();
      if (def.throat) {
        const [tx, ty] = def.jaw[def.pivot + 2];
        fg.fillStyle = def.throat;
        fg.beginPath(); fg.arc((tx + 0.008) * n, (ty - 0.04) * n, n * 0.038, 0, 7); fg.fill();
      }
      fg.globalCompositeOperation = 'source-over';
    }
    fg.translate(px0 * n, py0 * n);
    fg.rotate(a);
    fg.translate(-px0 * n, -py0 * n);
    fg.drawImage(open ? inked : jaw, 0, 0);
    return frame;
  }

  // Draws around the origin of `g`, `size` wide, facing left. `fat` 0..1 is
  // how full it is, `swim` the moment in the tail's wave, `wag` its strength.
  function draw(g, size, { open = 0, fat = 0, swim = 0, wag = 1 } = {}) {
    const strips = Math.min(230, Math.round(size / (fat > 0.04 ? 1.7 : 7)));
    const from = pose(open), step = n / strips;
    const wave = u => { const back = Math.max(0, u - 0.36); return Math.sin(swim - u * 4.2) * back * back * size * 0.42 * wag; };
    let x = -along(1, fat) * size / 2;
    for (let i = 0; i < strips; i++) {
      const u = (i + 0.5) / strips, k = grow(u, fat), sw = size / strips * k;
      const y0 = wave(i / strips), y1 = wave((i + 1) / strips);
      const cut = Math.min(step + 1.2, n - i * step);
      g.save();
      g.transform(1, (y1 - y0) / sw, 0, 1, x, y0 + size * SAG * fat * bulge(u));
      g.drawImage(from, i * step, 0, cut, n, 0, -size * k / 2, cut / step * sw, size * k);
      g.restore();
      x += sw;
    }
  }

  // Where the mouth is, from the middle of a puppet `size` wide.
  const mu = (first[0] + px0) / 2, mv = (first[1] + py0) / 2 + 0.02 - 0.5;
  const mouth = (size, fat) => ({ x: (along(mu, fat) - along(1, fat) / 2) * size, y: (mv * grow(mu, fat) + SAG * fat * bulge(mu)) * size });

  return { def, draw, mouth };
}
