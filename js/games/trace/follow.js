// The rule for tracing: a finger moves forward along the line and nowhere else.
// Distances are in the units the paths are drawn in (300 by 240).

export const TOLERANCE = 30;     // how far a finger may stray from the line
export const START = 36;         // how close it has to be to take hold
export const TRAVEL = 0.7;       // how much of a stroke's length it must have moved
const LOOKAHEAD = 12;

// How far along the finger has come. It never moves without the finger moving,
// and looks only a short way ahead, so neither a tap nor a short cut can finish
// a stroke.
export function nextPathPoint(index, pointIndex, local, travel, tol = TOLERANCE) {
  if (travel <= 0 || pointIndex >= index.pts.length - 1) return pointIndex;
  const maxLength = index.pts[pointIndex].len + Math.max(LOOKAHEAD, travel * 1.6);
  let best = pointIndex;
  for (let i = pointIndex; i < index.pts.length; i++) {
    const p = index.pts[i];
    if (p.len > maxLength) break;
    if (Math.hypot(p.x - local.x, p.y - local.y) <= tol) best = i;
  }
  return best;
}
