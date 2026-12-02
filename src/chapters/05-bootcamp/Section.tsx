import { getLocale } from 'next-intl/server';
import { SmartImage, toMediaMap } from '@/components/SmartImage';
import { getContentProvider } from '@/content/provider';
import type { ChapterSectionProps } from '../types';
import { BootcampStage } from './BootcampStage';
import { definition } from './definition';

/** Chapter 05. Fetches its own content slice, so the page call site needs no extra props. */
export async function Section({ title, hideTitle = false }: ChapterSectionProps) {
  const locale = (await getLocale()) as 'en' | 'fa';
  const cp = getContentProvider();
  const [{ bootcamp }, media] = await Promise.all([cp.getBiography(locale), cp.getMedia(locale)]);
  const headingId = `${definition.id}-heading`;
  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={headingId}
      style={{ minHeight: `${definition.length * 100}svh` }}
    >
      <BootcampStage
        locale={locale}
        bootcampHeading={bootcamp.heading}
        body={bootcamp.body}
        year={bootcamp.year}
        badgeLabel={bootcamp.badgeLabel}
        institution={bootcamp.institution}
        photo={
          bootcamp.photoId ? (
            <SmartImage
              mediaId={bootcamp.photoId}
              media={toMediaMap(media)}
              sizes="(min-width: 768px) 208px, 176px"
              className="h-auto w-full"
            />
          ) : null
        }
        heading={
          <h2
            id={headingId}
            className={
              hideTitle
                ? 'sr-only'
                : 'font-display text-text text-[clamp(1.5rem,3vw,2.25rem)] font-semibold'
            }
          >
            {title}
          </h2>
        }
      />
    </section>
  );
}
