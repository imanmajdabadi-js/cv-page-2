import type { ChapterDefinition } from '../types';

// Camera path for chapters 01-03 (authored numerically; fine-tune with the `?debug` pose tool).
// Poses chain: 01 ends where 02 starts, 02 ends where 03 starts, 03 ends at 04's start.
export const definition: ChapterDefinition = {
  id: 'entrance',
  index: 1,
  length: 1,
  keyframes: [
    {
      // Cinematic low three-quarter angle.
      at: 0,
      camera: { position: [2.5, 0.8, 7], target: [0, 0.3, 0], fov: 40 },
      motif: { from: 'seed', to: 'seed', mix: 0 },
    },
    {
      at: 1,
      camera: { position: [1.8, 0.6, 6.8], target: [0, 0.2, 0], fov: 40 },
      motif: { from: 'seed', to: 'seed', mix: 1 },
      ease: 'inOut',
    },
  ],
  tabletKeyframes: [
    {
      at: 0,
      camera: { position: [2.6, 0.8, 8], target: [0, 0.3, 0], fov: 40 },
      motif: { from: 'seed', to: 'seed', mix: 0 },
    },
    {
      at: 1,
      camera: { position: [1.9, 0.6, 7.8], target: [0, 0.2, 0], fov: 40 },
      motif: { from: 'seed', to: 'seed', mix: 1 },
      ease: 'inOut',
    },
  ],
  mobileKeyframes: [
    {
      at: 0,
      camera: { position: [2.2, 0.8, 9.5], target: [0, 0.3, 0], fov: 40 },
      motif: { from: 'seed', to: 'seed', mix: 0 },
    },
    {
      at: 1,
      camera: { position: [1.6, 0.6, 9.2], target: [0, 0.2, 0], fov: 40 },
      motif: { from: 'seed', to: 'seed', mix: 1 },
      ease: 'inOut',
    },
  ],
};
