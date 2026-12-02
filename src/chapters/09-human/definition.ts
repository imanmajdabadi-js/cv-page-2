import type { ChapterDefinition, ChapterKeyframe } from '../types';

// Chapter 09: calm, nearly static, slightly elevated camera; the motif recedes (low key/rim).
// Chains with chapter 08's last pose (start) and chapter 10's first pose (end).
const motif = (mix: number) => ({ from: 'stack', to: 'calm', mix }) as const;

export const definition: ChapterDefinition = {
  id: 'human',
  index: 9,
  length: 1.5,
  keyframes: [
    { at: 0, camera: { position: [-2.5, 2.5, 12], target: [0, 0, 0] }, motif: motif(0) },
    {
      at: 0.5,
      camera: { position: [-1.2, 1.8, 11.6], target: [0, 0, 0] },
      motif: motif(0.8),
      light: { key: 0.6, rim: 0.5, ambient: 0.85 },
      ease: 'inOut',
    },
    {
      at: 1,
      camera: { position: [0, 0, 9.5], target: [0, 0, 0] },
      motif: motif(1),
      light: { key: 0.6, rim: 0.5, ambient: 0.85 },
      ease: 'inOut',
    },
  ],
};

// Simplified paths for tablet / phone (same endpoints so chapter seams stay smooth).
const simple: ChapterKeyframe[] = [
  { at: 0, camera: { position: [-2.5, 2.5, 12], target: [0, 0, 0] }, motif: motif(0) },
  {
    at: 1,
    camera: { position: [0, 0, 9.5], target: [0, 0, 0] },
    motif: motif(1),
    light: { key: 0.6, rim: 0.5, ambient: 0.85 },
    ease: 'inOut',
  },
];
definition.tabletKeyframes = simple;
definition.mobileKeyframes = simple;
