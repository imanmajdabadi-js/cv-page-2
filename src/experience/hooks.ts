'use client';

import { useEffect, useRef, type MutableRefObject } from 'react';
import { experienceStore, useExperience, type ChapterId, type DeviceTier } from './store';

/** Live chapter progress (0..1) in a ref. Updated via subscribe; never triggers a render. */
export function useChapterProgress(id: ChapterId): MutableRefObject<number> {
  const ref = useRef(experienceStore.getState().chapterProgress[id]);
  useEffect(() => {
    ref.current = experienceStore.getState().chapterProgress[id];
    return experienceStore.subscribe((s) => {
      ref.current = s.chapterProgress[id];
    });
  }, [id]);
  return ref;
}

export const useIsActive = (id: ChapterId): boolean => useExperience((s) => s.activeChapter === id);
export const useTier = (): DeviceTier => useExperience((s) => s.tier);
export const useReducedMotion = (): boolean => useExperience((s) => s.reducedMotion);
export const useDirection = (): 'ltr' | 'rtl' => useExperience((s) => s.dir);
