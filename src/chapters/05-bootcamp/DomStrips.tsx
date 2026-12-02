'use client';

import { useRef } from 'react';
import { useTier } from '@/experience/hooks';
import { experienceStore, useExperience } from '@/experience/store';
import { seg, useScrub } from '../04-law-to-logic/scrub';
import {
  DOM_STRIP_COUNT,
  bezierPoint,
  bezierTangentAngle,
  domStripPath,
  travel,
  type Bezier2,
} from './paths';

const PATHS: Bezier2[] = Array.from({ length: DOM_STRIP_COUNT }, (_, i) =>
  domStripPath(i, DOM_STRIP_COUNT),
);
const pt: [number, number] = [0, 0];

/**
 * DOM fallback for the converging code lines (tier `low`, or no WebGL): thin dashed
 * strips moved along curved paths with CSS transforms. Decorative.
 */
export function DomStrips() {
  const tier = useTier();
  const webgl = useExperience((s) => s.webgl);
  if (tier !== 'low' && webgl) return null;
  return <Strips />;
}

function Strips() {
  const refs = useRef<Array<HTMLSpanElement | null>>([]);
  useScrub('bootcamp', (p, reduced) => {
    const sign = experienceStore.getState().dir === 'rtl' ? -1 : 1;
    const hw = window.innerWidth / 2;
    const hh = window.innerHeight / 2;
    refs.current.forEach((el, i) => {
      if (!el) return;
      if (reduced) {
        el.style.opacity = '0';
        return;
      }
      const t = travel(p, i);
      const b = PATHS[i]!;
      bezierPoint(b, t, pt);
      const ang = bezierTangentAngle(b, t);
      el.style.transform = `translate3d(${pt[0] * hw * sign}px, ${pt[1] * hh}px, 0) rotate(${sign === 1 ? ang : Math.PI - ang}rad) scaleX(${1 - 0.6 * t})`;
      el.style.opacity = String(seg(t, 0, 0.12) * (1 - seg(t, 0.85, 1)) * 0.8);
    });
  });
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {PATHS.map((_, i) => (
        <span
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="text-accent-2 absolute start-1/2 top-1/2 -ms-12 block h-[2px] w-24"
          style={{
            opacity: 0,
            backgroundImage:
              'repeating-linear-gradient(90deg, currentColor 0 10px, transparent 10px 16px)',
          }}
        />
      ))}
    </div>
  );
}
