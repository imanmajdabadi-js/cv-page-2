'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useRef, type CSSProperties } from 'react';
import { experienceStore, useExperience } from '@/experience/store';
import { scrollToChapter } from '@/experience/scroll';
import { LAYER_COUNT, activeLayer, explodeAmount, segmentCenter } from './math';

export interface LayerView {
  id: string;
  title: string;
  description: string;
  skills: string[];
}

/**
 * CSS 3D exploded stack for `low` tier / no WebGL. `--explode` is written straight to the DOM
 * from a store subscription (no React re-render per frame).
 */
function CardStack({ layers, active, dir }: { layers: LayerView[]; active: number; dir: 'ltr' | 'rtl' }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const write = (p: number) => {
      ref.current?.style.setProperty('--explode', explodeAmount(p).toFixed(4));
    };
    write(experienceStore.getState().chapterProgress.layers);
    let last = -1;
    return experienceStore.subscribe((s) => {
      const p = s.chapterProgress.layers;
      if (p === last) return;
      last = p;
      write(p);
    });
  }, []);
  const mid = (layers.length - 1) / 2;
  // In RTL, flip the Z rotation so cards fan in the correct visual direction
  const rotateZ = dir === 'rtl' ? '22deg' : '-22deg';
  // In RTL, reverse the stacking order so the active card appears on the correct side
  const zIndexMultiplier = dir === 'rtl' ? -1 : 1;
  // Wider container for RTL to accommodate fanned cards + Persian text
  const containerMaxWidth = dir === 'rtl' ? 'max-w-md' : 'max-w-sm';
  // RTL needs larger gap & lift so fanned cards separate cleanly; LTR keeps original values
  const gapMultiplier = dir === 'rtl' ? '4.5rem' : '2.2rem';
  const activeLift = dir === 'rtl' ? '2.5rem' : '0.8rem';

  return (
    <div
      aria-hidden="true"
      data-layers-cards
      className={`relative mx-auto h-56 w-full ${containerMaxWidth} overflow-x-clip [perspective:900px] sm:h-72`}
    >
      <div
        ref={ref}
        className={`absolute inset-0 [transform:translateY(-0.5rem)_rotateX(55deg)_rotateZ(${rotateZ})] [--explode:0] [--gap:calc(0.25rem+var(--explode)*${gapMultiplier})] [transform-style:preserve-3d]`}
      >
        {layers.map((l, i) => {
          const on = i === active;
          // In RTL, reverse the Z stacking order
          const zOffset = (mid - i) * zIndexMultiplier;
          return (
            <div
              key={l.id}
              data-active={on}
              className={`absolute start-1/2 top-1/2 flex h-28 min-w-[12rem] max-w-[16rem] items-center justify-center rounded-xl border px-3 text-center text-sm font-medium transition-[border-color,background-color,color,z-index] duration-300 motion-reduce:transition-none sm:h-36 ${
                on ? 'border-accent bg-surface-2 text-text z-10' : 'border-line bg-surface text-muted'
              }`}
              style={
                {
                  '--lift': on ? activeLift : '0rem',
                  transform: `translate(-50%, -50%) translateZ(calc(${zOffset} * var(--gap) + var(--lift)))`,
                  zIndex: on ? 10 : undefined,
                } as CSSProperties
              }
            >
              <span dir={dir}>{l.title}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Sticky engineering-layers panel: ordered list, mini-map and (low tier) CSS 3D card stack. */
export function LayersView({ layers, dir }: { layers: LayerView[]; dir: 'ltr' | 'rtl' }) {
  const t = useTranslations('layers');
  const format = useFormatter();
  const active = useExperience((s) => activeLayer(s.chapterProgress.layers));
  const fallback = useExperience((s) => s.tier === 'low' || !s.webgl);
  const pad = (n: number) => format.number(n, { minimumIntegerDigits: 2, useGrouping: false });
  const total = Math.min(LAYER_COUNT, layers.length);

  // Allow wider column for RTL (Persian text is wider with Vazirmatn)
  const gridCols = dir === 'rtl' ? 'lg:grid-cols-[minmax(0,42rem)_1fr]' : 'lg:grid-cols-[minmax(0,32rem)_1fr]';

  return (
    <div className={`grid min-w-0 gap-6 ${gridCols}`}>
      <div className="flex min-w-0 gap-4">
        <ol aria-label={t('listLabel')} className="flex min-w-0 flex-1 flex-col gap-1">
          {layers.map((l, i) => {
            const on = i === active;
            return (
              <li
                key={l.id}
                aria-current={on ? 'step' : undefined}
                data-active={on}
                className={`min-w-0 border-s-2 ps-4 transition-colors duration-300 motion-reduce:transition-none ${
                  on ? 'border-accent' : 'border-line'
                }`}
              >
                <div className="flex items-baseline gap-3">
                  <span
                    className={`font-mono text-xs tabular-nums ${on ? 'text-accent' : 'text-muted'}`}
                  >
                    {on ? t('counter', { current: pad(i + 1), total: pad(total) }) : pad(i + 1)}
                  </span>
                  <h3
                    className={`break-words transition-[font-size] duration-300 motion-reduce:transition-none ${
                      on ? 'text-text text-xl font-semibold' : 'text-muted text-sm'
                    }`}
                  >
                    {l.title}
                  </h3>
                </div>
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none ${
                    on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="text-text mt-2 text-sm break-words">{l.description}</p>
                    <ul aria-label={t('skills')} className="mt-3 flex flex-wrap gap-2 pb-1">
                      {l.skills.map((s, k) => (
                        <li
                          key={k}
                          className="border-line text-muted max-w-full rounded-full border px-3 py-1 text-xs break-words"
                        >
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <nav aria-label={t('mapLabel')} className="shrink-0 self-center">
          <ul className="flex flex-col">
            {layers.map((l, i) => {
              const on = i === active;
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    aria-label={t('goTo', { n: pad(i + 1), title: l.title })}
                    aria-current={on ? 'step' : undefined}
                    onClick={(e) => {
                      const btn = e.currentTarget;
                      scrollToChapter('layers', { offset: segmentCenter(i), duration: 0.8 });
                      // scrollToChapter moves focus to the heading; keep it on the tick.
                      btn.focus({ preventScroll: true });
                    }}
                    className="group relative flex h-6 w-9 items-center justify-end rounded-sm after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-['']"
                  >
                    <span
                      className={`group-hover:bg-accent block h-0.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none ${
                        on ? 'bg-accent w-8' : 'bg-line w-4'
                      }`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
      {fallback ? <CardStack layers={layers} active={active} dir={dir} /> : null}
    </div>
  );
}
