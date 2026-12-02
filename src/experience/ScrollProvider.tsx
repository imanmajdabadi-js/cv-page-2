'use client';

import { useEffect, type ReactNode } from 'react';
import { experienceStore, type ExperienceState } from './store';

interface Props {
  locale: 'en' | 'fa';
  dir: 'ltr' | 'rtl';
  children: ReactNode;
}

export function ScrollProvider({ locale, dir, children }: Props) {
  // Environment sync: locale / dir.
  useEffect(() => {
    experienceStore.getState().set({ locale, dir });
  }, [locale, dir]);

  // gsap/lenis load in a separate chunk (initial-JS budget); native scroll works meanwhile.
  useEffect(() => {
    let stop: (() => void) | null = null;
    let cancelled = false;
    void import('./ScrollEngine').then((m) => {
      if (cancelled) return;
      stop = m.startScrollEngine();
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return <>{children}</>;
}

export type { ExperienceState };
