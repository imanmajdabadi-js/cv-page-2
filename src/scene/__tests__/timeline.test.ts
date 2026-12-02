import { describe, expect, it } from 'vitest';
import type { ChapterDefinition, ChapterKeyframe } from '@/chapters/types';
import { chapters } from '@/chapters/registry';
import { CHAPTER_IDS } from '@/chapters/types';
import { initialChapterProgress, type ExperienceState } from '@/experience/store';
import {
  blendPose,
  dampSmoothTime,
  easings,
  keyframesFor,
  registerFocusPose,
  sampleKeyframes,
  sampleScene,
  tiltEnabled,
  tiltTarget,
} from '../timeline';

const kf = (
  at: number,
  x: number,
  mix: number,
  extra: Partial<ChapterKeyframe> = {},
): ChapterKeyframe => ({
  at,
  camera: { position: [x, 0, 10], target: [x, 0, 0] },
  motif: { from: 'seed', to: 'structure', mix },
  ...extra,
});

const def = (over: Partial<ChapterDefinition> = {}): ChapterDefinition => ({
  id: 'entrance',
  index: 1,
  length: 1,
  keyframes: [kf(0, 0, 0), kf(1, 10, 1)],
  ...over,
});

function state(over: Partial<ExperienceState> = {}): ExperienceState {
  return {
    progress: 0,
    activeChapter: 'entrance',
    chapterProgress: initialChapterProgress(),
    tier: 'high',
    webgl: true,
    reducedMotion: false,
    theme: 'dark',
    locale: 'en',
    dir: 'ltr',
    pointer: { x: 0, y: 0 },
    focus: null,
    inspecting: false,
    set: () => {},
    ...over,
  };
}

describe('easings', () => {
  it.each(['linear', 'inOut', 'out'] as const)('%s hits 0 and 1', (name) => {
    expect(easings[name](0)).toBe(0);
    expect(easings[name](1)).toBeCloseTo(1, 10);
  });
  it('inOut is symmetric at 0.5; out is front-loaded', () => {
    expect(easings.inOut(0.5)).toBeCloseTo(0.5, 10);
    expect(easings.out(0.5)).toBeGreaterThan(0.5);
  });
});

describe('sampleKeyframes', () => {
  const frames = [kf(0, 0, 0), kf(0.5, 10, 0.5), kf(1, 30, 1)];
  it('returns the boundary keyframes exactly', () => {
    expect(sampleKeyframes(frames, 0).camera.position[0]).toBe(0);
    expect(sampleKeyframes(frames, 1).camera.position[0]).toBe(30);
    expect(sampleKeyframes(frames, -1).camera.position[0]).toBe(0);
    expect(sampleKeyframes(frames, 2).camera.position[0]).toBe(30);
  });
  it('interpolates linearly at midpoints, per segment', () => {
    expect(sampleKeyframes(frames, 0.25).camera.position[0]).toBeCloseTo(5);
    expect(sampleKeyframes(frames, 0.75).camera.position[0]).toBeCloseTo(20);
    expect(sampleKeyframes(frames, 0.25).motif.mix).toBeCloseTo(0.25);
  });
  it('applies the later keyframe ease', () => {
    const f = [kf(0, 0, 0), kf(1, 10, 1, { ease: 'out' })];
    expect(sampleKeyframes(f, 0.5).camera.position[0]).toBeCloseTo(10 * easings.out(0.5));
  });
  it('defaults fov and light, and lerps them', () => {
    const f = [
      kf(0, 0, 0),
      {
        ...kf(1, 0, 1),
        camera: { position: [0, 0, 10], target: [0, 0, 0], fov: 65 },
        light: { key: 2 },
      },
    ] as ChapterKeyframe[];
    const mid = sampleKeyframes(f as ChapterKeyframe[], 0.5);
    expect(mid.camera.fov).toBeCloseTo(55);
    expect(mid.light).toEqual({ key: 1.5, rim: 1, ambient: 1 });
  });
  it('emits the later from/to when the pair differs', () => {
    const f = [
      kf(0, 0, 0),
      { ...kf(1, 0, 1), motif: { from: 'grid', to: 'network', mix: 1 } },
    ] as ChapterKeyframe[];
    const m = sampleKeyframes(f, 0.5).motif;
    expect(m).toMatchObject({ from: 'grid', to: 'network' });
    expect(m.mix).toBeCloseTo(0.5);
  });
  it('handles a single keyframe', () => {
    expect(sampleKeyframes([kf(0, 3, 0.4)], 0.7).camera.position[0]).toBe(3);
  });
});

describe('keyframesFor', () => {
  const d = def({ tabletKeyframes: [kf(0, 1, 0)], mobileKeyframes: [kf(0, 2, 0)] });
  it('selects per tier', () => {
    expect(keyframesFor(d, 'high')).toBe(d.keyframes);
    expect(keyframesFor(d, 'medium')).toBe(d.tabletKeyframes);
    expect(keyframesFor(d, 'low')).toBe(d.mobileKeyframes);
  });
  it('falls back to the desktop set', () => {
    const plain = def();
    expect(keyframesFor(plain, 'medium')).toBe(plain.keyframes);
    expect(keyframesFor(plain, 'low')).toBe(plain.keyframes);
  });
});

describe('sampleScene', () => {
  const defs = [def(), def({ id: 'hero', index: 2, keyframes: [kf(0, 10, 0), kf(1, 20, 1)] })];

  it('samples the active chapter at its progress', () => {
    const s = state({ chapterProgress: { ...initialChapterProgress(), entrance: 0.5 } });
    expect(sampleScene(s, defs).camera.position[0]).toBeCloseTo(5);
  });
  it('is reversible: same state, same pose', () => {
    const at = (p: number) =>
      sampleScene(state({ chapterProgress: { ...initialChapterProgress(), entrance: p } }), defs)
        .camera.position[0];
    const forward = at(0.3);
    at(0.9);
    expect(at(0.3)).toBe(forward);
  });
  it('keeps the previous chapter until the active one starts (no early jump)', () => {
    const s = state({
      activeChapter: 'hero',
      chapterProgress: { ...initialChapterProgress(), entrance: 0.8, hero: 0 },
    });
    expect(sampleScene(s, defs).camera.position[0]).toBeCloseTo(8);
    const started = state({
      activeChapter: 'hero',
      chapterProgress: { ...initialChapterProgress(), entrance: 1, hero: 0 },
    });
    expect(sampleScene(started, defs).camera.position[0]).toBeCloseTo(10);
  });
  it('mirrors x in rtl, unless mirrorInRtl is false', () => {
    const p = { ...initialChapterProgress(), entrance: 1 };
    const rtl = sampleScene(state({ dir: 'rtl', chapterProgress: p }), defs).camera;
    expect(rtl.position[0]).toBeCloseTo(-10);
    expect(rtl.target[0]).toBeCloseTo(-10);
    expect(rtl.position[2]).toBe(10);
    const off = [def({ mirrorInRtl: false })];
    expect(
      sampleScene(state({ dir: 'rtl', chapterProgress: p }), off).camera.position[0],
    ).toBeCloseTo(10);
  });
  it('blends to the focus pose with weight 1 while focus is set', () => {
    const unregister = registerFocusPose('entrance', 'node-1', {
      position: [1, 2, 3],
      target: [4, 5, 6],
      fov: 30,
    });
    const s = state({ focus: { chapter: 'entrance', id: 'node-1' } });
    expect(sampleScene(s, defs).camera).toEqual({
      position: [1, 2, 3],
      target: [4, 5, 6],
      fov: 30,
    });
    unregister();
    const s2 = state({ focus: { chapter: 'entrance', id: 'node-1' } });
    expect(sampleScene(s2, defs).camera.position[0]).toBe(0);
  });
  it('blendPose weights', () => {
    const a = { position: [0, 0, 0], target: [0, 0, 0], fov: 40 } as const;
    const b = { position: [10, 0, 0], target: [0, 0, 0], fov: 60 } as const;
    expect(
      blendPose(
        { ...a, position: [...a.position], target: [...a.target] },
        { ...b, position: [...b.position], target: [...b.target] },
        0.5,
      ).fov,
    ).toBe(50);
  });
  it('registry stubs sample cleanly across the whole journey', () => {
    for (const id of CHAPTER_IDS) {
      for (const p of [0, 0.5, 1]) {
        const s = state({
          activeChapter: id,
          chapterProgress: { ...initialChapterProgress(), [id]: p },
        });
        const cam = sampleScene(s, chapters).camera;
        expect(cam.position.every(Number.isFinite)).toBe(true);
      }
    }
  });
});

describe('reduced motion and tilt', () => {
  it('snaps (no damping) and disables tilt under reduced motion', () => {
    expect(dampSmoothTime({ reducedMotion: true })).toBe(0);
    expect(dampSmoothTime({ reducedMotion: false })).toBeGreaterThan(0);
    expect(tiltEnabled({ tier: 'high', reducedMotion: true })).toBe(false);
    expect(tiltEnabled({ tier: 'low', reducedMotion: false })).toBe(false);
    expect(tiltEnabled({ tier: 'medium', reducedMotion: false })).toBe(true);
  });
  it('tilt stays within 3 degrees and is zero at pointer 0', () => {
    const pos: [number, number, number] = [0, 0, 10];
    const tgt: [number, number, number] = [0, 0, 0];
    expect(tiltTarget(pos, tgt, { x: 0, y: 0 })).toEqual(tgt);
    const angle = (t: [number, number, number]) => {
      const a = [0, 0, -10];
      const b = [t[0] - pos[0], t[1] - pos[1], t[2] - pos[2]];
      const d = a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
      return (Math.acos(d / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI;
    };
    for (const p of [
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: -1, y: 1 },
      { x: 5, y: -5 },
      { x: 0, y: 1 },
    ]) {
      expect(angle(tiltTarget(pos, tgt, p))).toBeLessThanOrEqual(3.01);
    }
    expect(angle(tiltTarget(pos, tgt, { x: 1, y: 0 }))).toBeCloseTo(3, 1);
  });
});
