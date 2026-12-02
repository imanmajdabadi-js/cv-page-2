import { describe, expect, it } from 'vitest';
import { scrambleResolve } from './scramble';

describe('scrambleResolve', () => {
  it('is deterministic for a seed', () => {
    expect(scrambleResolve('Frontend Developer', 0.4, 3)).toBe(
      scrambleResolve('Frontend Developer', 0.4, 3),
    );
  });
  it('returns the final text at progress 1 and beyond', () => {
    expect(scrambleResolve('Frontend Developer', 1)).toBe('Frontend Developer');
    expect(scrambleResolve('Frontend Developer', 1.5, 9)).toBe('Frontend Developer');
  });
  it('scrambles earlier progress, keeps spaces and length', () => {
    const out = scrambleResolve('Frontend Developer', 0, 5);
    expect(out).not.toBe('Frontend Developer');
    expect(out).toHaveLength('Frontend Developer'.length);
    expect(out[8]).toBe(' ');
  });
  it('resolves monotonically (more correct characters as progress grows)', () => {
    const t = 'Frontend Developer';
    const hits = (p: number) =>
      Array.from(scrambleResolve(t, p, 2)).filter((c, i) => c === t[i]).length;
    expect(hits(0.2)).toBeLessThanOrEqual(hits(0.6));
    expect(hits(0.6)).toBeLessThanOrEqual(hits(0.95));
  });
  it('returns the original untouched for fa at any progress', () => {
    const fa = 'توسعه‌دهنده فرانت‌اند';
    for (const p of [0, 0.3, 0.9]) expect(scrambleResolve(fa, p, 1, 'fa')).toBe(fa);
  });
});
