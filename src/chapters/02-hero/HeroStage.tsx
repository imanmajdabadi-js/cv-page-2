'use client';

import { useEffect, useRef } from 'react';
import { SmartImage } from '@/components/SmartImage';
import type { MediaAsset } from '@/content/types';
import { experienceStore, type ExperienceState } from '@/experience/store';
import {
  copyRecede,
  crossfade,
  deconstruct,
  isStageGone,
  lineExpand,
  portraitRecede,
  smoothstep,
} from '../03-transformation/motion';
import {
  lineDraw,
  lineDrawAt,
  nameScale,
  pointerOffset,
  portraitScale,
  type LayerId,
} from './motion';

/* Kinetic lines: strokes in a 1000 x 1000 box, drawn by stroke-dashoffset (pathLength = 1). */
const LINES = [
  'M60 700 C 260 520, 420 760, 640 560 S 900 380, 960 300',
  'M40 380 C 220 300, 360 480, 560 360 S 820 180, 980 220',
  'M120 880 C 300 820, 480 900, 700 780 S 900 700, 990 640',
  'M500 40 C 520 240, 460 420, 520 600 S 560 880, 500 980',
  'M0 520 L 1000 480',
] as const;

interface Props {
  /** Words of the name, in reading order. */
  words: string[];
  roles: string;
  positioning: string;
  portraitId: string;
  media: MediaAsset[];
}

const px = (v: number) => `${Math.round(v * 100) / 100}px`;
const num = (v: number) => String(Math.round(v * 1000) / 1000);

/**
 * Fixed hero composition shared by chapters 01-03: kinetic lines, layered portrait and the name.
 * It is visible from first paint (SSG), keeps its place while chapter 03 deconstructs it and then
 * disappears, so there is no hard section edge. Everything is written imperatively from the
 * experience store (no per-frame React renders); each value is a pure function of chapter progress.
 */
export function HeroStage({ words, roles, positioning, portraitId, media }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const outer = useRef<Record<LayerId, HTMLDivElement | null>>({
    glow: null,
    portrait: null,
    type: null,
  });
  const glow = useRef<HTMLDivElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const portrait = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const wordEls = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const apply = (s: ExperienceState) => {
      const r = root.current;
      if (!r) return;
      const e = s.chapterProgress.entrance;
      const h = s.chapterProgress.hero;
      const t = s.chapterProgress.transformation;
      const rm = s.reducedMotion;
      const low = s.tier === 'low';
      const sign = s.dir === 'rtl' ? -1 : 1;
      r.style.visibility = isStageGone(t) ? 'hidden' : 'visible';

      // Pointer parallax: desktop (fine pointer, high/medium), never under reduced motion.
      const pointerOn = !rm && !low;
      (Object.keys(outer.current) as LayerId[]).forEach((id) => {
        const el = outer.current[id];
        if (!el) return;
        const o = pointerOffset(s.pointer, id, pointerOn);
        el.style.transform = o.x || o.y ? `translate3d(${px(o.x)}, ${px(o.y)}, 0)` : '';
      });

      const fade = crossfade(t);

      // Words
      const n = wordEls.current.length;
      wordEls.current.forEach((el, i) => {
        if (!el) return;
        if (rm) {
          el.style.transform = '';
          el.style.filter = '';
          el.style.opacity = num(fade);
          return;
        }
        const d = deconstruct(t, i, n, sign);
        const sc = d.scale * nameScale(e, h);
        el.style.transform = `translate3d(${num(d.x)}vw, ${num(d.y)}vh, ${num(d.z)}px) scale(${num(sc)})`;
        el.style.filter = d.blur > 0.05 ? `blur(${num(d.blur)}px)` : '';
        el.style.opacity = num(d.opacity);
      });

      // Roles + positioning
      if (copy.current) {
        const c = copyRecede(t);
        copy.current.style.opacity = rm ? num(fade) : num(c.opacity);
        copy.current.style.transform = rm ? '' : `translate3d(0, ${num(c.y)}vh, 0)`;
      }

      // Portrait
      if (portrait.current) {
        if (rm) {
          portrait.current.style.transform = '';
          portrait.current.style.filter = '';
          portrait.current.style.opacity = num(fade);
        } else if (low) {
          // Single layer: a subtle progress-driven scale only.
          portrait.current.style.transform = `scale(${num(portraitScale(e, h) * portraitRecede(t).scale)})`;
          portrait.current.style.filter = '';
          portrait.current.style.opacity = num(portraitRecede(t).opacity);
        } else {
          const pr = portraitRecede(t);
          portrait.current.style.transform = `translate3d(0, 0, ${num(pr.z)}px) scale(${num(portraitScale(e, h) * pr.scale)})`;
          portrait.current.style.filter =
            pr.saturate < 0.999 ? `saturate(${num(pr.saturate)})` : '';
          portrait.current.style.opacity = num(pr.opacity);
        }
      }

      // Glow + kinetic lines
      if (glow.current) glow.current.style.opacity = num(rm ? fade : 1 - smoothstep(0.5, 1, t));
      if (lines.current) {
        const draw = rm ? 1 : lineDraw(e, h);
        const ex = rm ? { scale: 1, opacity: fade } : lineExpand(t);
        lines.current.style.transform = ex.scale === 1 ? '' : `scale(${num(ex.scale)})`;
        lines.current.style.opacity = num(ex.opacity);
        const paths = lines.current.querySelectorAll('path');
        paths.forEach((p, i) => {
          p.style.strokeDashoffset = num(1 - lineDrawAt(draw, i, paths.length));
        });
      }
    };

    apply(experienceStore.getState());
    return experienceStore.subscribe(apply);
  }, []);

  const initialDraw = lineDraw(0, 0);

  return (
    <div ref={root} data-hero-stage className="pointer-events-none fixed inset-0 overflow-hidden">
      {/* Layer 1: back glow + kinetic lines */}
      <div
        ref={(el) => {
          outer.current.glow = el;
        }}
        className="absolute inset-0 transition-transform duration-300 ease-out motion-reduce:transition-none"
      >
        <div ref={glow} className="absolute inset-0" aria-hidden="true">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(55% 55% at 62% 48%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 70%)',
            }}
          />
          <svg
            ref={lines}
            viewBox="0 0 1000 1000"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full origin-center"
            fill="none"
          >
            {LINES.map((d, i) => (
              <path
                key={d}
                d={d}
                pathLength={1}
                stroke={i % 2 ? 'var(--accent-2)' : 'var(--accent)'}
                strokeOpacity={0.55}
                strokeWidth={1.25}
                strokeLinecap="round"
                style={{
                  strokeDasharray: 1,
                  strokeDashoffset: 1 - lineDrawAt(initialDraw, i, LINES.length),
                }}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Layer 2: portrait, in space (no card) */}
      <div
        ref={(el) => {
          outer.current.portrait = el;
        }}
        className="absolute inset-0 transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ perspective: '1000px' }}
      >
        <div className="absolute inset-x-0 inset-y-[12svh] flex justify-center md:justify-end md:pe-[8vw]">
          <div
            ref={portrait}
            className="aspect-[3/4] h-full max-w-[80vw] md:max-w-[40vw]"
            style={{ transform: 'scale(1.05)' }}
          >
            <SmartImage
              mediaId={portraitId}
              media={media}
              priority
              sizes="(min-width: 768px) 40vw, 80vw"
              className="h-full w-full object-contain"
            />
          </div>
        </div>
      </div>

      {/* Layer 3: foreground type */}
      <div
        ref={(el) => {
          outer.current.type = el;
        }}
        className="absolute inset-0 transition-transform duration-300 ease-out motion-reduce:transition-none"
      >
        <div className="absolute inset-0 flex flex-col justify-center gap-5 px-4 md:px-[5vw]">
          <h1
            className="font-display text-halo max-w-full text-[clamp(3rem,12vw,11rem)] leading-[0.92] font-bold tracking-tight uppercase rtl:normal-case"
            style={{ perspective: '1000px' }}
          >
            {words.map((w, i) => (
              <span key={`${w}-${i}`}>
                {i > 0 ? ' ' : null}
                <span
                  ref={(el) => {
                    wordEls.current[i] = el;
                  }}
                  className="block will-change-transform"
                  style={{ transform: `scale(${num(nameScale(0, 0))})` }}
                >
                  {w}
                </span>
              </span>
            ))}
          </h1>
          <div ref={copy} className="text-scrim max-w-[34rem] space-y-3">
            <p className="font-display text-accent text-lg font-medium md:text-2xl">{roles}</p>
            <p className="text-muted text-base [overflow-wrap:anywhere] md:text-lg">
              {positioning}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
