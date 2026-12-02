import { clamp01 } from '../03-transformation/motion';

/** Pure progress -> style mappings for the entrance (01) and hero (02) layers. */

/** The scroll hint fades to 0 by entrance progress 0.3. */
export const hintOpacity = (entranceProgress: number): number =>
  clamp01(1 - entranceProgress / 0.3);

/**
 * How much of each kinetic line is drawn (0..1). Starts half drawn so the SSG first paint
 * (progress 0) already looks finished, and completes across entrance + hero.
 */
export const lineDraw = (entranceProgress: number, heroProgress: number): number =>
  0.5 + 0.25 * clamp01(entranceProgress) + 0.25 * clamp01(heroProgress);

/** Per-line stagger of `lineDraw`: line `i` of `n` starts a little later than the one before. */
export function lineDrawAt(draw: number, i: number, n: number): number {
  const stagger = n > 1 ? (i / (n - 1)) * 0.3 : 0;
  return clamp01(draw - stagger * (1 - draw));
}

/** The name drifts towards the viewer: settles from 1.05 to 1 over the entrance, grows 4% over the hero. */
export const nameScale = (entranceProgress: number, heroProgress: number): number =>
  1 + 0.05 * (1 - clamp01(entranceProgress)) + 0.04 * clamp01(heroProgress);

/** Portrait scale before the transformation takes over. */
export const portraitScale = (entranceProgress: number, heroProgress: number): number =>
  1.05 - 0.05 * clamp01(entranceProgress) + 0.03 * clamp01(heroProgress);

/** Maximum DOM parallax shift per layer, in px. */
export const MAX_PARALLAX_PX = 12;

/** Depth factor per layer (back layers move least). */
export const LAYER_DEPTH = { glow: 0.4, portrait: 0.75, type: 1 } as const;
export type LayerId = keyof typeof LAYER_DEPTH;

/**
 * DOM parallax shift for one layer. Zero unless enabled (fine pointer, tier high/medium,
 * no reduced motion), and always within +/- MAX_PARALLAX_PX.
 */
export function pointerOffset(
  pointer: { x: number; y: number },
  layer: LayerId,
  enabled: boolean,
): { x: number; y: number } {
  if (!enabled) return { x: 0, y: 0 };
  const k = MAX_PARALLAX_PX * LAYER_DEPTH[layer];
  const c = (v: number) => Math.max(-1, Math.min(1, v));
  return { x: c(pointer.x) * k, y: c(pointer.y) * k };
}
