import { rngFor } from '../random';
import type { MotifStateGenerator } from './index';

const ARMS = 5;
const DISC_RADIUS = 1.1;
const DISC_SHARE = 0.45;
const RING_SHARE = 0.18; // crisp laurel-like ring around the disc
const RING_RADIUS = 1.45;

function generate(count: number, seed: number, out: Float32Array, aux?: Float32Array): void {
  const rng = rngFor(seed, 6);
  for (let i = 0; i < count; i++) {
    let x: number, y: number, z: number;
    const pick = rng();
    if (pick < RING_SHARE) {
      const a = rng() * Math.PI * 2;
      const r = RING_RADIUS + (rng() - 0.5) * 0.08;
      x = Math.cos(a) * r;
      y = Math.sin(a) * r;
      z = (rng() - 0.5) * 0.08;
    } else if (pick < RING_SHARE + DISC_SHARE) {
      // Dense central emblem disc.
      const r = DISC_RADIUS * Math.sqrt(rng());
      const a = rng() * Math.PI * 2;
      x = Math.cos(a) * r;
      y = Math.sin(a) * r;
      z = (rng() - 0.5) * 0.12;
    } else {
      // Curved spiral arms collapsing inward.
      const t = rng();
      const r = DISC_RADIUS * 0.8 + 1.9 * t;
      const a = ((i % ARMS) / ARMS) * Math.PI * 2 + (1 - t) * 4.2 + (rng() - 0.5) * 0.12;
      x = Math.cos(a) * r;
      y = Math.sin(a) * r;
      z = (rng() - 0.5) * 0.3 * (0.4 + t);
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
    if (aux) {
      const d = Math.hypot(x, y);
      // High at the core, a bright band on the ring, falling off along the arms.
      const ringGlow = Math.max(0, 1 - Math.abs(d - RING_RADIUS) / 0.12) * 0.9;
      aux[i] = Math.min(1, Math.max(0, 1 - d / 2.6, ringGlow, d < DISC_RADIUS ? 0.85 : 0));
    }
  }
}

/** Spirals collapsing into a bright, dense central disc (the emblem). */
export const convergeState: MotifStateGenerator = {
  id: 'converge',
  positions(count, seed, out) {
    generate(count, seed, out);
  },
  aux(count, seed, out) {
    generate(count, seed, new Float32Array(count * 3), out);
  },
};
export default convergeState;
