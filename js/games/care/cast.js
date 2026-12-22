// Who comes to Animal Care, what they eat, and where their faces are.
// `face` is a spot between the eyes and `mouth` is the mouth, as fractions
// of the square cutout, so mud never hides a face and food reaches a mouth.

import { ANIMALS, DIET, animal } from '../../data/animals.js';

const FACES = {
  dog: { face: [0.3, 0.24], mouth: [0.27, 0.36] },
  cat: { face: [0.32, 0.29], mouth: [0.3, 0.38] },
  cow: { face: [0.25, 0.23], mouth: [0.18, 0.38] },
  duck: { face: [0.35, 0.18], mouth: [0.29, 0.3] },
  sheep: { face: [0.29, 0.26], mouth: [0.27, 0.37] },
  horse: { face: [0.24, 0.21], mouth: [0.18, 0.34] },
  rooster: { face: [0.32, 0.22], mouth: [0.24, 0.26] },
  pig: { face: [0.31, 0.28], mouth: [0.27, 0.4] },
  elephant: { face: [0.36, 0.32], mouth: [0.34, 0.44] },
  bear: { face: [0.39, 0.3], mouth: [0.34, 0.4] },
  bee: { face: [0.26, 0.35], mouth: [0.24, 0.44] },
  bunny: { face: [0.36, 0.38], mouth: [0.33, 0.46] },
  butterfly: { face: [0.5, 0.41], mouth: [0.5, 0.43] },
  dinosaur: { face: [0.31, 0.17], mouth: [0.21, 0.26] },
  giraffe: { face: [0.32, 0.2], mouth: [0.26, 0.29] },
  monkey: { face: [0.28, 0.29], mouth: [0.27, 0.38] },
  shark: { face: [0.3, 0.46], mouth: [0.24, 0.56] },
  turtle: { face: [0.26, 0.25], mouth: [0.24, 0.33] },
  zebra: { face: [0.28, 0.25], mouth: [0.19, 0.34] },
};

const EATS = { ...DIET, rooster: 'corn' };

export const CAST = ANIMALS.filter(a => FACES[a.id] && EATS[a.id])
  .map(a => ({ ...a, ...FACES[a.id], eats: EATS[a.id] }));

// Friends who already live in a home (any animal, not only the cast).
export function residents(habitat, exceptId) {
  return ANIMALS.filter(a => a.habitat === habitat && a.id !== exceptId).map(a => animal(a.id));
}
