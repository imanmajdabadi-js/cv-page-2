import { describe, expect, it } from 'vitest';
import { bezierPoint, domStripPath, spiralPath, travel } from './paths';

describe('bootcamp convergence paths', () => {
  it('spiral paths are deterministic, start far out and end near the emblem', () => {
    const a = spiralPath(2, 10);
    expect(a).toEqual(spiralPath(2, 10));
    expect(a.length).toBeGreaterThanOrEqual(4);
    expect(Math.hypot(a[0]![0], a[0]![1])).toBeGreaterThan(5);
    const end = a[a.length - 1]!;
    expect(Math.hypot(end[0], end[1])).toBeLessThan(0.5);
  });
  it('travel is monotonic, 0 at start and 1 once converged', () => {
    for (let i = 0; i < 6; i++) {
      expect(travel(0, i)).toBe(0);
      expect(travel(1, i)).toBe(1);
      let prev = 0;
      for (let p = 0; p <= 1; p += 0.05) {
        const t = travel(p, i);
        expect(t).toBeGreaterThanOrEqual(prev);
        prev = t;
      }
    }
  });
  it('DOM strips converge on the centre', () => {
    const b = domStripPath(3, 8);
    expect(bezierPoint(b, 0, [0, 0])).toEqual(b.p0);
    expect(bezierPoint(b, 1, [0, 0])).toEqual([0, 0]);
  });
});
