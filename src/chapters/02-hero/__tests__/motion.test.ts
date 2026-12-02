import { describe, expect, it } from 'vitest';
import {
  LAYER_DEPTH,
  MAX_PARALLAX_PX,
  hintOpacity,
  lineDraw,
  lineDrawAt,
  nameScale,
  pointerOffset,
} from '../motion';

describe('hintOpacity', () => {
  it('is 1 at load and 0 by progress 0.3', () => {
    expect(hintOpacity(0)).toBe(1);
    expect(hintOpacity(0.3)).toBe(0);
    expect(hintOpacity(1)).toBe(0);
    expect(hintOpacity(0.15)).toBeCloseTo(0.5);
  });
});

describe('lineDraw', () => {
  it('starts half drawn (finished-looking first paint) and completes', () => {
    expect(lineDraw(0, 0)).toBe(0.5);
    expect(lineDraw(1, 1)).toBe(1);
  });
  it('staggers lines but always reaches fully drawn', () => {
    expect(lineDrawAt(1, 4, 5)).toBe(1);
    expect(lineDrawAt(0.5, 4, 5)).toBeLessThan(lineDrawAt(0.5, 0, 5));
    expect(lineDrawAt(0, 4, 5)).toBe(0);
  });
});

describe('nameScale', () => {
  it('settles then grows slightly', () => {
    expect(nameScale(0, 0)).toBeCloseTo(1.05);
    expect(nameScale(1, 0)).toBe(1);
    expect(nameScale(1, 1)).toBeCloseTo(1.04);
  });
});

describe('pointerOffset', () => {
  it('is zero when disabled (touch, reduced motion, low tier)', () => {
    expect(pointerOffset({ x: 1, y: -1 }, 'type', false)).toEqual({ x: 0, y: 0 });
  });
  it('never exceeds 12px per layer and scales with depth', () => {
    for (const layer of Object.keys(LAYER_DEPTH) as (keyof typeof LAYER_DEPTH)[]) {
      const o = pointerOffset({ x: 5, y: -5 }, layer, true);
      expect(Math.abs(o.x)).toBeLessThanOrEqual(MAX_PARALLAX_PX);
      expect(Math.abs(o.y)).toBeLessThanOrEqual(MAX_PARALLAX_PX);
    }
    expect(pointerOffset({ x: 1, y: 0 }, 'glow', true).x).toBeLessThan(
      pointerOffset({ x: 1, y: 0 }, 'type', true).x,
    );
  });
});
