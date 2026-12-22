// Where the hiding places stand, in stage pixels. Tall screens get a zigzag
// down the meadow, wide ones a row. `bar` is the strip with Home and mute;
// `asking` leaves room at the top for the cloud that shows who to look for.

import { BASE, VB } from './art.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// A head looks out this far above the foot, as a share of a place's width.
const REACH = 1.2;

export function layout(w, h, count, asking, bar) {
  const tall = h > w;
  const cloud = { w: tall ? Math.min(w * 0.52, h * 0.27) : Math.min(w * 0.23, h * 0.42), x: w / 2, y: bar.top };
  cloud.h = cloud.w * 0.75;
  const bottom = h - (tall ? clamp(h * 0.025, 12, 34) : 8);
  const spots = [];
  if (tall) {
    const top = asking ? cloud.y + cloud.h : bar.bottom;
    const size = Math.min(w * [0, 0, 0.68, 0.62, 0.55, 0.52][count], (bottom - top) / (REACH + (count - 1) * 0.6));
    const first = top + REACH * size * 0.88;
    for (let i = 0; i < count; i++) {
      const far = i / (count - 1), s = size * (0.86 + 0.14 * far);
      const side = Math.max(s / 2 + w * 0.01, w * (count === 2 ? 0.36 : 0.28));
      spots.push({ x: i % 2 ? w - side : side, foot: first + (bottom - first) * far, size: s });
    }
  } else {
    const top = asking ? cloud.y + cloud.h * 0.9 : bar.top;
    const size = Math.min(w * [0, 0, 0.36, 0.3, 0.245, 0.21][count], (bottom - top) / REACH);
    const back = Math.min(bottom - top - REACH * size, size * 0.5) * 0.8;
    for (let i = 0; i < count; i++) {
      const edge = size / 2 + w * (count === 2 ? 0.1 : 0.015);
      const near = count % 2 ? i % 2 : i % 2 === 0;
      spots.push({ x: edge + (w - 2 * edge) * i / (count - 1), foot: bottom - (near ? 0 : back), size });
    }
  }
  return { w, h, tall, bar, cloud, spots, horizon: h * (tall ? 0.21 : 0.36), hero: tall ? Math.min(w * 0.94, h * 0.5) : h * 0.84 };
}

const WHO = 0.84;            // an animal's width, as a share of its place's

// How an animal sits in a place: ducked down, looking out, or jumping up.
// Shares of its own square, whose bottom lies on the ground.
export function poses({ top, hole }, { gap, head }) {
  const box = VB[2] * WHO;
  const at = (scale, down, side = 0) => `translate(${(side * 100).toFixed(1)}%, ${(down * 100).toFixed(1)}%) scale(${scale.toFixed(3)})`;
  const put = (scale, headAt, side) => at(scale, (headAt - BASE) / box + scale * (1 - gap), side);
  const out = at(1.14, 0.02 + 1.14 * (gap - 0.05));
  if (hole) {
    // The whole face fits above the half door. A long body fits less well, so
    // the end with the face (they all look left) is the one that shows.
    const wide = (hole[2] - hole[0]) / box, big = Math.min(0.92, 86 / box / head);
    const side = Math.max(0, (big * 0.9 - wide) / 2 + 0.03);
    const edge = x => ((x / VB[2] + 0.2) / 1.4 * 100).toFixed(1);
    return {
      hide: at(big * 0.7, 0), peek: put(big, hole[1] + 5, side), up: put(big * 1.1, hole[1] + 1, side), out,
      door: `inset(0 ${(100 - edge(hole[2])).toFixed(1)}% 0 ${edge(hole[0])}%)`,
    };
  }
  const low = Math.min(0.72, (BASE - top) * 0.9 / box);
  return { hide: at(low, 0), peek: put(1, top - 110), up: put(1.02, top - 178), out };
}
