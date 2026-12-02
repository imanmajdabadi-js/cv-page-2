import { createStore, type StoreApi } from 'zustand/vanilla';
import { useStore } from 'zustand';

// Canonical definitions live in src/chapters/types.ts (task 07); re-exported for existing importers.
import { CHAPTER_IDS, type ChapterId } from '@/chapters/types';

export { CHAPTER_IDS };
export type { ChapterId };

export type DeviceTier = 'high' | 'medium' | 'low';

export interface ExperienceState {
  progress: number; // 0..1 across the whole page
  activeChapter: ChapterId;
  chapterProgress: Record<ChapterId, number>; // each 0..1 (clamped)
  tier: DeviceTier;
  webgl: boolean; // false -> StaticFallback
  reducedMotion: boolean;
  theme: 'dark' | 'light';
  locale: 'en' | 'fa';
  dir: 'ltr' | 'rtl';
  pointer: { x: number; y: number }; // normalized -1..1, 0 on touch devices
  focus: { chapter: ChapterId; id: string } | null;
  inspecting: boolean;
  set: (patch: Partial<ExperienceState>) => void;
}

export function initialChapterProgress(): Record<ChapterId, number> {
  return Object.fromEntries(CHAPTER_IDS.map((id) => [id, 0])) as Record<ChapterId, number>;
}

export const experienceStore: StoreApi<ExperienceState> = createStore<ExperienceState>()((set) => ({
  progress: 0,
  activeChapter: 'entrance',
  chapterProgress: initialChapterProgress(),
  tier: 'high', // set later by task 07
  webgl: true, // set later by task 07
  reducedMotion: false,
  theme: 'dark',
  locale: 'en',
  dir: 'ltr',
  pointer: { x: 0, y: 0 },
  focus: null,
  inspecting: false,
  // chapterProgress patches are partial (one chapter per trigger): shallow-merge so no key is lost.
  set: (patch) =>
    set((state) =>
      patch.chapterProgress
        ? { ...patch, chapterProgress: { ...state.chapterProgress, ...patch.chapterProgress } }
        : patch,
    ),
}));

export const useExperience = <T>(selector: (s: ExperienceState) => T): T =>
  useStore(experienceStore, selector);

/**
 * Collects patches and applies them with a single `set` per flush (one per tick).
 * Later patches override earlier ones; `chapterProgress` is shallow-merged.
 */
export function createPatchBatcher(apply: (patch: Partial<ExperienceState>) => void) {
  let pending: Partial<ExperienceState> | null = null;
  return {
    queue(patch: Partial<ExperienceState>) {
      if (!pending) pending = {};
      const { chapterProgress, ...rest } = patch;
      Object.assign(pending, rest);
      if (chapterProgress) {
        pending.chapterProgress = { ...pending.chapterProgress, ...chapterProgress } as Record<
          ChapterId,
          number
        >;
      }
    },
    flush() {
      if (!pending) return false;
      const p = pending;
      pending = null;
      apply(p);
      return true;
    },
  };
}
