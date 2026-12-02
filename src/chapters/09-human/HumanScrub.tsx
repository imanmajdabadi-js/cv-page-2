'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { experienceStore } from '@/experience/store';
import styles from './Human.module.css';

/**
 * Writes the chapter progress to a CSS variable (`--hp`) and the tier/reduced-motion flags to data
 * attributes. All motion is then pure CSS of `--hp`, so there are no React re-renders per frame and
 * scrolling back reverses it exactly. Without JS the CSS default (`--hp: 1`) shows everything.
 */
export function HumanScrub({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = (s: ReturnType<typeof experienceStore.getState>) => {
      el.style.setProperty('--hp', s.reducedMotion ? '1' : String(s.chapterProgress.human));
      el.dataset.tier = s.tier;
      el.dataset.motion = s.reducedMotion ? 'reduced' : 'full';
    };
    apply(experienceStore.getState());
    return experienceStore.subscribe(apply);
  }, []);
  return (
    <div ref={ref} className={styles.root}>
      {children}
    </div>
  );
}
