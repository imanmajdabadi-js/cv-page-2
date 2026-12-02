import { describe, expect, it } from 'vitest';
import { getDirection } from '../rtl';

describe('getDirection', () => {
  it('returns ltr / +1 for en', () => {
    expect(getDirection('en')).toEqual({ dir: 'ltr', sign: 1 });
  });
  it('returns rtl / -1 for fa', () => {
    expect(getDirection('fa')).toEqual({ dir: 'rtl', sign: -1 });
  });
});
