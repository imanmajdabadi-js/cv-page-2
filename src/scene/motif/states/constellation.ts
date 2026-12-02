import { gauss, rngFor } from '../random';
import type { MotifStateGenerator } from './index';

export const FIELD = { x: 7, y: 4, zMin: -10, zMax: 2 } as const;
const CLUSTERS = 12;
const CLUSTER_SHARE = 0.7;
const SIGMA = 0.9;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Clear corridor for the project panels (chapter 07): panels sit in |y| < ~1.8, x in [-4.8, 4.8]
 * (mirrored in RTL), z in [-6, 2]. Points inside are pushed out vertically, so the panels read
 * against a starry backdrop above and below instead of against a noisy cloud.
 */
export const CLEAR = { x: 5, y: 1.8, zMin: -7, zMax: 2.5 } as const;
export function clearCorridor(x: number, y: number, z: number): number {
  if (Math.abs(x) > CLEAR.x || z < CLEAR.zMin || z > CLEAR.zMax || Math.abs(y) >= CLEAR.y) return y;
  const side = y < 0 ? -1 : 1;
  return side * (CLEAR.y + Math.abs(y) * 0.6 + 0.05);
}

/** Wide, deep field with clustered density. */
export const constellationState: MotifStateGenerator = {
  id: 'constellation',
  positions(count, seed, out) {
    const rng = rngFor(seed, 8);
    const centers = new Float32Array(CLUSTERS * 3);
    for (let c = 0; c < CLUSTERS; c++) {
      centers[c * 3] = (rng() * 2 - 1) * FIELD.x * 0.85;
      centers[c * 3 + 1] = (rng() * 2 - 1) * FIELD.y * 0.85;
      centers[c * 3 + 2] = FIELD.zMin + rng() * (FIELD.zMax - FIELD.zMin);
    }
    for (let i = 0; i < count; i++) {
      let x: number, y: number, z: number;
      if (rng() < CLUSTER_SHARE) {
        const c = Math.floor(rng() * CLUSTERS);
        x = centers[c * 3]! + gauss(rng) * SIGMA * 1.4;
        y = centers[c * 3 + 1]! + gauss(rng) * SIGMA;
        z = centers[c * 3 + 2]! + gauss(rng) * SIGMA * 1.6;
      } else {
        x = (rng() * 2 - 1) * FIELD.x;
        y = (rng() * 2 - 1) * FIELD.y;
        z = FIELD.zMin + rng() * (FIELD.zMax - FIELD.zMin);
      }
      const cx = clamp(x, -FIELD.x, FIELD.x);
      const cz = clamp(z, FIELD.zMin, FIELD.zMax);
      out[i * 3] = cx;
      out[i * 3 + 1] = clamp(clearCorridor(cx, y, cz), -FIELD.y, FIELD.y);
      out[i * 3 + 2] = cz;
    }
  },
  aux(count, seed, out) {
    const rng = rngFor(seed, 80);
    for (let i = 0; i < count; i++) out[i] = 0.2 + 0.8 * rng() * rng();
  },
};
export default constellationState;
