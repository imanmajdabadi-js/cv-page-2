'use client';

import { useEffect, useRef } from 'react';
import { experienceStore } from '@/experience/store';

interface Props {
  text: string;
  /** Progress at which the first word starts / the last word finishes (chapter 10 progress). */
  start?: number;
  end?: number;
  className?: string;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Word-by-word reveal as a pure function of chapter-10 progress (scrubbed, reversible). Server
 * HTML is fully visible; styles are written straight to the DOM, so there are no re-renders.
 * Under reduced motion the words stay put and just crossfade in with the chapter.
 */
export function RevealWords({ text, start = 0, end = 0.4, className }: Props) {
  const root = useRef<HTMLSpanElement>(null);
  const words = text.split(/\s+/).filter(Boolean);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const nodes = Array.from(el.querySelectorAll<HTMLElement>('[data-word]'));
    const n = nodes.length;
    const apply = () => {
      const { chapterProgress, reducedMotion } = experienceStore.getState();
      const p = clamp01((chapterProgress.connection - start) / Math.max(end - start, 1e-6));
      nodes.forEach((node, i) => {
        // Each word owns a window of the overall reveal; windows overlap by half.
        const w = clamp01(p * (n + 1) - i);
        node.style.opacity = String(w);
        node.style.transform = reducedMotion ? 'none' : `translateY(${(1 - w) * 0.35}em)`;
      });
    };
    apply();
    const unsub = experienceStore.subscribe(apply);
    return () => {
      unsub();
      nodes.forEach((node) => {
        node.style.opacity = '';
        node.style.transform = '';
      });
    };
  }, [start, end, text]);

  return (
    <span ref={root} className={className}>
      {words.map((w, i) => (
        <span key={i}>
          <span data-word className="inline-block will-change-transform">
            {w}
          </span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </span>
  );
}
