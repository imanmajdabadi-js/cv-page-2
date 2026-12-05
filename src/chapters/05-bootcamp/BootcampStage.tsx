'use client';

import { useRef, type ReactNode } from 'react';
import { experienceStore } from '@/experience/store';
import { seg, useScrub } from '../04-law-to-logic/scrub';
import { DomStrips } from './DomStrips';
import { FirstPlaceBadge } from './FirstPlaceBadge';
import { travel } from './paths';
import { bootcampSubProgress, bootcampAct } from './slots';

interface Props {
  heading?: ReactNode;
  bootcampHeading: string;
  body: string[];
  year: string;
  badgeLabel?: string;
  institution: string;
  locale: 'en' | 'fa';
  /** Optional photo (server-rendered SmartImage). */
  photo?: ReactNode;
  /** Index of this bootcamp in the list (0-based). */
  index: number;
  /** Total number of bootcamps. */
  total: number;
}

/** Sticky stage for chapter 05: copy, converging photo, first-place badge, DOM strips fallback. */
export function BootcampStage({
  heading,
  bootcampHeading,
  body,
  year,
  badgeLabel,
  institution,
  locale,
  photo,
  index,
  total,
}: Props) {
  const photoRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useScrub('bootcamp', (chapterP, reduced) => {
    // Map chapter progress (0..1) to this bootcamp's activation (0..1) and sub-progress (0..1)
    const act = bootcampAct(chapterP, index, total);
    const p = bootcampSubProgress(chapterP, index, total);

    // Show/hide the entire sticky container based on activation
    if (containerRef.current) {
      if (act <= 0.01) {
        containerRef.current.style.display = 'none';
      } else {
        containerRef.current.style.display = 'flex';
        containerRef.current.style.opacity = String(act);
      }
    }

    if (copyRef.current) copyRef.current.style.opacity = String(seg(p, 0.05, 0.3));
    const el = photoRef.current;
    if (!el) return;
    if (reduced) {
      el.style.opacity = String(seg(p, 0.45, 0.7));
      el.style.transform = 'rotate(-3deg)';
      return;
    }
    // Curved (quadratic Bezier) path in from the end-side edge to the framed position.
    const sign = experienceStore.getState().dir === 'rtl' ? -1 : 1;
    const t = travel(p, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    const u = 1 - t;
    const x0 = sign * w * 0.55;
    const y0 = -h * 0.4;
    const cx = sign * w * 0.05;
    const cy = -h * 0.5;
    const x = u * u * x0 + 2 * u * t * cx;
    const y = u * u * y0 + 2 * u * t * cy;
    el.style.opacity = String(seg(t, 0, 0.25));
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${1 + 0.8 * u}) rotate(${-3 + 14 * u * sign}deg)`;
  });

  return (
    <div
      ref={containerRef}
      className="sticky top-0 flex min-h-svh items-center overflow-hidden"
      style={{ display: 'none' }} // Hidden until activation > 0
    >
      <DomStrips />
      <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-6 py-24 md:grid-cols-2 md:items-center md:gap-16">
        <div ref={copyRef} className="flex flex-col gap-4">
          {heading}
          <h3 className="font-display text-text text-xl font-medium break-words">
            {bootcampHeading}
          </h3>
          {body.map((paragraph, i) => (
            <p key={i} className="text-text max-w-prose leading-relaxed break-words">
              {paragraph}
            </p>
          ))}
          <p className="text-muted text-sm break-words">{year}</p>
        </div>
        <div className="relative flex flex-col items-center gap-8 pb-4">
          {badgeLabel && <FirstPlaceBadge locale={locale} label={badgeLabel} institution={institution} />}
          {photo ? (
            <div
              ref={photoRef}
              className="border-line bg-surface w-44 overflow-hidden rounded-md border shadow-lg md:absolute md:-end-2 md:-bottom-10 md:w-52"
              style={{ opacity: 0 }}
            >
              {photo}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
