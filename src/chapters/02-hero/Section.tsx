import { getLocale } from 'next-intl/server';
import { getContentProvider } from '@/content/provider';
import type { Locale } from '@/content/provider';
import type { ChapterSectionProps } from '../types';
import { definition } from './definition';
import { HeroStage } from './HeroStage';

/**
 * Chapter 02: the hero identity. The `<h1>` (the name), roles, positioning and the layered
 * portrait live in a fixed stage (see HeroStage) that stays on screen through chapter 03, so the
 * first scroll deconstructs it in place instead of cutting to a new section.
 */
export async function Section({ title }: ChapterSectionProps) {
  const locale = (await getLocale()) as Locale;
  const cp = getContentProvider();
  const [site, media] = await Promise.all([cp.getSite(locale), cp.getMedia(locale)]);
  const headingId = `${definition.id}-heading`;

  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={headingId}
      style={{ minHeight: `${definition.length * 100}svh` }}
    >
      <h2 id={headingId} className="sr-only">
        {title}
      </h2>
      <HeroStage
        words={site.name.split(/\s+/).filter(Boolean)}
        roles={site.roles.join(' / ')}
        positioning={site.positioning}
        portraitId={site.portraitId}
        media={media}
      />
    </section>
  );
}
