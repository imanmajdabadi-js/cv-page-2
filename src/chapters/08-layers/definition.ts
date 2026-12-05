import type { CameraPose, ChapterDefinition, ChapterKeyframe, Vec3 } from '../types';
import { LAYER_COUNT, MAX_SPACING, layerY, segmentCenter } from './math';

// Chapter 08: exploded view. Camera path (see math.ts for the phases):
//   0 - 0.12 3/4 angle on the compressed stack, 0.12 - 0.25 swing to a side elevation,
//   0.25 - 0.85 one pose per layer (segment centres), 0.85 - 1 pull out.
// First/last poses chain with chapter 07's last and chapter 09's first keyframe.
// TODO(pose tool): re-author with `?debug` once visual review is possible.

const START: CameraPose = { position: [0, 0.5, 13], target: [0, 0, -2] };
const END: CameraPose = { position: [-2.5, 2.5, 12], target: [0, 0, 0] };

interface Rig {
  threeQuarter: CameraPose;
  /** camera x, camera height above the layer, distance, target x (shifts the stack off the text) */
  x: number;
  rise: number;
  z: number;
  tx: number;
}

const layerPose = (r: Rig, i: number): CameraPose => {
  const y = layerY(i, MAX_SPACING);
  return { position: [r.x, y + r.rise, r.z] as Vec3, target: [r.tx, y, 0] as Vec3 };
};

const motif = (mix: number) => ({ from: 'constellation', to: 'stack', mix }) as const;

function build(r: Rig): ChapterKeyframe[] {
  const visits: ChapterKeyframe[] = Array.from({ length: LAYER_COUNT }, (_, i) => ({
    at: segmentCenter(i),
    camera: layerPose(r, i),
    motif: motif(1),
    ease: 'inOut' as const,
  }));
  return [
    { at: 0, camera: START, motif: motif(0) },
    { at: 0.12, camera: r.threeQuarter, motif: motif(0.4), ease: 'inOut' },
    { at: 0.25, camera: layerPose(r, 0), motif: motif(1), ease: 'inOut' },
    ...visits,
    { at: 0.85, camera: layerPose(r, LAYER_COUNT - 1), motif: motif(1) },
    { at: 1, camera: END, motif: motif(1), ease: 'inOut' },
  ];
}

export const definition: ChapterDefinition = {
  id: 'layers',
  index: 8,
  length: 2, // registry test caps length at 2 svh
  mirrorInRtl: false,
  keyframes: build({
    threeQuarter: { position: [4.5, 2.2, 10.5], target: [-1.4, 0, 0] },
    x: 1.2,
    rise: 0.6,
    z: 9,
    tx: -2.2,
  }),
  tabletKeyframes: build({
    threeQuarter: { position: [3.5, 2, 12], target: [-0.8, 0, 0] },
    x: 0.8,
    rise: 0.6,
    z: 11.5,
    tx: -1.2,
  }),
  mobileKeyframes: build({
    threeQuarter: { position: [3, 2, 15], target: [0, 0, 0] },
    x: 1,
    rise: 0.5,
    z: 15,
    tx: 0,
  }),
};
