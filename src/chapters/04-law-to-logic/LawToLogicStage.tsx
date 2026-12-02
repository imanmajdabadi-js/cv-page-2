'use client';

import { useRef, type ReactNode } from 'react';
import { CodeGrid } from './CodeGrid';
import { scrambleResolve } from './scramble';
import { seg, smooth, useScrub } from './scrub';

interface Props {
  heading: ReactNode;
  fromLabel: string;
  toLabel: string;
  body: string[];
  locale: 'en' | 'fa';
}

const SEED = 4;
const PARA_START = 0.08;
const PARA_STEP = 0.12;
const PARA_SPAN = 0.16;
const RESOLVE_FROM = 0.72;
const RESOLVE_TO = 0.93;

/**
 * Sticky stage for chapter 04. Everything is a pure function of chapter progress, written to the
 * DOM through refs (no React re-renders while scrolling).
 */
export function LawToLogicStage({ heading, fromLabel, toLabel, body, locale }: Props) {
  const gridRef = useRef<SVGGElement>(null);
  const flowRef = useRef<SVGGElement>(null);
  const fromRefEl = useRef<HTMLParagraphElement>(null);
  const paraRefs = useRef<Array<HTMLParagraphElement | null>>([]);
  const toWrapRef = useRef<HTMLDivElement>(null);
  const toVisualRef = useRef<HTMLSpanElement>(null);
  const lastText = useRef<string | null>(null);

  useScrub('law-to-logic', (p, reduced) => {
    const unfold = smooth(seg(p, 0.1, 0.8));
    const shear = reduced ? 0 : smooth(seg(p, 0.1, 0.45));
    if (gridRef.current) {
      gridRef.current.style.opacity = String(0.16 * (1 - unfold));
      gridRef.current.style.transform = `skewX(${-shear * 14}deg)`;
      gridRef.current.style.transformOrigin = '50% 50%';
    }
    if (flowRef.current) flowRef.current.style.opacity = String(0.2 * unfold);

    if (fromRefEl.current) {
      fromRefEl.current.style.opacity = String(seg(p, 0, 0.08) * (1 - 0.45 * seg(p, 0.7, 0.9)));
    }
    paraRefs.current.forEach((el, i) => {
      if (!el) return;
      const t = seg(p, PARA_START + i * PARA_STEP, PARA_START + i * PARA_STEP + PARA_SPAN);
      el.style.opacity = String(t);
      el.style.transform = reduced ? 'none' : `translateY(${(1 - t) * 16}px)`;
    });

    const s = seg(p, RESOLVE_FROM, RESOLVE_TO);
    if (toWrapRef.current) toWrapRef.current.style.opacity = String(seg(p, RESOLVE_FROM, 0.77));
    const visual = toVisualRef.current;
    if (visual) {
      // Persian: no glyph scrambling (it breaks joining). Blur-resolve instead.
      const text = reduced ? toLabel : scrambleResolve(toLabel, s, SEED, locale);
      if (lastText.current !== text) {
        visual.textContent = text;
        lastText.current = text;
      }
      visual.style.filter =
        locale === 'fa' && !reduced && s < 1 ? `blur(${((1 - s) * 8).toFixed(2)}px)` : 'none';
    }
  });

  return (
    <div className="sticky top-0 flex min-h-svh items-center overflow-hidden">
      <CodeGrid gridRef={gridRef} flowRef={flowRef} />
      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-6 py-24 md:grid-cols-2 md:items-center md:gap-16">
        <div className="text-scrim flex flex-col gap-6">
          {heading}
          <p
            ref={fromRefEl}
            className="border-accent text-muted max-w-full border-s-2 ps-4 font-mono text-sm font-medium tracking-[0.18em] break-words uppercase"
          >
            {fromLabel}
          </p>
          <div className="flex flex-col gap-4">
            {body.map((paragraph, i) => (
              <p
                key={i}
                ref={(el) => {
                  paraRefs.current[i] = el;
                }}
                className="text-text max-w-prose text-base leading-relaxed break-words"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
        <div ref={toWrapRef} className="min-h-[3.5rem]" data-testid="law-to-label">
          {/* Screen readers and crawlers always get the final text. */}
          <span className="sr-only">{toLabel}</span>
          <span
            ref={toVisualRef}
            aria-hidden="true"
            className="font-display text-text block text-[clamp(2.25rem,6vw,4.75rem)] leading-[1.05] font-semibold break-words"
          >
            {toLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
