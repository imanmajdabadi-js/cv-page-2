'use client';

import { useRef } from 'react';
import { formatNumber } from '@/content/format';
import { seg, smooth, useScrub } from '../04-law-to-logic/scrub';

interface Props {
  locale: 'en' | 'fa';
  /** e.g. "1st in class" (bootcamp.badgeLabel). */
  label: string;
  /** e.g. "Bamdad Bootcamp" (bootcamp.institution). */
  institution: string;
}

const REVEAL_FROM = 0.68;
const CX = 140;
const LEAVES = 9;
const SIDES = [1, -1] as const;

/** One laurel leaf: position and tilt along the arc on one side (side = 1 left, -1 right). */
function leaf(i: number, side: 1 | -1) {
  const u = i / (LEAVES - 1);
  const deg = 112 + u * 120; // from the bottom, up the side
  const rad = (deg * Math.PI) / 180;
  const R = 112;
  const x = CX + (side === 1 ? 1 : -1) * Math.cos(rad) * R;
  const y = CX + Math.sin(rad) * R;
  const rot = side * (deg - 25);
  return { x, y, rot };
}

/**
 * The "1st place" emblem (chapter 05): ring plus laurel abstraction with a large numeral. The
 * stroke-draw and scale are scrubbed by chapter progress from ~0.7. The numeral/label text is DOM;
 * the whole badge is one `img` with an accessible name, e.g. "1st in class — Bamdad Bootcamp".
 */
export function FirstPlaceBadge({ locale, label, institution }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const innerRef = useRef<SVGCircleElement>(null);
  const leafRefs = useRef<Array<SVGEllipseElement | null>>([]);
  const textRef = useRef<HTMLDivElement>(null);

  useScrub('bootcamp', (p, reduced) => {
    const t = seg(p, REVEAL_FROM, 1);
    const wrap = wrapRef.current;
    if (wrap) {
      wrap.style.opacity = String(seg(p, REVEAL_FROM, REVEAL_FROM + 0.08));
      wrap.style.transform = reduced ? 'none' : `scale(${0.85 + 0.15 * smooth(seg(t, 0, 0.6))})`;
    }
    const draw = (el: SVGGeometryElement | null, a: number, b: number) => {
      if (el) el.style.strokeDashoffset = String(reduced ? 0 : 1 - seg(t, a, b));
    };
    draw(ringRef.current, 0, 0.55);
    draw(innerRef.current, 0.1, 0.65);
    leafRefs.current.forEach((el, k) => {
      const i = k % LEAVES;
      draw(el, 0.2 + 0.4 * (i / LEAVES), 0.5 + 0.45 * (i / LEAVES));
    });
    if (textRef.current) textRef.current.style.opacity = String(seg(t, 0.3, 0.7));
  });

  const numeral = formatNumber(1, locale);
  const name = `${label} — ${institution}`;

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={name}
      data-testid="first-place-badge"
      className="text-accent relative mx-auto aspect-square w-[min(72vw,20rem)]"
    >
      <svg viewBox="0 0 280 280" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <circle cx={CX} cy={CX} r={96} className="fill-surface/70" stroke="none" />
        <circle
          ref={ringRef}
          cx={CX}
          cy={CX}
          r={96}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeDasharray={1}
          style={{ strokeDashoffset: 1 }}
        />
        <circle
          ref={innerRef}
          cx={CX}
          cy={CX}
          r={86}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={1}
          strokeDasharray={1}
          className="text-accent-2"
          style={{ strokeDashoffset: 1 }}
        />
        {SIDES.flatMap((side) =>
          Array.from({ length: LEAVES }, (_, i) => {
            const { x, y, rot } = leaf(i, side);
            return (
              <ellipse
                key={`${side}-${i}`}
                ref={(el) => {
                  leafRefs.current[(side === 1 ? 0 : LEAVES) + i] = el;
                }}
                cx={x}
                cy={y}
                rx={4.5}
                ry={12}
                pathLength={1}
                transform={`rotate(${rot} ${x} ${y})`}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeDasharray={1}
                className="text-accent-2"
                style={{ strokeDashoffset: 1 }}
              />
            );
          }),
        )}
      </svg>
      <div
        ref={textRef}
        className="absolute inset-0 flex flex-col items-center justify-center px-12 text-center"
      >
        <span className="font-display text-text text-[clamp(4rem,14vw,7rem)] leading-none font-bold">
          {numeral}
        </span>
        <span className="text-text mt-1 max-w-full text-sm font-medium tracking-widest break-words uppercase">
          {label}
        </span>
        <span className="text-muted mt-1 max-w-full text-xs break-words">
          <bdi>{institution}</bdi>
        </span>
      </div>
    </div>
  );
}
