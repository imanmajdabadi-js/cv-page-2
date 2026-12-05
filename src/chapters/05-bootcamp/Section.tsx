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
  const [{ bootcamps }, media] = await Promise.all([cp.getBiography(locale), cp.getMedia(locale)]);
  const headingId = `${definition.id}-heading`;
  const total = bootcamps.length;
  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={headingId}
      style={{ minHeight: `${definition.length * 100}svh` }}
    >
      {bootcamps.map((bc, index) => (
        <BootcampStage
          key={bc.id}
          index={index}
          total={total}
          locale={locale}
          bootcampHeading={bc.heading}
          body={bc.body}
          year={bc.year}
          badgeLabel={bc.badgeLabel}
          institution={bc.institution}
          photo={
            bc.photoId ? (
              <SmartImage
                mediaId={bc.photoId}
                media={toMediaMap(media)}
                sizes="(min-width: 768px) 208px, 176px"
                className="h-auto w-full"
              />
            ) : null
          }
          heading={
            index === 0 ? (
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
            ) : null
          }
        />
      ))}
    </section>
  );
}
