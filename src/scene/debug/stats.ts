import type { Vec3 } from '@/chapters/types';

/** Mutable per-frame debug data written by the scene (cheap) and polled by the overlay. */
export const debugStats = {
  fps: 0,
  position: [0, 0, 0] as Vec3,
  target: [0, 0, 0] as Vec3,
  fov: 45,
};
