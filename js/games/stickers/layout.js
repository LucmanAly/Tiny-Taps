// Where everything goes, for any screen: the sheet of stickers along the bottom
// and all the rest for the page.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function measure(w, h, pad) {
  const small = Math.min(w, h), tall = h > w * 1.04, u = clamp(small / 390, 0.8, 2.1);
  const L = { w, h, u, small, tall, pad };
  L.tray = clamp(small * 0.245, 78, 168) + pad.bottom * 0.7;
  L.floor = h - L.tray;
  L.top = pad.top + (tall ? Math.max(52, small * 0.09) + 10 : 6);
  L.s = Math.min(Math.max((L.floor - L.top) * 0.24, small * 0.27), w * 0.4);   // a sticker
  L.giant = Math.min(small * 0.94, L.floor * 0.84);                           // the same one on the glass
  // How big the paper scenery is drawn; its own units fit a phone held upright.
  L.k = tall ? Math.min(w / 390, L.floor / 600) : Math.min(w / 700, L.floor / 330);
  // Stickers are saved by their share of the page, from 0 to 1.
  L.x = q => q * w;
  L.y = q => L.top + q * (L.floor - L.top);
  L.shareX = x => clamp(x / w, 0.02, 0.98);
  L.shareY = y => clamp((y - L.top) / (L.floor - L.top), 0, 0.97);
  return L;
}
