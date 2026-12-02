import type { ChapterDefinition } from '../types';

// Chapter 04: grid -> network. Starts at chapter 03's last pose, pushes in close to the grid
// (z ~ 5), then pulls back to z 12 as order loosens into flow. The last pose is chapter 05's first.
// TODO(pose tool): re-author with `?debug` on a real device.
export const definition: ChapterDefinition = {
  id: 'law-to-logic',
  index: 4,
  length: 2,
  keyframes: [
    {
      at: 0,
      camera: { position: [0, 1.2, 11], target: [0, 0, 0] },
      motif: { from: 'grid', to: 'network', mix: 0 },
    },
    {
      at: 0.1,
      camera: { position: [1.2, 0.6, 5], target: [0, 0, 0] },
      motif: { from: 'grid', to: 'network', mix: 0 },
      ease: 'out',
    },
    {
      at: 0.5,
      camera: { position: [-2.2, 1.4, 8.5], target: [0, 0, 0] },
      motif: { from: 'grid', to: 'network', mix: 0.55 },
      ease: 'inOut',
    },
    {
      at: 0.8,
      camera: { position: [-0.8, 1, 11], target: [0, 0, 0] },
      motif: { from: 'grid', to: 'network', mix: 1 },
      ease: 'inOut',
    },
    {
      at: 1,
      camera: { position: [0, 0.8, 12], target: [0, 0, 0] },
      motif: { from: 'grid', to: 'network', mix: 1 },
      ease: 'inOut',
    },
  ],
  mobileKeyframes: [
    {
      at: 0,
      camera: { position: [0, 1.2, 11], target: [0, 0, 0] },
      motif: { from: 'grid', to: 'network', mix: 0 },
    },
    {
      at: 0.1,
      camera: { position: [0.8, 0.5, 6.5], target: [0, 0.5, 0] },
      motif: { from: 'grid', to: 'network', mix: 0 },
      ease: 'out',
    },
    {
      at: 0.5,
      camera: { position: [-1.5, 1.2, 11], target: [0, 0.5, 0] },
      motif: { from: 'grid', to: 'network', mix: 0.55 },
      ease: 'inOut',
    },
    {
      at: 0.8,
      camera: { position: [-0.5, 1, 13.5], target: [0, 0.5, 0] },
      motif: { from: 'grid', to: 'network', mix: 1 },
      ease: 'inOut',
    },
    {
      at: 1,
      camera: { position: [0, 0.8, 12], target: [0, 0, 0] },
      motif: { from: 'grid', to: 'network', mix: 1 },
      ease: 'inOut',
    },
  ],
};
