import { describe, expect, it, vi } from 'vitest';
import { CHAPTER_IDS, createPatchBatcher, experienceStore, initialChapterProgress } from '../store';
import { activeChapterAt, chapterRange, chapterScrollY, rangeProgress } from '../scroll';
import { normalizePointer } from '../pointer';

describe('store', () => {
  it('has spec initial state', () => {
    const s = experienceStore.getState();
    expect(s.activeChapter).toBe('entrance');
    expect(Object.keys(s.chapterProgress)).toEqual([...CHAPTER_IDS]);
    expect(Object.values(initialChapterProgress()).every((v) => v === 0)).toBe(true);
    s.set({ inspecting: true });
    expect(experienceStore.getState().inspecting).toBe(true);
    s.set({ inspecting: false });
  });
});

describe('patch batcher', () => {
  it('merges patches into one set', () => {
    const apply = vi.fn();
    const b = createPatchBatcher(apply);
    b.queue({ progress: 0.1, chapterProgress: { hero: 0.5 } as never });
    b.queue({ progress: 0.2, chapterProgress: { orbit: 0.3 } as never });
    expect(b.flush()).toBe(true);
    expect(apply).toHaveBeenCalledTimes(1);
    expect(apply.mock.calls[0]![0]).toEqual({
      progress: 0.2,
      chapterProgress: { hero: 0.5, orbit: 0.3 },
    });
    expect(b.flush()).toBe(false);
  });
});

describe('progress math', () => {
  it('tall section: top top -> bottom bottom', () => {
    expect(chapterRange(1000, 3000, 800)).toEqual({ start: 1000, end: 3200 });
  });
  it('short section: bottom top', () => {
    expect(chapterRange(1000, 500, 800)).toEqual({ start: 1000, end: 1500 });
  });
  it('is clamped and deterministic (reversible)', () => {
    const { start, end } = chapterRange(1000, 3000, 800);
    const ys = [0, 1000, 1500, 2100, 3200, 5000];
    const down = ys.map((y) => rangeProgress(y, start, end));
    const up = [...ys]
      .reverse()
      .map((y) => rangeProgress(y, start, end))
      .reverse();
    expect(up).toEqual(down);
    expect(down[0]).toBe(0);
    expect(down[5]).toBe(1);
    expect(rangeProgress(2100, start, end)).toBeCloseTo(0.5);
  });
  it('handles degenerate range', () => {
    expect(rangeProgress(5, 10, 10)).toBe(0);
    expect(rangeProgress(15, 10, 10)).toBe(1);
  });
  it('scrollToChapter offset math', () => {
    expect(chapterScrollY(1000, 3000, 800, 0)).toBe(1000);
    expect(chapterScrollY(1000, 3000, 800, 0.5)).toBe(2100);
    expect(chapterScrollY(1000, 3000, 800, 2)).toBe(3200);
    expect(chapterScrollY(1000, 3000, 800, -1)).toBe(1000);
  });
  it('active chapter by viewport center', () => {
    const boxes = [
      { id: 'entrance' as const, top: 0, height: 1000 },
      { id: 'hero' as const, top: 1000, height: 2000 },
    ];
    expect(activeChapterAt(0, 800, boxes)).toBe('entrance');
    expect(activeChapterAt(700, 800, boxes)).toBe('hero');
    expect(activeChapterAt(99999, 800, boxes)).toBe('hero');
    expect(activeChapterAt(0, 800, [])).toBeNull();
  });
});

describe('pointer', () => {
  it('normalizes to -1..1', () => {
    expect(normalizePointer(0, 0, 100, 100)).toEqual({ x: -1, y: -1 });
    expect(normalizePointer(50, 100, 100, 100)).toEqual({ x: 0, y: 1 });
    expect(normalizePointer(500, -5, 100, 100)).toEqual({ x: 1, y: -1 });
  });
});
