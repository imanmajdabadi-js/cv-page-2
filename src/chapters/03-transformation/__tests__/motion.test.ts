import { describe, expect, it } from 'vitest';
import {
  MAX_BLUR_PX,
  crossfade,
  deconstruct,
  isStageGone,
  lineExpand,
  portraitRecede,
} from '../motion';

describe('deconstruct', () => {
  it('is the identity at progress 0', () => {
    for (const i of [0, 1]) {
      const d = deconstruct(0, i, 2, 1);
      expect(d.x).toBeCloseTo(0);
      expect(d.y).toBeCloseTo(0);
      expect(d.z).toBeCloseTo(0);
      expect(d).toMatchObject({ scale: 1, blur: 0, opacity: 1 });
    }
  });

  it('drifts words apart on x in LTR (first word left, last word right)', () => {
    expect(deconstruct(0.5, 0, 2, 1).x).toBeLessThan(0);
    expect(deconstruct(0.5, 1, 2, 1).x).toBeGreaterThan(0);
  });

  it('mirrors x in RTL', () => {
    for (const i of [0, 1]) {
      expect(deconstruct(0.6, i, 2, -1).x).toBeCloseTo(-deconstruct(0.6, i, 2, 1).x);
    }
    expect(deconstruct(0.5, 0, 2, -1).x).toBeGreaterThan(0);
  });

  it('keeps the middle word of an odd count centred', () => {
    expect(deconstruct(0.8, 1, 3, 1).x).toBeCloseTo(0);
  });

  it('recedes on z, blurs within the cap and fades out by the end', () => {
    const end = deconstruct(1, 0, 2, 1);
    expect(end.z).toBeLessThan(0);
    expect(end.blur).toBeLessThanOrEqual(MAX_BLUR_PX);
    expect(end.opacity).toBe(0);
    for (let p = 0; p <= 1; p += 0.05) {
      expect(deconstruct(p, 1, 2, 1).blur).toBeLessThanOrEqual(MAX_BLUR_PX);
    }
  });

  it('is pure: same input, same output (reversible scrub)', () => {
    expect(deconstruct(0.37, 1, 2, 1)).toEqual(deconstruct(0.37, 1, 2, 1));
  });

  it('clamps out-of-range progress', () => {
    expect(deconstruct(-1, 0, 2, 1)).toEqual(deconstruct(0, 0, 2, 1));
    expect(deconstruct(2, 0, 2, 1)).toEqual(deconstruct(1, 0, 2, 1));
  });
});

describe('portraitRecede', () => {
  it('goes from 1 to 0.7 scale, desaturates and fades to 0', () => {
    expect(portraitRecede(0)).toMatchObject({ scale: 1, saturate: 1, opacity: 1 });
    expect(portraitRecede(0).z).toBeCloseTo(0);
    const end = portraitRecede(1);
    expect(end.scale).toBeCloseTo(0.7);
    expect(end.saturate).toBeLessThan(1);
    expect(end.opacity).toBe(0);
  });
});

describe('lineExpand / crossfade / isStageGone', () => {
  it('expands lines outward and fades them', () => {
    expect(lineExpand(0)).toEqual({ scale: 1, opacity: 1 });
    expect(lineExpand(1).scale).toBeGreaterThan(2);
    expect(lineExpand(1).opacity).toBe(0);
  });
  it('crossfades 1 -> 0 monotonically', () => {
    expect(crossfade(0)).toBe(1);
    expect(crossfade(1)).toBe(0);
    expect(crossfade(0.4)).toBeGreaterThan(crossfade(0.6));
  });
  it('is gone only at the end', () => {
    expect(isStageGone(0.5)).toBe(false);
    expect(isStageGone(1)).toBe(true);
  });
});
