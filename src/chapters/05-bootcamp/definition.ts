import type { ChapterDefinition } from '../types';

// Chapter 05: network -> converge. First pose = chapter 04's last pose. The camera zooms toward the
// centre (z 12 -> ~7.5, FOV 45 -> 38) while elements converge, then the FOV relaxes back to the
// default 45 so the last pose is chapter 06's first (no jump). 06's stub first pose is mirrored here.
// TODO(pose tool): re-author with `?debug` on a real device.
export const definition: ChapterDefinition = {
  id: 'bootcamp',
  index: 5,
  length: 2.0,
  keyframes: [
    {
      at: 0,
      camera: { position: [0, 0.8, 12], target: [0, 0, 0], fov: 45 },
      motif: { from: 'network', to: 'converge', mix: 0 },
    },
    {
      at: 0.7,
      camera: { position: [0, -0.2, 7.8], target: [0, 0, 0], fov: 38 },
      motif: { from: 'network', to: 'converge', mix: 1 },
      ease: 'inOut',
    },
    {
      at: 1,
      camera: { position: [0, -0.6, 7.5], target: [0, 0, 0], fov: 45 },
      motif: { from: 'network', to: 'converge', mix: 1 },
      ease: 'inOut',
    },
  ],
  mobileKeyframes: [
    {
      at: 0,
      camera: { position: [0, 0.8, 12], target: [0, 0, 0], fov: 45 },
      motif: { from: 'network', to: 'converge', mix: 0 },
    },
    {
      at: 0.7,
      camera: { position: [0, 0.2, 9.5], target: [0, 0.6, 0], fov: 40 },
      motif: { from: 'network', to: 'converge', mix: 1 },
      ease: 'inOut',
    },
    {
      at: 1,
      camera: { position: [0, -0.6, 7.5], target: [0, 0, 0], fov: 45 },
      motif: { from: 'network', to: 'converge', mix: 1 },
      ease: 'inOut',
    },
  ],
};
