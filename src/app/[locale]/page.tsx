import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { getContentProvider } from '@/content/provider';
import { routing } from '@/i18n/routing';
import { buildJsonLd, buildMetadata, serializeJsonLd } from '@/lib/seo';
import { chapters } from '@/chapters/registry';
import { chapterSections } from '@/chapters/sections';

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const cp = getContentProvider();
  const [site, media] = await Promise.all([cp.getSite(locale), cp.getMedia(locale)]);
  return buildMetadata(locale, site, media);
}

export default async function HomePage({ params }: Params) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const cp = getContentProvider();
  const [site, biography, experience, projects] = await Promise.all([
    cp.getSite(locale),
    cp.getBiography(locale),
    cp.getExperience(locale),
    cp.getProjects(locale),
  ]);
  const jsonLd = buildJsonLd({ locale, site, biography, experience, projects });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      {chapters.map(({ id }) => {
        const Section = chapterSections[id];
        return (
          <Section
            key={id}
            title={site.chapterTitles[id]}
            hideTitle={id === 'entrance' || id === 'transformation'}
          />
        );
      })}
    </>
  );
}
