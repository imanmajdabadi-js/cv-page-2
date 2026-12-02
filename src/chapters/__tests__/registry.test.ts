import { describe, expect, it } from 'vitest';
import { chapters, getChapter } from '../registry';
import { CHAPTER_IDS } from '../types';

describe('chapter registry', () => {
  it('has 10 unique ids in CHAPTER_IDS order', () => {
    expect(chapters).toHaveLength(10);
    expect(chapters.map((c) => c.id)).toEqual([...CHAPTER_IDS]);
    expect(new Set(chapters.map((c) => c.id)).size).toBe(10);
    expect(chapters.map((c) => c.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('has sane lengths and sorted keyframes with `at` in 0..1', () => {
    for (const c of chapters) {
      expect(c.length).toBeGreaterThanOrEqual(1);
      expect(c.length).toBeLessThanOrEqual(2);
      for (const set of [c.keyframes, c.tabletKeyframes, c.mobileKeyframes]) {
        if (!set) continue;
        expect(set.length).toBeGreaterThanOrEqual(1);
        const ats = set.map((k) => k.at);
        expect(ats).toEqual([...ats].sort((a, b) => a - b));
        for (const at of ats) {
          expect(at).toBeGreaterThanOrEqual(0);
          expect(at).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('getChapter resolves by id', () => {
    expect(getChapter('orbit').index).toBe(6);
  });
});
