import { noise3 } from '../random';
import type { MotifStateGenerator } from './index';
import { knnEdges, shellPoints } from './shared';

const SCALE = 1.3;
const MAX_PUSH = 1.0;

function generate(count: number, seed: number, out: Float32Array, aux?: Float32Array): void {
  // Same point order as `structure`, so each point flies out from where it sat.
  shellPoints(count, seed, 2, out, SCALE, 0.08);
  for (let i = 0; i < count; i++) {
    const x = out[i * 3]!,
      y = out[i * 3 + 1]!,
      z = out[i * 3 + 2]!;
    const len = Math.hypot(x, y, z) || 1;
    const n = noise3(x * 0.9, y * 0.9, z * 0.9, seed);
    const d = MAX_PUSH * n * n * 1.6 > MAX_PUSH ? MAX_PUSH : MAX_PUSH * n * n * 1.6;
    out[i * 3] = x + (x / len) * d;
    out[i * 3 + 1] = y + (y / len) * d;
    out[i * 3 + 2] = z + (z / len) * d;
    if (aux) aux[i] = 0.35 + 0.65 * (d / MAX_PUSH);
  }
}

/** Shell points pushed outward along their normals by noise: a fracture feel. */
export const unfoldState: MotifStateGenerator = {
  id: 'unfold',
  positions(count, seed, out) {
    generate(count, seed, out);
  },
  aux(count, seed, out) {
    generate(count, seed, new Float32Array(count * 3), out);
  },
  edges(count, seed) {
    const pos = new Float32Array(count * 3);
    generate(count, seed, pos);
    return knnEdges(pos, count, 1);
  },
};
export default unfoldState;
