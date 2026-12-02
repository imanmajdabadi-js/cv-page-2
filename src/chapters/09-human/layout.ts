export const MAX_HUMAN_PHOTOS = 6;

/** `none` (0 photos), `single` (1), `trio` (2-3), `gallery` (4-6; extra photos are ignored). */
export type HumanLayout = 'none' | 'single' | 'trio' | 'gallery';

export function selectHumanLayout(count: number): HumanLayout {
  if (count <= 0) return 'none';
  if (count === 1) return 'single';
  if (count <= 3) return 'trio';
  return 'gallery';
}
