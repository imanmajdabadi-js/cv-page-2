import type { Metadata } from 'next';
import { isTodo } from '@/content/schema/common';
import type {
  Biography,
  ExperienceEntry,
  Locale,
  MediaAsset,
  Project,
  Site,
} from '@/content/types';
import { locales } from '@/i18n/config';

const OG_LOCALE: Record<Locale, string> = { en: 'en_US', fa: 'fa_IR' };

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
}

/** Returns the value unless it is a `TODO:` placeholder / empty. */
export function real(v: string | null | undefined): string | undefined {
  return v && !isTodo(v) ? v : undefined;
}

export function languageAlternates(): Record<string, string> {
  return { ...Object.fromEntries(locales.map((l) => [l, `/${l}`])), 'x-default': '/en' };
}

export function buildMetadata(locale: Locale, site: Site, media: MediaAsset[]): Metadata {
  const og = media.find((m) => m.id === site.ogImageId);
  const images = og ? [{ url: og.src, width: og.width, height: og.height, alt: og.alt }] : [];
  return {
    metadataBase: new URL(getSiteUrl()),
    title: site.meta.title,
    description: site.meta.description,
    alternates: { canonical: `/${locale}`, languages: languageAlternates() },
    openGraph: {
      type: 'website',
      title: site.meta.title,
      description: site.meta.description,
      url: `/${locale}`,
      siteName: site.name,
      locale: OG_LOCALE[locale],
      alternateLocale: locales.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: site.meta.title,
      description: site.meta.description,
      images: images.map((i) => i.url),
    },
  };
}

type Json = Record<string, unknown>;

/** Drops keys whose value is undefined (used for TODO / null fields). */
function clean<T extends Json>(o: T): Json {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
}

export interface JsonLdInput {
  locale: Locale;
  site: Site;
  biography: Biography;
  experience: ExperienceEntry[];
  projects: Project[];
}

/** schema.org Person + ItemList of CreativeWork. Any TODO field is omitted. */
export function buildJsonLd({ locale, site, biography, experience, projects }: JsonLdInput): Json {
  const base = getSiteUrl();
  const latest = [...experience].sort((a, b) => a.order - b.order)[0];
  const sameAs = [site.social.linkedin, site.social.github].filter((u): u is string => !!u);
  const latestBootcamp = [...biography.bootcamps].sort((a, b) => a.order - b.order).pop();
  const institution = real(latestBootcamp?.institution);

  const person = clean({
    '@type': 'Person',
    name: real(site.name),
    jobTitle: real(site.roles[0]),
    url: `${base}/${locale}`,
    sameAs: sameAs.length ? sameAs : undefined,
    alumniOf: institution ? { '@type': 'EducationalOrganization', name: institution } : undefined,
    worksFor:
      latest && real(latest.company)
        ? clean({ '@type': 'Organization', name: latest.company, url: latest.url ?? undefined })
        : undefined,
  });

  const items = [...projects]
    .sort((a, b) => a.order - b.order)
    .filter((p) => real(p.name))
    .map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: clean({
        '@type': 'CreativeWork',
        name: p.name,
        description: real(p.tagline),
        url: p.demoUrl ?? p.repoUrl ?? undefined,
        dateCreated: real(p.year),
        inLanguage: locale,
      }),
    }));

  return {
    '@context': 'https://schema.org',
    '@graph': [
      person,
      { '@type': 'ItemList', itemListElement: items, numberOfItems: items.length },
    ],
  };
}

/** Safe to embed in <script type="application/ld+json">. */
export function serializeJsonLd(data: Json): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
