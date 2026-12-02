import type { MotifStateGenerator } from './index';

const HALF = 2.2; // lattice spans -HALF..HALF on each axis

function dims(count: number): { n: number; step: number } {
  const n = Math.max(2, Math.ceil(Math.cbrt(count)));
  return { n, step: (HALF * 2) / (n - 1) };
}

/** Deterministic, seed-independent walk over n^3 cells that visits every cell once (odd stride coprime to n^3). */
function cellStride(total: number): number {
  let s = Math.floor(total * 0.6180339887) | 1;
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  while (gcd(s, total) !== 1) s += 2;
  return s;
}

/** Regular cube lattice filling the volume; `count` of the n^3 cells are used. */
export const gridState: MotifStateGenerator = {
  id: 'grid',
  positions(count, _seed, out) {
    const { n, step } = dims(count);
    const total = n * n * n;
    const stride = cellStride(total);
    for (let i = 0; i < count; i++) {
      const c = (i * stride) % total;
      out[i * 3] = (c % n) * step - HALF;
      out[i * 3 + 1] = (Math.floor(c / n) % n) * step - HALF;
      out[i * 3 + 2] = Math.floor(c / (n * n)) * step - HALF;
    }
  },
  aux(count, _seed, out) {
    // Brightness follows the central axes planes: a strict, symmetric structure reads as order.
    const { n } = dims(count);
    const total = n * n * n;
    const stride = cellStride(total);
    const mid = (n - 1) / 2;
    for (let i = 0; i < count; i++) {
      const c = (i * stride) % total;
      const x = c % n,
        y = Math.floor(c / n) % n,
        z = Math.floor(c / (n * n));
      const onAxis =
        (Math.abs(x - mid) < 0.6 ? 1 : 0) +
        (Math.abs(y - mid) < 0.6 ? 1 : 0) +
        (Math.abs(z - mid) < 0.6 ? 1 : 0);
      out[i] = 0.25 + 0.25 * onAxis;
    }
  },
  edges(count) {
    const { n } = dims(count);
    const total = n * n * n;
    const stride = cellStride(total);
    const owner = new Int32Array(total).fill(-1);
    for (let i = 0; i < count; i++) owner[(i * stride) % total] = i;
    const out: number[] = [];
    const max = count * 4;
    for (let i = 0; i < count && out.length < max; i++) {
      const c = (i * stride) % total;
      const x = c % n,
        y = Math.floor(c / n) % n,
        z = Math.floor(c / (n * n));
      const nbrs = [x + 1 < n ? c + 1 : -1, y + 1 < n ? c + n : -1, z + 1 < n ? c + n * n : -1];
      for (const nc of nbrs) {
        const j = nc < 0 ? -1 : owner[nc]!;
        if (j >= 0 && out.length < max) out.push(i, j);
      }
    }
    return Uint32Array.from(out);
  },
};
export default gridState;
