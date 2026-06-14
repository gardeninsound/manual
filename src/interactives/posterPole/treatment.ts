import { TREATMENTS, type Treatment } from './posters';

/** Pick a visual treatment from TREATMENTS using an injected RNG. */
export function pickTreatment(rng: () => number): Treatment {
  const i = Math.floor(rng() * TREATMENTS.length);
  const idx = Math.min(i, TREATMENTS.length - 1); // guard rng() === 1
  return TREATMENTS[idx];
}
