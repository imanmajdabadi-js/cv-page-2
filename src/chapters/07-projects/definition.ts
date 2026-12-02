import type { ChapterDefinition, ChapterKeyframe } from '../types';

// Chapter 07: the Project Universe. The camera flies forward through the panel field: z goes from
// 8.4 to 2.4 across progress 0.1..0.9, which keeps the active panel ~6.4 units ahead for any
// number of projects (see slots.ts). Poses chain with the neighbours: the first keyframe equals
// chapter 06's last, the last equals chapter 08's first.
const field = (z: number) => ({
  position: [0.6, 0.5, z] as [number, number, number],
  target: [0.9, 0, z - 8] as [number, number, number],
});

const keyframes: ChapterKeyframe[] = [
  {
    at: 0,
    camera: { position: [2.5, 1.5, 10], target: [0, 0, 0] },
    motif: { from: 'ring', to: 'constellation', mix: 0 },
  },
  {
    at: 0.1,
    camera: field(8.4),
    motif: { from: 'ring', to: 'constellation', mix: 0.55 },
    ease: 'inOut',
  },
  {
    at: 0.9,
    camera: field(2.4),
    motif: { from: 'ring', to: 'constellation', mix: 1 },
    ease: 'linear',
  },
  {
    at: 1,
    camera: { position: [0, 0.5, 13], target: [0, 0, -2] },
    motif: { from: 'ring', to: 'constellation', mix: 1 },
    ease: 'inOut',
  },
];

// Tablets: same path, a little further back and wider.
const tabletKeyframes: ChapterKeyframe[] = keyframes.map((k) =>
  k.at > 0 && k.at < 1
    ? {
        ...k,
        camera: {
          position: [k.camera.position[0], k.camera.position[1], k.camera.position[2] + 1.2],
          target: k.camera.target,
          fov: 50,
        },
      }
    : k,
);

// Phones render a DOM 2.5D stack instead of panels: a short, quiet camera path.
const mobileKeyframes: ChapterKeyframe[] = [
  keyframes[0]!,
  {
    at: 0.5,
    camera: { position: [0, 0.5, 9], target: [0, 0, -4] },
    motif: { from: 'ring', to: 'constellation', mix: 1 },
    ease: 'inOut',
  },
  keyframes[3]!,
];

export const definition: ChapterDefinition = {
  id: 'projects',
  index: 7,
  length: 2,
  keyframes,
  tabletKeyframes,
  mobileKeyframes,
};
