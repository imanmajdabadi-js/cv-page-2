import type { MotifStateGenerator } from './index';
import { knnEdges, shellPoints, SHELL_LAYERS } from './shared';

const SCALE = 1.3;
const JITTER = 0.08;

/** Same shells as `seed`, grown 1.3x with slight radial jitter (the crystal opens). */
export const structureState: MotifStateGenerator = {
  id: 'structure',
  positions(count, seed, out) {
    shellPoints(count, seed, 2, out, SCALE, JITTER);
  },
  aux(count, _seed, out) {
    for (let i = 0; i < count; i++) out[i] = 0.5 + (0.5 * (i % SHELL_LAYERS)) / (SHELL_LAYERS - 1);
  },
  edges(count, seed) {
    const pos = new Float32Array(count * 3);
    shellPoints(count, seed, 2, pos, SCALE, JITTER);
    return knnEdges(pos, count, 2);
  },
};
export default structureState;
