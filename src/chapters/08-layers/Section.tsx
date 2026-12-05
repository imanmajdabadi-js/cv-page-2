import { getLocale } from 'next-intl/server';
import { getContentProvider } from '@/content/provider';
import { localeDir } from '@/i18n/config';
import type { ChapterSectionProps } from '../types';
import { definition } from './definition';
import { LayersView } from './LayersView';

/**
 * Intro + layer panel. An async server component so the chapter reads its own YAML slice
 * (`engineering.yaml`) and `[locale]/page.tsx` needs no new call-site props.
 */
async function LayersBody() {
  const locale = (await getLocale()) as 'en' | 'fa';
  const engineering = await getContentProvider().getEngineering(locale);
  const layers = engineering.layers.map((l) => ({
    id: l.id,
    title: l.title,
    description: l.description,
    skills: l.skills,
  }));
  const dir = localeDir[locale];
  return (
    <>
      <p className="text-muted text-scrim max-w-xl break-words">{engineering.intro}</p>
      <LayersView layers={layers} dir={dir} />
    </>
  );
}

/** Chapter 08: the seven engineering layers. */
export function Section({ title, hideTitle = false, children }: ChapterSectionProps) {
  const headingId = `${definition.id}-heading`;
  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={headingId}
      style={{ minHeight: `${definition.length * 100}svh` }}
    >
      <div className="sticky top-0 flex min-h-svh flex-col justify-center gap-4 px-6 pt-20 pb-8 lg:px-16">
        <h2
          id={headingId}
          className={hideTitle ? 'sr-only' : 'font-display text-3xl font-semibold sm:text-4xl'}
        >
          {title}
        </h2>
        <LayersBody />
        {children}
      </div>
    </section>
  );
}
