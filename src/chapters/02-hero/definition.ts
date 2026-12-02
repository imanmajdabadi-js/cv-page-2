import type { ChapterDefinition } from '../types';

// Starts where 01 ends; ends where 03 starts. Motif: seed -> structure.
export const definition: ChapterDefinition = {
  id: 'hero',
  index: 2,
  length: 1.5,
  keyframes: [
    {
      at: 0,
      camera: { position: [1.8, 0.6, 6.8], target: [0, 0.2, 0], fov: 40 },
      motif: { from: 'seed', to: 'structure', mix: 0 },
    },
    {
      at: 1,
      camera: { position: [1.4, 0.5, 7], target: [-0.4, 0.1, 0], fov: 40 },
      motif: { from: 'seed', to: 'structure', mix: 1 },
      light: { key: 1.1, rim: 1.2 },
      ease: 'inOut',
    },
  ],
  tabletKeyframes: [
    {
      at: 0,
      camera: { position: [1.9, 0.6, 7.8], target: [0, 0.2, 0], fov: 40 },
      motif: { from: 'seed', to: 'structure', mix: 0 },
    },
    {
      at: 1,
      camera: { position: [1.5, 0.5, 8], target: [-0.3, 0.1, 0], fov: 40 },
      motif: { from: 'seed', to: 'structure', mix: 1 },
      light: { key: 1.1, rim: 1.2 },
      ease: 'inOut',
    },
  ],
  mobileKeyframes: [
    {
      at: 0,
      camera: { position: [1.6, 0.6, 9.2], target: [0, 0.2, 0], fov: 40 },
      motif: { from: 'seed', to: 'structure', mix: 0 },
    },
    {
      at: 1,
      camera: { position: [1.3, 0.5, 9.4], target: [-0.2, 0.1, 0], fov: 40 },
      motif: { from: 'seed', to: 'structure', mix: 1 },
      ease: 'inOut',
    },
  ],
};
