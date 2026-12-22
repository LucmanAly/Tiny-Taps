// Where everything at the festival stands, for any screen: the horizon of the
// stage, the band while it is being put together and when it plays, those who
// want to join, and the crowd along the bottom.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function measure(w, h, pad) {
  const small = Math.min(w, h), tall = h > w * 1.04, u = clamp(small / 390, 0.8, 2.1);
  const L = { w, h, u, small, tall, pad, top: pad.top + (tall ? 66 : 8) * u, crowd: h - pad.bottom * 0.5 - (tall ? 44 : 30) * u };
  L.horizon = tall ? h * 0.42 : h * 0.5;
  // Those who want to join stand here.
  const strip = tall ? Math.min(h * 0.235, w * 0.5) : h * 0.4;
  L.join = { y: L.crowd + 8 * u, s: strip };
  L.pickFloor = L.crowd - strip * (tall ? 0.86 : 0.8);
  L.showFloor = L.crowd + 4 * u;
  L.giant = Math.min(small * 0.86, h * 0.56);
  const sw = Math.min(w * (tall ? 0.17 : 0.1), 92 * u), sh = Math.min(sw * 1.75, L.horizon * 0.5);
  L.speakers = [-1, 1].map(d => ({ x: w / 2 + d * (w / 2 - sw * 0.5 - (tall ? 3 : 20) * u), y: L.horizon + 9 * u, w: sw, h: sh }));
  const lamps = tall ? 4 : 6;
  L.lamps = Array.from({ length: lamps }, (_, i) => ({ x: w * ((i + 0.5) / lamps), y: L.top + (tall ? 20 : 12) * u }));
  return L;
}

// The band: `n` places, for when others are still to come or for the song itself.
export function places(L, n, song) {
  const { w, u, tall, top } = L, floor = song ? L.showFloor : L.pickFloor, room = floor - top - 26 * u;
  if (tall) {
    const front = n > 3 ? 2 : n - 1, back = n - front, s = Math.min(w * (song ? 0.56 : 0.52), room * 0.5), b = Math.min(s * 0.94, w * 1.12 / back), out = [];
    const row = (k, y, size, behind) => { for (let i = 0; i < k; i++) out.push({ x: w * (k === 1 ? 0.5 : k === 2 ? 0.29 + 0.43 * i : 0.17 + 0.33 * i), y, s: size, behind }); };
    row(back, floor - s * 0.82, back === 1 ? s : b, true); row(front, floor, s, false);
    return out;
  }
  const s = Math.min(room * (song ? 0.86 : 1), w / (n * 0.68)), wide = Math.min(w * 0.94, s * n * 0.86);
  return Array.from({ length: n }, (_, i) => ({ x: w / 2 + (n === 1 ? 0 : (i / (n - 1) - 0.5) * (wide - s * 0.8)), y: floor - (i % 2 ? s * 0.13 : 0), s, behind: i % 2 === 1 }));
}
// In which order the places are taken: the middle of the front first.
export function order(L, n) { return L.tall ? [...Array(n).keys()].sort((a, b) => (a < n - (n > 3 ? 2 : n - 1)) - (b < n - (n > 3 ? 2 : n - 1)) || a - b) : [...Array(n).keys()].sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2)); }

export function joiners(L, n) {
  const { w, join, pad } = L, from = pad.left, wide = (w - pad.left - pad.right) / n, s = Math.min(join.s, wide * (L.tall ? 1.16 : 0.95)), step = Math.min(wide, s * 1.5), x0 = from + (w - pad.left - pad.right - step * n) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x0 + step * (i + 0.5), y: join.y, s, wide: step }));
}
