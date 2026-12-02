/**
 * Pure choreography math for chapter 08 (task 13). Everything is a function of the chapter
 * progress `p` (0..1), so scrolling back reverses it exactly.
 *
 *   0.00-0.12  stack compressed, 3/4 camera
 *   0.12-0.25  explode (spacing MIN -> MAX), camera to side elevation
 *   0.25-0.85  camera visits each layer (7 equal segments)
 *   0.85-1.00  reassemble (spacing MAX -> MIN), camera pulls out
 */
export const LAYER_COUNT = 7;
export const EXPLODE_START = 0.12;
export const VISIT_START = 0.25;
export const VISIT_END = 0.85;
export const MAX_SPACING = 0.9;
/** "Nearly touching": slabs never coincide (z-fighting). */
export const MIN_SPACING = 0.06;
export const ACTIVE_LIFT = 0.15;
export const DIM_OPACITY = 0.4;

export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth01 = (x: number): number => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/** Index (0..6) of the layer whose camera segment contains `p`; first before, last after. */
export function activeLayer(p: number): number {
  const seg = ((p - VISIT_START) / (VISIT_END - VISIT_START)) * LAYER_COUNT;
  return Math.min(LAYER_COUNT - 1, Math.max(0, Math.floor(seg)));
}

/** Chapter progress (0..1) at the middle of layer `i`'s camera segment. */
export function segmentCenter(i: number): number {
  const k = Math.min(LAYER_COUNT - 1, Math.max(0, i));
  return VISIT_START + ((VISIT_END - VISIT_START) * (k + 0.5)) / LAYER_COUNT;
}

/** 0 (compressed) .. 1 (fully exploded). Rises over 0.12-0.25, falls over 0.85-1. */
export function explodeAmount(p: number): number {
  const up = smooth01((p - EXPLODE_START) / (VISIT_START - EXPLODE_START));
  const down = smooth01((p - VISIT_END) / (1 - VISIT_END));
  return up * (1 - down);
}

/** Vertical distance between neighbouring slabs. */
export function explodeSpacing(p: number): number {
  return MIN_SPACING + (MAX_SPACING - MIN_SPACING) * explodeAmount(p);
}

/** 0..1 weight of the "visiting" phase (dimming and lift only apply while visiting). */
export function visitWeight(p: number): number {
  return smooth01((p - 0.2) / 0.08) * (1 - smooth01((p - 0.82) / 0.08));
}

/** Smooth 0..1 "how active is layer i" (1 at the centre of its segment, 0 a segment away). */
export function layerActivity(p: number, i: number): number {
  const q = ((p - VISIT_START) / (VISIT_END - VISIT_START)) * LAYER_COUNT - 0.5;
  return smooth01(1 - Math.abs(q - i));
}

/** Slab opacity multiplier: 1 normally, others dim to DIM_OPACITY while a layer is visited. */
export function layerDim(p: number, i: number): number {
  const v = visitWeight(p);
  const a = layerActivity(p, i);
  return 1 + (DIM_OPACITY + (1 - DIM_OPACITY) * a - 1) * v;
}

/** Upward lift of the active slab. */
export function layerLift(p: number, i: number): number {
  return ACTIVE_LIFT * layerActivity(p, i) * visitWeight(p);
}

/** Slab presence: fades in at the start and dissolves at the end of the chapter. */
export function slabPresence(p: number): number {
  return smooth01(p / 0.08) * (1 - smooth01((p - 0.94) / 0.06));
}

/** World y of slab i (layer 0 = UI is on top). Matches `stack.ts` at MAX_SPACING. */
export function layerY(i: number, spacing: number): number {
  return ((LAYER_COUNT - 1) / 2 - i) * spacing;
}
