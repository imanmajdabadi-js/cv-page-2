import { describe, expect, it } from 'vitest';
import { selectHumanLayout } from '../layout';
import { definition } from '../definition';
import { revealStart } from '../scrub';

describe('selectHumanLayout', () => {
  it.each([
    [0, 'none'],
    [1, 'single'],
    [2, 'trio'],
    [3, 'trio'],
    [4, 'gallery'],
    [6, 'gallery'],
    [9, 'gallery'],
  ] as const)('%i photos -> %s', (n, expected) => {
    expect(selectHumanLayout(n)).toBe(expected);
  });
});

describe('human chapter', () => {
  it('keeps reveals inside the chapter', () => {
    expect(revealStart(5) + 0.22).toBeLessThanOrEqual(1);
  });
  it('dims the scene and keeps keyframes sorted', () => {
    const k = definition.keyframes;
    expect(k.map((x) => x.at)).toEqual([...k.map((x) => x.at)].sort((a, b) => a - b));
    expect(k.at(-1)?.light?.rim).toBeLessThanOrEqual(0.5);
  });
});
