import type { ChapterDefinition } from '../types';

// Poses chain continuously: first keyframe equals chapter 09's last (human: [0, 0, 9.5]).
// The camera pulls back (z 9.5 -> 16), rises slightly and settles on a calm, centered composition.
// TODO(pose tool): re-author with `?debug` for desktop, tablet and mobile.
export const definition: ChapterDefinition = {
  id: 'connection',
  index: 10,
  length: 1.5,
  keyframes: [
    {
      at: 0,
      camera: { position: [0, 0, 9.5], target: [0, 0, 0] },
      motif: { from: 'calm', to: 'resolved', mix: 0 },
    },
    {
      at: 0.6,
      camera: { position: [0, 0.3, 13.5], target: [0, 0, 0] },
      motif: { from: 'calm', to: 'resolved', mix: 0.85 },
      light: { key: 1.1, rim: 1.1 },
      ease: 'inOut',
    },
    {
      at: 1,
      camera: { position: [0, 0.6, 16], target: [0, 0.1, 0] },
      motif: { from: 'calm', to: 'resolved', mix: 1 },
      light: { key: 1.2, rim: 1.2 },
      ease: 'out',
    },
  ],
  mobileKeyframes: [
    {
      at: 0,
      camera: { position: [0, 0, 9.5], target: [0, 0, 0] },
      motif: { from: 'calm', to: 'resolved', mix: 0 },
    },
    {
      at: 1,
      camera: { position: [0, 0.8, 18], target: [0, 0.6, 0] },
      motif: { from: 'calm', to: 'resolved', mix: 1 },
      light: { key: 1.2, rim: 1.2 },
      ease: 'inOut',
    },
  ],
};
