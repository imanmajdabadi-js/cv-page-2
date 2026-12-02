import { rngFor } from '../random';
import type { MotifStateGenerator } from './index';
import { knnEdges } from './shared';

export const STACK_LAYERS = 7;
const SPACING = 0.9;
const HALF_X = 2.8;
const HALF_Z = 2.0;

/** 7 parallel planes (y-spaced 0.9). Point i sits on plane `i % 7`; aux = layer / 6. */
export const stackState: MotifStateGenerator = {
  id: 'stack',
  positions(count, seed, out) {
    const rng = rngFor(seed, 9);
    for (let i = 0; i < count; i++) {
      const layer = i % STACK_LAYERS;
      out[i * 3] = (rng() * 2 - 1) * HALF_X;
      out[i * 3 + 1] = ((STACK_LAYERS - 1) / 2 - layer) * SPACING; // layer 0 (UI) on top
      out[i * 3 + 2] = (rng() * 2 - 1) * HALF_Z;
    }
  },
  aux(count, _seed, out) {
    for (let i = 0; i < count; i++) out[i] = (i % STACK_LAYERS) / (STACK_LAYERS - 1);
  },
  edges(count, seed) {
    const pos = new Float32Array(count * 3);
    stackState.positions(count, seed, pos);
    return knnEdges(pos, count, 2);
  },
};
export default stackState;
