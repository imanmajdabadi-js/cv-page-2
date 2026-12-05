import { describe, expect, it } from 'vitest';
import type { Biography, ExperienceEntry, Project, Site } from '@/content/types';
import { buildJsonLd, buildMetadata, languageAlternates, real } from '../seo';

const site = {
  name: 'Iman Majdabadi',
  roles: ['Frontend Developer'],
  meta: { title: 'T', description: 'D' },
  social: { linkedin: 'https://linkedin.com/in/x', github: null },
  ogImageId: 'og',
} as unknown as Site;
const bio = {
  bootcamps: [
    { order: 1, institution: 'First Bootcamp' },
    { order: 2, institution: 'Bamdad Bootcamp' },
  ],
} as unknown as Biography;
const exp = [
  { order: 2, company: 'Old', url: null },
  { order: 1, company: 'TODO: company', url: null },
] as unknown as ExperienceEntry[];
const projects = [
  { order: 2, name: 'B', tagline: 'TODO: tag', year: 'TODO: y', demoUrl: null, repoUrl: null },
  { order: 1, name: 'A', tagline: 'Tag', year: '2024', demoUrl: 'https://a.dev', repoUrl: null },
] as unknown as Project[];

describe('seo', () => {
  it('real() drops TODO values', () => {
    expect(real('TODO: x')).toBeUndefined();
    expect(real('ok')).toBe('ok');
  });
  it('language alternates include x-default -> /en', () => {
    expect(languageAlternates()).toEqual({ en: '/en', fa: '/fa', 'x-default': '/en' });
  });
  it('metadata has locale + alternates', () => {
    const m = buildMetadata('fa', site, [
      { id: 'og', src: '/o.svg', width: 1, height: 1, alt: 'a' } as never,
    ]);
    expect(m.openGraph).toMatchObject({ locale: 'fa_IR' });
    expect(m.alternates?.languages).toHaveProperty('x-default', '/en');
  });
  it('JSON-LD omits TODO fields and null links', () => {
    const ld = buildJsonLd({ locale: 'en', site, biography: bio, experience: exp, projects });
    const [person, list] = (ld as { '@graph': Record<string, unknown>[] })['@graph'] as [
      Record<string, unknown>,
      { itemListElement: { item: Record<string, unknown> }[] },
    ];
    expect(person.sameAs).toEqual(['https://linkedin.com/in/x']);
    expect(person.alumniOf).toMatchObject({ name: 'Bamdad Bootcamp' });
    expect(person).not.toHaveProperty('worksFor'); // latest company is a TODO
    expect(list.itemListElement[0]!.item).toMatchObject({ name: 'A', url: 'https://a.dev' });
    expect(list.itemListElement[1]!.item).not.toHaveProperty('description');
    expect(list.itemListElement[1]!.item).not.toHaveProperty('dateCreated');
  });
});
