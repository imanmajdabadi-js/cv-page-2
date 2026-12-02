import { getLocale, getTranslations } from 'next-intl/server';
import { SmartImage, toMediaMap } from '@/components/SmartImage';
import { getContentProvider } from '@/content/provider';
import { formatRange } from '@/content/format';
import type { Locale } from '@/i18n/config';
import type { ChapterSectionProps } from '../types';
import { definition } from './definition';
import { timeDateTime } from './dates';
import { OrbitStage, type StageEntry } from './OrbitStage';

// With JS disabled: no sticky stage, no node buttons; the full article list is readable.
const NO_JS_CSS = `
#orbit [data-orbit-sticky]{position:static!important;height:auto!important;min-height:0!important;padding:6rem 1.5rem 3rem}
#orbit [data-orbit-stage]{display:none!important}
#orbit [data-orbit-articles]{position:static!important;width:auto!important;height:auto!important;margin:0!important;overflow:visible!important;clip:auto!important;white-space:normal!important}
#orbit [data-orbit-articles] article{margin-block:1.5rem}
`;

/** Server data layer; separate so `Section` itself stays a synchronous component. */
async function OrbitContent() {
  const locale = (await getLocale()) as Locale;
  const cp = getContentProvider();
  const [experience, media, site] = await Promise.all([
    cp.getExperience(locale),
    cp.getMedia(locale),
    cp.getSite(locale),
  ]);
  const common = await getTranslations({ locale, namespace: 'common' });
  const t = await getTranslations({ locale, namespace: 'orbit' });
  const mediaMap = toMediaMap(media);
  const present = common('present');

  const entries: StageEntry[] = experience.map((e) => {
    const logo = mediaMap[e.logoId];
    return {
      id: e.id,
      company: e.company,
      role: e.role,
      range: formatRange(e.start, e.end, locale, present),
      dateTime: timeDateTime(e.start, e.end),
      summary: e.summary,
      achievements: e.achievements,
      logoSrc: logo?.src ?? '',
      logo: <SmartImage mediaId={e.logoId} media={mediaMap} sizes="64px" />,
    };
  });

  const articles = (
    <>
      {entries.map((e) => (
        <article key={e.id} id={`orbit-entry-${e.id}`} aria-labelledby={`orbit-entry-${e.id}-h`}>
          <h3 id={`orbit-entry-${e.id}-h`}>
            <bdi>{e.company}</bdi>
          </h3>
          <p>{e.role}</p>
          <p>
            <time dateTime={e.dateTime ?? undefined}>{e.range}</time>
          </p>
          <p>{e.summary}</p>
          {e.achievements.length > 0 && (
            <>
              <p>{t('achievements')}</p>
              <ul>
                {e.achievements.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </>
          )}
        </article>
      ))}
    </>
  );

  const core = (
    <>
      <span className="block size-16 overflow-hidden rounded-full border border-[var(--line)] bg-[var(--surface)] [&_img]:size-full [&_img]:object-cover">
        <SmartImage mediaId={site.portraitId} media={mediaMap} sizes="64px" />
      </span>
      <span className="font-display max-w-40 text-sm break-words text-[var(--text)]">
        <bdi>{site.name}</bdi>
      </span>
    </>
  );

  return (
    <>
      <noscript>
        <style>{NO_JS_CSS}</style>
      </noscript>
      <OrbitStage entries={entries} core={core} articles={articles} />
    </>
  );
}

export function Section({ title, hideTitle = false, children }: ChapterSectionProps) {
  const headingId = `${definition.id}-heading`;
  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={headingId}
      style={{ minHeight: `${definition.length * 100}svh` }}
    >
      <div data-orbit-sticky className="pointer-events-none sticky top-0 h-svh overflow-hidden">
        <h2
          id={headingId}
          className={
            hideTitle
              ? 'sr-only'
              : 'font-display pointer-events-auto absolute start-6 top-24 z-10 max-w-[60vw] text-2xl break-words text-[var(--text)] md:text-4xl'
          }
        >
          {title}
        </h2>
        <OrbitContent />
        {children}
      </div>
    </section>
  );
}
