import { getLocale } from 'next-intl/server';
import { getContentProvider } from '@/content/provider';
import type { Locale } from '@/content/provider';
import type { ChapterSectionProps } from '../types';
import { definition } from './definition';
import { ScrollHint } from './ScrollHint';

/**
 * Chapter 01: the digital entrance. Mostly the 3D scene; the DOM is an accent radial gradient
 * (so the first paint already looks lit before the canvas mounts) and a small scroll hint.
 * The name and roles are painted from first paint by the hero stage (chapter 02).
 */
export async function Section({ title, hideTitle = false }: ChapterSectionProps) {
  const locale = (await getLocale()) as Locale;
  const hero = await getContentProvider().getHero(locale);
  const headingId = `${definition.id}-heading`;

  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={headingId}
      style={{ minHeight: `${definition.length * 100}svh` }}
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(70% 60% at 50% 45%, color-mix(in srgb, var(--accent) 26%, transparent) 0%, color-mix(in srgb, var(--accent-2) 8%, transparent) 45%, transparent 75%)',
          }}
        />
        <h2 id={headingId} className={hideTitle ? 'sr-only' : undefined}>
          {title}
        </h2>
        <ScrollHint label={hero.scrollHint} />
      </div>
    </section>
  );
}
