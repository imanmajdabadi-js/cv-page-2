import { createYamlProvider } from './providers/yaml';
import type { Locale } from './schema/common';
import type {
  Biography,
  ContactContent,
  Engineering,
  ExperienceEntry,
  Hero,
  Human,
  MediaAsset,
  Project,
  Site,
} from './types';

export type { Locale };

export interface ContentProvider {
  getSite(locale: Locale): Promise<Site>;
  getHero(locale: Locale): Promise<Hero>;
  getBiography(locale: Locale): Promise<Biography>; // law-to-logic + bootcamp
  getExperience(locale: Locale): Promise<ExperienceEntry[]>; // sorted by `order`
  getProjects(locale: Locale): Promise<Project[]>; // sorted by `order`
  getEngineering(locale: Locale): Promise<Engineering>;
  getHuman(locale: Locale): Promise<Human>;
  getContact(locale: Locale): Promise<ContactContent>;
  getMedia(locale: Locale): Promise<MediaAsset[]>;
  getUiMessages(locale: Locale): Promise<Record<string, unknown>>; // next-intl messages
}

let instance: ContentProvider | undefined;

/** `CONTENT_SOURCE=yaml` (default) | `wordpress` (task 20). */
export function getContentProvider(): ContentProvider {
  const source = process.env.CONTENT_SOURCE ?? 'yaml';
  if (source === 'yaml') return (instance ??= createYamlProvider());
  if (source === 'wordpress')
    throw new Error('CONTENT_SOURCE=wordpress is not implemented yet (task 20).');
  throw new Error(`Unknown CONTENT_SOURCE "${source}" (expected "yaml" or "wordpress").`);
}
