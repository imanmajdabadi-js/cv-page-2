import { describe, expect, it } from 'vitest';
import { GLYPH_COUNT, SLAB_D, SLAB_W, glyphSegments, slabOutline } from '../glyphs';
import {
  LAYER_COUNT,
  MAX_SPACING,
  MIN_SPACING,
  activeLayer,
  explodeSpacing,
  layerDim,
  layerLift,
  layerY,
  segmentCenter,
  slabPresence,
} from '../math';
import { definition } from '../definition';

describe('layer segment math', () => {
  it('maps the segment centre of every layer back to that layer', () => {
    for (let i = 0; i < LAYER_COUNT; i++) expect(activeLayer(segmentCenter(i))).toBe(i);
  });
  it('clamps before and after the visiting phase', () => {
    expect(activeLayer(0)).toBe(0);
    expect(activeLayer(0.24)).toBe(0);
    expect(activeLayer(0.86)).toBe(LAYER_COUNT - 1);
    expect(activeLayer(1)).toBe(LAYER_COUNT - 1);
  });
  it('segments are equal width inside 0.25-0.85', () => {
    expect(segmentCenter(0)).toBeCloseTo(0.25 + 0.6 / 14, 10);
    expect(segmentCenter(6) - segmentCenter(5)).toBeCloseTo(0.6 / 7, 10);
    expect(activeLayer(0.25 + 0.6 / 7 + 1e-6)).toBe(1);
  });
});

describe('explode curve', () => {
  it('is compressed at both ends and fully exploded through the visit', () => {
    expect(explodeSpacing(0)).toBeCloseTo(MIN_SPACING, 10);
    expect(explodeSpacing(0.12)).toBeCloseTo(MIN_SPACING, 10);
    expect(explodeSpacing(0.25)).toBeCloseTo(MAX_SPACING, 10);
    expect(explodeSpacing(0.5)).toBeCloseTo(MAX_SPACING, 10);
    expect(explodeSpacing(0.85)).toBeCloseTo(MAX_SPACING, 10);
    expect(explodeSpacing(1)).toBeCloseTo(MIN_SPACING, 10);
  });
  it('is monotonic on the way out and back', () => {
    let prev = explodeSpacing(0.12);
    for (let p = 0.13; p <= 0.25; p += 0.01) {
      const s = explodeSpacing(p);
      expect(s).toBeGreaterThanOrEqual(prev - 1e-12);
      prev = s;
    }
    prev = explodeSpacing(0.85);
    for (let p = 0.86; p <= 1; p += 0.01) {
      const s = explodeSpacing(p);
      expect(s).toBeLessThanOrEqual(prev + 1e-12);
      prev = s;
    }
  });
  it('is a pure function of progress (reversible)', () => {
    expect(explodeSpacing(0.6)).toBe(explodeSpacing(0.6));
  });
  it('layer 0 (UI) is on top and matches the motif stack at full spacing', () => {
    expect(layerY(0, MAX_SPACING)).toBeCloseTo(2.7, 10);
    expect(layerY(6, MAX_SPACING)).toBeCloseTo(-2.7, 10);
  });
});

describe('focus, dim and lift', () => {
  it('active layer is bright and lifted, others dim to 40%', () => {
    const p = segmentCenter(3);
    expect(layerDim(p, 3)).toBeCloseTo(1, 10);
    expect(layerDim(p, 0)).toBeCloseTo(0.4, 10);
    expect(layerLift(p, 3)).toBeCloseTo(0.15, 10);
    expect(layerLift(p, 5)).toBeCloseTo(0, 10);
  });
  it('nothing is dimmed or lifted outside the visiting phase', () => {
    for (const p of [0, 0.1, 0.95, 1]) {
      for (let i = 0; i < LAYER_COUNT; i++) {
        expect(layerDim(p, i)).toBeCloseTo(1, 10);
        expect(layerLift(p, i)).toBeCloseTo(0, 10);
      }
    }
  });
  it('slabs are absent at both chapter edges', () => {
    expect(slabPresence(0)).toBe(0);
    expect(slabPresence(0.5)).toBe(1);
    expect(slabPresence(1)).toBe(0);
  });
});

describe('glyphs', () => {
  it('has one glyph per layer, finite and inside the slab', () => {
    expect(GLYPH_COUNT).toBe(LAYER_COUNT);
    for (let i = 0; i < GLYPH_COUNT; i++) {
      const g = glyphSegments(i);
      expect(g.length).toBeGreaterThan(0);
      expect(g.length % 6).toBe(0);
      for (let k = 0; k < g.length; k += 3) {
        expect(Number.isFinite(g[k]!)).toBe(true);
        expect(g[k + 1]).toBe(0);
        expect(Math.abs(g[k]!)).toBeLessThan(SLAB_W / 2);
        expect(Math.abs(g[k + 2]!)).toBeLessThan(SLAB_D / 2);
      }
    }
  });
  it('outline stays inside the slab', () => {
    const o = slabOutline();
    for (let k = 0; k < o.length; k += 3) {
      expect(Math.abs(o[k]!)).toBeLessThanOrEqual(SLAB_W / 2 + 1e-6);
      expect(Math.abs(o[k + 2]!)).toBeLessThanOrEqual(SLAB_D / 2 + 1e-6);
    }
  });
});

describe('definition', () => {
  it('keeps the chain endpoints for every tier path', () => {
    for (const set of [
      definition.keyframes,
      definition.tabletKeyframes,
      definition.mobileKeyframes,
    ]) {
      expect(set![0]!.at).toBe(0);
      expect(set![set!.length - 1]!.at).toBe(1);
      expect(set![0]!.camera.position).toEqual([0, 0.5, 13]);
      expect(set![set!.length - 1]!.camera.position).toEqual([-2.5, 2.5, 12]);
      const ats = set!.map((k) => k.at);
      expect([...ats].sort((a, b) => a - b)).toEqual(ats);
    }
  });
});
