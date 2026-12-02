'use client';

import { useEffect, useRef } from 'react';
import { experienceStore, type ChapterId } from '@/experience/store';

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Linear 0..1 ramp of `p` between `a` and `b`. */
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Calls `apply(progress, reducedMotion)` whenever the chapter progress (or reduced-motion flag)
 * changes, outside React's render cycle. Use it to write styles through refs: no re-renders.
 */
export function useScrub(id: ChapterId, apply: (progress: number, reduced: boolean) => void): void {
  const applyRef = useRef(apply);
  useEffect(() => {
    applyRef.current = apply;
  });
  useEffect(() => {
    let lastP = NaN;
    let lastR: boolean | null = null;
    const run = () => {
      const s = experienceStore.getState();
      const p = s.chapterProgress[id];
      if (p === lastP && s.reducedMotion === lastR) return;
      lastP = p;
      lastR = s.reducedMotion;
      applyRef.current(p, s.reducedMotion);
    };
    run();
    return experienceStore.subscribe(run);
  }, [id]);
}
