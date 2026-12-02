/**
 * Pure progress -> style mappings for the first scroll transformation (chapter 03).
 * Every value is a pure function of chapter progress (0..1): scrolling back reverses it exactly.
 */

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export function smoothstep(edge0: number, edge1: number, v: number): number {
  const t = clamp01((v - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
}

const easeInOut = (t: number): number => t * t * (3 - 2 * t);

export const MAX_BLUR_PX = 4;
const SPREAD_VW = 14;
const DRIFT_VH = 4;
const DEPTH_PX = -520;

export interface WordMotion {
  x: number; // vw
  y: number; // vh
  z: number; // px (towards -z = away from the viewer)
  scale: number;
  blur: number; // px, <= MAX_BLUR_PX
  opacity: number;
}

/**
 * Where one word of the name sits while the typography deconstructs.
 * Words drift apart on x (outwards from the middle of the name), recede on z, blur and fade.
 * `index` is the word's position in DOM/reading order, `count` the number of words and `sign` the
 * text direction (1 for LTR, -1 for RTL): in RTL the first word sits on the right, so x mirrors.
 */
export function deconstruct(
  progress: number,
  index: number,
  count: number,
  sign: 1 | -1,
): WordMotion {
  const p = easeInOut(clamp01(progress));
  const offset = index - (count - 1) / 2; // negative = earlier in reading order
  const dir = Math.sign(offset);
  return {
    x: sign * offset * 2 * SPREAD_VW * p,
    y: -dir * DRIFT_VH * p,
    z: DEPTH_PX * p,
    scale: 1 - 0.1 * p,
    blur: MAX_BLUR_PX * p * p,
    opacity: 1 - smoothstep(0.35, 1, progress),
  };
}

export interface PortraitRecede {
  scale: number;
  z: number; // px
  saturate: number;
  opacity: number;
}

/** The portrait moves back into depth (scale 1 -> 0.7), desaturates slightly and fades to 0. */
export function portraitRecede(progress: number): PortraitRecede {
  const p = easeInOut(clamp01(progress));
  return {
    scale: 1 - 0.3 * p,
    z: -400 * p,
    saturate: 1 - 0.4 * p,
    opacity: 1 - smoothstep(0.3, 1, progress),
  };
}

/** The kinetic lines expand outward from the centre and fade. */
export function lineExpand(progress: number): { scale: number; opacity: number } {
  const p = clamp01(progress);
  return { scale: 1 + 1.8 * easeInOut(p), opacity: 1 - smoothstep(0.5, 1, p) };
}

/** Roles and positioning lift away first. */
export function copyRecede(progress: number): { y: number; opacity: number } {
  return { y: -6 * easeInOut(clamp01(progress)), opacity: 1 - smoothstep(0, 0.45, progress) };
}

/** Reduced motion: the hero composition crossfades out; nothing moves. */
export function crossfade(progress: number): number {
  return 1 - smoothstep(0.3, 0.7, progress);
}

/** The hero composition is fully gone once the transformation completes. */
export const isStageGone = (transformationProgress: number): boolean =>
  transformationProgress >= 0.999;
