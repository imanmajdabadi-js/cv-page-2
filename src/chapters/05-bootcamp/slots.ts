/**
 * Pure layout maths for chapter 05 (bootcamps). Divides chapter progress into
 * slots for each bootcamp stage so they animate sequentially, not simultaneously.
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Chapter progress window in which bootcamps take their turn (avoid edges). */
export const BOOTCAMP_WINDOW_START = 0.05;
export const BOOTCAMP_WINDOW_END = 0.95;
export const BOOTCAMP_WINDOW = BOOTCAMP_WINDOW_END - BOOTCAMP_WINDOW_START; // 0.9

/** 0..1 position of bootcamp `i` along the path. */
export function bootcampSlotQ(i: number, n: number): number {
  return n <= 1 ? 0.5 : i / (n - 1);
}

/** Chapter progress at which bootcamp `i` is exactly centered/active. */
export function bootcampSlotProgress(i: number, n: number): number {
  return BOOTCAMP_WINDOW_START + BOOTCAMP_WINDOW * bootcampSlotQ(i, n);
}

/** Half-width (in progress) of a bootcamp's activation bell. */
export function bootcampSlotHalfWidth(n: number): number {
  if (n <= 1) return BOOTCAMP_WINDOW * 0.5; // single item: half the window
  // Each item gets an equal slice of the window; half-width = half of that slice.
  // Slice width = WINDOW / (n - 1) for n > 1, but we want some overlap for smooth transition.
  // Use 0.6 * slice so adjacent bells overlap slightly at 0.5 activation.
  const slice = BOOTCAMP_WINDOW / (n - 1);
  return slice * 0.6;
}

/** 0..1 activation of bootcamp `i` at chapter progress `p` (1 = at its slot). */
export function bootcampAct(p: number, i: number, n: number): number {
  return smooth(clamp01(1 - Math.abs(p - bootcampSlotProgress(i, n)) / bootcampSlotHalfWidth(n)));
}

/** Derives a sub-progress (0..1) for bootcamp `i` from chapter progress `p`. */
export function bootcampSubProgress(p: number, i: number, n: number): number {
  const center = bootcampSlotProgress(i, n);
  const half = bootcampSlotHalfWidth(n);
  const start = center - half;
  const end = center + half;
  return clamp01((p - start) / (end - start));
}