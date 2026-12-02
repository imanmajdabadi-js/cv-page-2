import type { ChapterDefinition, ChapterKeyframe } from '../types';

// Chapter 06: the converge emblem settles into a tilted ring; the camera frames it from slightly
// above with the ring pushed toward the inline-start side by aiming the camera past it (the detail panel sits at inline-end;
// the RTL mirror flips both). Keyframes chain: first = bootcamp's last, last = projects' first.
const ORBIT: Pick<ChapterKeyframe['motif'], 'from' | 'to'> = { from: 'converge', to: 'ring' };

export const definition: ChapterDefinition = {
  id: 'orbit',
  index: 6,
  length: 2,
  keyframes: [
    {
      at: 0,
      camera: { position: [0, -0.6, 7.5], target: [0, 0, 0] },
      motif: { ...ORBIT, mix: 0 },
    },
    {
      at: 0.12,
      camera: { position: [0, 1.3, 9], target: [1.7, 0, 0.4] },
      motif: { ...ORBIT, mix: 1 },
      ease: 'out',
    },
    {
      at: 0.88,
      camera: { position: [0, 1.5, 9.3], target: [1.7, 0, 0.4] },
      motif: { ...ORBIT, mix: 1 },
    },
    {
      at: 1,
      camera: { position: [2.5, 1.5, 10], target: [0, 0, 0] },
      motif: { ...ORBIT, mix: 1 },
      ease: 'inOut',
    },
  ],
  tabletKeyframes: [
    {
      at: 0,
      camera: { position: [0, -0.6, 7.5], target: [0, 0, 0] },
      motif: { ...ORBIT, mix: 0 },
    },
    {
      at: 0.12,
      camera: { position: [0, 2.2, 10.5], target: [0.8, -0.3, 0.4] },
      motif: { ...ORBIT, mix: 1 },
      ease: 'out',
    },
    {
      at: 0.88,
      camera: { position: [0, 2.3, 10.8], target: [0.8, -0.3, 0.4] },
      motif: { ...ORBIT, mix: 1 },
    },
    {
      at: 1,
      camera: { position: [2.5, 1.5, 10], target: [0, 0, 0] },
      motif: { ...ORBIT, mix: 1 },
      ease: 'inOut',
    },
  ],
  mobileKeyframes: [
    {
      at: 0,
      camera: { position: [0, -0.6, 7.5], target: [0, 0, 0] },
      motif: { ...ORBIT, mix: 0 },
    },
    {
      at: 0.12,
      camera: { position: [0, 2.4, 12.5], target: [0, -0.9, 0.4] },
      motif: { ...ORBIT, mix: 1 },
      ease: 'out',
    },
    {
      at: 0.88,
      camera: { position: [0, 2.5, 12.8], target: [0, -0.9, 0.4] },
      motif: { ...ORBIT, mix: 1 },
    },
    {
      at: 1,
      camera: { position: [2.5, 1.5, 10], target: [0, 0, 0] },
      motif: { ...ORBIT, mix: 1 },
      ease: 'inOut',
    },
  ],
};
