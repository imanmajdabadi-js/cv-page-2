import { rngFor } from '../random';
import type { MotifStateGenerator } from './index';

/** Orbit path radius (world units) and tilt (rad). Shared with the orbit chapter's nodes. */
export const ORBIT_RADIUS = 3.2;
export const ORBIT_TILT_X = 0.314; // ~18 degrees
export const ORBIT_TILT_Z = 0.12;
const MAJOR = ORBIT_RADIUS;
const MINOR = 0.25;
const TILT_X = ORBIT_TILT_X;
const TILT_Z = ORBIT_TILT_Z;

/**
 * World position of the orbit path at ring angle `u` (u = pi/2 faces the +z camera). Same
 * transform the points use, so nodes ride the glowing band exactly.
 */
export function orbitPoint(u: number, out: [number, number, number]): [number, number, number] {
  const x = MAJOR * Math.cos(u);
  const z = MAJOR * Math.sin(u);
  const cx = Math.cos(TILT_X),
    sx = Math.sin(TILT_X);
  const cz = Math.cos(TILT_Z),
    sz = Math.sin(TILT_Z);
  const y1 = -z * sx;
  const z1 = z * cx;
  out[0] = x * cz - y1 * sz;
  out[1] = x * sz + y1 * cz;
  out[2] = z1;
  return out;
}

/** Tilted torus band with slight thickness noise. */
export const ringState: MotifStateGenerator = {
  id: 'ring',
  positions(count, seed, out) {
    const rng = rngFor(seed, 7);
    const cx = Math.cos(TILT_X),
      sx = Math.sin(TILT_X);
    const cz = Math.cos(TILT_Z),
      sz = Math.sin(TILT_Z);
    for (let i = 0; i < count; i++) {
      const u = rng() * Math.PI * 2;
      const v = rng() * Math.PI * 2;
      const rr = MINOR * (0.75 + 0.25 * Math.sqrt(rng())) * (1 + (rng() - 0.5) * 0.2);
      const ring = MAJOR + rr * Math.cos(v);
      const x = ring * Math.cos(u);
      const y = rr * Math.sin(v) * 0.6;
      const z = ring * Math.sin(u);
      // tilt about x, then z
      const y1 = y * cx - z * sx;
      const z1 = y * sx + z * cx;
      out[i * 3] = x * cz - y1 * sz;
      out[i * 3 + 1] = x * sz + y1 * cz;
      out[i * 3 + 2] = z1;
    }
  },
  aux(count, seed, out) {
    const rng = rngFor(seed, 70);
    for (let i = 0; i < count; i++) out[i] = 0.5 + rng() * 0.4;
  },
};
export default ringState;
