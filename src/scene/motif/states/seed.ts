import type { MotifStateGenerator } from './index';
import { knnEdges, shellPoints, SHELL_LAYERS } from './shared';

/** Compact icosahedral crystal: 3 nested faceted shells. */
export const seedState: MotifStateGenerator = {
  id: 'seed',
  positions(count, seed, out) {
    shellPoints(count, seed, 1, out);
  },
  aux(count, _seed, out) {
    // Inner shells dimmer, outer shell brightest.
    for (let i = 0; i < count; i++)
      out[i] = 0.45 + (0.55 * (i % SHELL_LAYERS)) / (SHELL_LAYERS - 1);
  },
  edges(count, seed) {
    const pos = new Float32Array(count * 3);
    shellPoints(count, seed, 1, pos);
    return knnEdges(pos, count, 2);
  },
};
export default seedState;
