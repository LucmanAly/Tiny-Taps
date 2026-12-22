// Where everything is in Animal Homes, in stage pixels, for this screen
// shape. The picture (art.js) and the game (homes.js) both ask here, so what
// a child sees as the sea is exactly what counts as the sea.

const TOP = 66;    // clear of Home and mute

export function layout(w, h) {
  const tall = h > w;
  const horizon = h * (tall ? 0.31 : 0.4);       // sky above, land below
  const shore = h * (tall ? 0.67 : 0.68);        // land above, sea below
  // In a wide screen the sea is a bay between the farm and the jungle.
  const bay = tall ? [0, w] : [w * 0.29, w * 0.71];
  const size = tall ? Math.min(w * 0.48, h * 0.285) : Math.min(h * 0.5, w * 0.3);
  const wait = { x: w / 2, y: tall ? h * 0.475 : h * 0.43, size };
  const small = tall ? Math.min(w * 0.31, h * 0.155) : Math.min(h * 0.31, w * 0.15);
  const at = (x, y, s = small) => ({ x: w * x, y: Math.max(h * y, y < 0.3 ? TOP * 0.55 + s / 2 : 0), size: s });
  const spots = tall ? {
    air: [at(0.21, 0.185), at(0.79, 0.165)],
    farm: [at(0.16, 0.425), at(0.17, 0.585)],
    wild: [at(0.85, 0.425), at(0.84, 0.585)],
    water: [at(0.26, 0.8, small * 1.12), at(0.74, 0.86, small * 1.12)],
  } : {
    air: [at(0.27, 0.19), at(0.73, 0.19)],
    farm: [at(0.075, 0.68), at(0.205, 0.83)],
    wild: [at(0.925, 0.68), at(0.795, 0.83)],
    water: [at(0.405, 0.85), at(0.595, 0.85)],
  };

  // Which home is under a finger: null close to where the animal waits.
  function zoneAt(x, y) {
    if (Math.hypot(x - wait.x, y - wait.y) < size * 0.42) return null;
    if (y < horizon - h * 0.03) return 'air';
    if (y > shore && x > bay[0] && x < bay[1]) return 'water';
    return x < w / 2 ? 'farm' : 'wild';
  }

  // A soft light laid over a home to say "over here".
  const glow = {
    air: { x: 0, y: 0, w, h: horizon },
    farm: { x: 0, y: horizon, w: tall ? w * 0.48 : bay[0], h: (tall ? shore : h) - horizon },
    wild: { x: tall ? w * 0.52 : bay[1], y: horizon, w: tall ? w * 0.48 : w - bay[1], h: (tall ? shore : h) - horizon },
    water: { x: bay[0], y: shore, w: bay[1] - bay[0], h: h - shore },
  };
  return { w, h, tall, horizon, shore, bay, wait, spots, zoneAt, glow };
}
