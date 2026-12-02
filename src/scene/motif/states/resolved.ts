import { gauss, rngFor } from '../random';
import type { MotifStateGenerator } from './index';
import { knnEdges, shellPoints } from './shared';

const KNOT_SHARE = 0.55;
const CORE_SHARE = 0.12;
const CORE_RADIUS = 0.42;
const KNOT_SCALE = 0.8;
const TUBE = 0.16;
const SHELL_SCALE = 1.45;

function knot(t: number, out: [number, number, number]): void {
  // (2,3) torus knot.
  const r = 2 + Math.cos(3 * t);
  out[0] = r * Math.cos(2 * t) * KNOT_SCALE;
  out[1] = r * Math.sin(2 * t) * KNOT_SCALE;
  out[2] = Math.sin(3 * t) * KNOT_SCALE;
}

function generate(count: number, seed: number, out: Float32Array, aux?: Float32Array): void {
  const rng = rngFor(seed, 11);
  const nKnot = Math.floor(count * KNOT_SHARE);
  const nCore = Math.floor(count * CORE_SHARE);
  const nShell = count - nKnot - nCore;
  const shell = new Float32Array(nShell * 3);
  // Same salt as chapter 01's seed: the final shell is the seed crystal, matured (scaled up).
  shellPoints(nShell, seed, 1, shell, SHELL_SCALE);
  const p: [number, number, number] = [0, 0, 0];
  const q: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < count; i++) {
    if (i < nKnot) {
      const t = (i / nKnot) * Math.PI * 2 + (rng() - 0.5) * 0.002;
      knot(t, p);
      knot(t + 0.01, q);
      let tx = q[0] - p[0],
        ty = q[1] - p[1],
        tz = q[2] - p[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl;
      ty /= tl;
      tz /= tl;
      // Frame: helper axis least aligned with the tangent.
      const hx = Math.abs(tx) < 0.6 ? 1 : 0,
        hy = hx ? 0 : 1;
      let nx = ty * 0 - tz * hy,
        ny = tz * hx - tx * 0,
        nz = tx * hy - ty * hx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl;
      ny /= nl;
      nz /= nl;
      const bx = ty * nz - tz * ny,
        by = tz * nx - tx * nz,
        bz = tx * ny - ty * nx;
      const a = rng() * Math.PI * 2;
      const r = TUBE * Math.sqrt(rng());
      const ca = Math.cos(a) * r,
        sa = Math.sin(a) * r;
      out[i * 3] = p[0] + nx * ca + bx * sa;
      out[i * 3 + 1] = p[1] + ny * ca + by * sa;
      out[i * 3 + 2] = p[2] + nz * ca + bz * sa;
      if (aux) aux[i] = 0.85 + (0.15 * Math.abs(gauss(rng))) / 3;
    } else if (i < nKnot + nCore) {
      // Bright, dense core.
      const u = rng() * 2 - 1;
      const a = rng() * Math.PI * 2;
      const rr = CORE_RADIUS * Math.cbrt(rng());
      const sq = Math.sqrt(1 - u * u);
      out[i * 3] = rr * sq * Math.cos(a);
      out[i * 3 + 1] = rr * u;
      out[i * 3 + 2] = rr * sq * Math.sin(a);
      if (aux) aux[i] = 1;
    } else {
      const s = (i - nKnot - nCore) * 3;
      out[i * 3] = shell[s]!;
      out[i * 3 + 1] = shell[s + 1]!;
      out[i * 3 + 2] = shell[s + 2]!;
      if (aux) aux[i] = 0.45;
    }
  }
}

/** Refined symmetric final form: the seed's icosahedral crystal matured, with a (2,3) torus-knot tube and a bright core. */
export const resolvedState: MotifStateGenerator = {
  id: 'resolved',
  positions(count, seed, out) {
    generate(count, seed, out);
  },
  aux(count, seed, out) {
    generate(count, seed, new Float32Array(count * 3), out);
  },
  edges(count, seed) {
    const pos = new Float32Array(count * 3);
    generate(count, seed, pos);
    return knnEdges(pos, count, 2);
  },
};
export default resolvedState;
