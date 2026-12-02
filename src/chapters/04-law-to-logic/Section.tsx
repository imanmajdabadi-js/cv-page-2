import { getLocale } from 'next-intl/server';
import { getContentProvider } from '@/content/provider';
import type { ChapterSectionProps } from '../types';
import { definition } from './definition';
import { LawToLogicStage } from './LawToLogicStage';

/** Chapter 04. Fetches its own content slice, so the page call site needs no extra props. */
export async function Section({ title, hideTitle = false }: ChapterSectionProps) {
  const locale = (await getLocale()) as 'en' | 'fa';
  const { law } = await getContentProvider().getBiography(locale);
  const headingId = `${definition.id}-heading`;
  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={headingId}
      style={{ minHeight: `${definition.length * 100}svh` }}
    >
      <LawToLogicStage
        locale={locale}
        fromLabel={law.fromLabel}
        toLabel={law.toLabel}
        body={law.body}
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
