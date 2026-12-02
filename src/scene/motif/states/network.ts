import { gauss, noise3, rngFor } from '../random';
import type { MotifStateGenerator } from './index';
import { knnEdges } from './shared';

const BASE_RADIUS = 2.2;
const SURFACE_SHARE = 0.4;

function generate(count: number, seed: number, out: Float32Array): void {
  const rng = rngFor(seed, 5);
  for (let i = 0; i < count; i++) {
    let x = gauss(rng), y = gauss(rng), z = gauss(rng);
    const len = Math.hypot(x, y, z) || 1;
    x /= len; y /= len; z /= len;
    const r = BASE_RADIUS * (1 + 0.32 * (noise3(x * 1.3 + 7, y * 1.3, z * 1.3, seed) - 0.5) * 2);
    const k = rng() < SURFACE_SHARE ? 1 : Math.cbrt(rng());
    // Swirl about the y axis (angle grows with height): the lattice's order loosening into flow.
    // A rotation about y keeps |x|, |z| and y, so bounds are unchanged.
    const px = x * r * k;
    const py = y * r * k;
    const pz = z * r * k;
    const a = py * 0.45;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    out[i * 3] = px * ca + pz * sa;
    out[i * 3 + 1] = py;
    out[i * 3 + 2] = -px * sa + pz * ca;
  }
} // prettier-ignore

/** Organic blob (noise-displaced sphere plus interior) connected to its 3 nearest neighbours. */
export const networkState: MotifStateGenerator = {
  id: 'network',
  positions: generate,
  edges(count, seed) {
    const pos = new Float32Array(count * 3);
    generate(count, seed, pos);
    return knnEdges(pos, count, 3);
  },
};
export default networkState;
