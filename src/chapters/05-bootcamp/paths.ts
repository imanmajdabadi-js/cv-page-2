import { rngFor } from '@/scene/motif/random';
import type { Vec3 } from '../types';

/** Travel (0..1 of chapter progress) over which the converging elements arrive at the centre. */
export const CONVERGE_END = 0.7;

export const LINE_COUNT = { high: 10, medium: 7, low: 0 } as const;
export const FORM_COUNT = { high: 5, medium: 4, low: 0 } as const;
/** DOM/SVG fallback (tier low, no WebGL) strip count. */
export const DOM_STRIP_COUNT = 8;

const TAU = Math.PI * 2;

/**
 * Control points for one spiral path into the emblem (world units). Deterministic for (i, n, seed).
 * Starts at radius ~8 (off to the sides of the view), ends near the emblem disc.
 */
export function spiralPath(i: number, n: number, seed = 5, salt = 0): Vec3[] {
  const rng = rngFor(seed, 40 + salt);
  for (let k = 0; k < i * 3; k++) rng(); // independent stream per element
  const a0 = (i / n) * TAU + rng() * 0.4;
  const r0 = 7 + rng() * 2;
  const z0 = -1.5 + rng() * 3;
  const turn = 1.4 + rng() * 0.8;
  const pts: Vec3[] = [];
  const steps = 5;
  for (let s = 0; s <= steps; s++) {
    const u = s / steps;
    const r = r0 * (1 - u) ** 1.4 + 0.15 * u;
    const a = a0 + turn * u;
    pts.push([Math.cos(a) * r, Math.sin(a) * r * 0.7, z0 * (1 - u) + 0.25 * u]);
  }
  return pts;
}

/** Per-element stagger so the elements do not all arrive at once. */
export function delayFor(i: number): number {
  return (i % 5) * 0.05;
}

/** Eased local travel 0..1 for element `i` given chapter progress `p`. Pure. */
export function travel(p: number, i: number): number {
  const s = Math.min(1, Math.max(0, p / CONVERGE_END));
  const d = delayFor(i);
  const t = Math.min(1, Math.max(0, (s - d) / (1 - d)));
  return t * t * (3 - 2 * t);
}

/** 2D quadratic Bezier for DOM strips, in half-viewport units (-1..1). */
export interface Bezier2 {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
}

export function domStripPath(i: number, n: number): Bezier2 {
  const a = (i / n) * TAU + 0.35;
  const r = 1.25;
  const p0: [number, number] = [Math.cos(a) * r, Math.sin(a) * r * 0.8];
  const c = a + 0.9;
  const p1: [number, number] = [Math.cos(c) * 0.55, Math.sin(c) * 0.45];
  return { p0, p1, p2: [0, 0] };
}

export function bezierPoint(b: Bezier2, t: number, out: [number, number]): [number, number] {
  const u = 1 - t;
  out[0] = u * u * b.p0[0] + 2 * u * t * b.p1[0] + t * t * b.p2[0];
  out[1] = u * u * b.p0[1] + 2 * u * t * b.p1[1] + t * t * b.p2[1];
  return out;
}

export function bezierTangentAngle(b: Bezier2, t: number): number {
  const u = 1 - t;
  const dx = 2 * u * (b.p1[0] - b.p0[0]) + 2 * t * (b.p2[0] - b.p1[0]);
  const dy = 2 * u * (b.p1[1] - b.p0[1]) + 2 * t * (b.p2[1] - b.p1[1]);
  return Math.atan2(dy, dx);
}
