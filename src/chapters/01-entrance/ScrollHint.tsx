'use client';

import { useEffect, useRef } from 'react';
import { experienceStore } from '@/experience/store';
import { hintOpacity } from '../02-hero/motion';

/** Small scroll hint. Its opacity is scrubbed by entrance progress (0 by 0.3); the bob is CSS-only. */
export function ScrollHint({ label }: { label: string }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const apply = () => {
      if (el.current) {
        el.current.style.opacity = String(
          hintOpacity(experienceStore.getState().chapterProgress.entrance),
        );
      }
    };
    apply();
    return experienceStore.subscribe(apply);
  }, []);

  return (
    <div
      ref={el}
      className="text-muted pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 text-xs tracking-[0.2em] uppercase"
    >
      <span>{label}</span>
      <span aria-hidden="true" className="entrance-hint-line bg-accent block h-10 w-px" />
    </div>
  );
}
