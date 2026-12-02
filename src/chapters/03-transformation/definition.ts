import type { ChapterDefinition } from '../types';

// Starts where 02 ends. The camera pulls back (z 7 -> 13) with a slight orbit; motif: structure -> unfold.
// The last keyframe is chapter 04's first pose (chapter 04 must start from it).
export const definition: ChapterDefinition = {
  id: 'transformation',
  index: 3,
  length: 1.5,
  keyframes: [
    {
      at: 0,
      camera: { position: [1.4, 0.5, 7], target: [-0.4, 0.1, 0], fov: 40 },
      motif: { from: 'structure', to: 'unfold', mix: 0 },
    },
    {
      at: 0.55,
      camera: { position: [-1.2, 1.0, 10], target: [-0.1, 0.05, 0], fov: 43 },
      motif: { from: 'structure', to: 'unfold', mix: 0.6 },
      ease: 'inOut',
    },
    {
      at: 1,
      camera: { position: [0, 1.2, 13], target: [0, 0, 0], fov: 45 },
      motif: { from: 'structure', to: 'unfold', mix: 1 },
      ease: 'inOut',
    },
  ],
  tabletKeyframes: [
    {
      at: 0,
      camera: { position: [1.5, 0.5, 8], target: [-0.3, 0.1, 0], fov: 40 },
      motif: { from: 'structure', to: 'unfold', mix: 0 },
    },
    {
      at: 1,
      camera: { position: [0, 1.2, 13], target: [0, 0, 0], fov: 45 },
      motif: { from: 'structure', to: 'unfold', mix: 1 },
      ease: 'inOut',
    },
  ],
  mobileKeyframes: [
    {
      at: 0,
      camera: { position: [1.3, 0.5, 9.4], target: [-0.2, 0.1, 0], fov: 40 },
      motif: { from: 'structure', to: 'unfold', mix: 0 },
    },
    {
      at: 1,
      camera: { position: [0, 1.2, 13], target: [0, 0, 0], fov: 45 },
      motif: { from: 'structure', to: 'unfold', mix: 1 },
      ease: 'inOut',
    },
  ],
};
