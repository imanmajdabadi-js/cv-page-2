import { gauss, rngFor } from '../random';
import type { MotifStateGenerator } from './index';

const RADIUS = 3;

/** Sparse, wide, dim sphere: the motif steps back. */
export const calmState: MotifStateGenerator = {
  id: 'calm',
  positions(count, seed, out) {
    const rng = rngFor(seed, 10);
    for (let i = 0; i < count; i++) {
      let x = gauss(rng), y = gauss(rng), z = gauss(rng);
      const len = Math.hypot(x, y, z) || 1;
      const r = RADIUS * (0.55 + 0.45 * Math.cbrt(rng()));
      x /= len; y /= len; z /= len;
      out[i * 3] = x * r;
      out[i * 3 + 1] = y * r;
      out[i * 3 + 2] = z * r;
    }
  }, // prettier-ignore
  aux(count, seed, out) {
    const rng = rngFor(seed, 100);
    for (let i = 0; i < count; i++) out[i] = 0.08 + 0.17 * rng();
  },
};
export default calmState;
