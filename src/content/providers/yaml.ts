import 'server-only';
import { DEFAULT_CONTENT_ROOT, loadLocale, type ContentBundle } from '../loader';
import type { ContentProvider } from '../provider';
import type { Locale } from '../schema/common';

/** Builds a provider reading from `root`. Memoized per locale per process (not in `next dev`, so edits show up). */
export function createYamlProvider(root: string = DEFAULT_CONTENT_ROOT): ContentProvider {
  const cache = new Map<Locale, Promise<ContentBundle>>();
  const bundle = (locale: Locale): Promise<ContentBundle> => {
    if (process.env.NODE_ENV === 'development') return loadLocale(locale, root);
    let hit = cache.get(locale);
    if (!hit) {
      hit = loadLocale(locale, root);
      cache.set(locale, hit);
      // do not memoize failures
      hit.catch(() => cache.delete(locale));
    }
    return hit;
  };
  return {
    getSite: async (l) => (await bundle(l)).site,
    getHero: async (l) => (await bundle(l)).hero,
    getBiography: async (l) => (await bundle(l)).biography,
    getExperience: async (l) => (await bundle(l)).experience,
    getProjects: async (l) => (await bundle(l)).projects,
    getEngineering: async (l) => (await bundle(l)).engineering,
    getHuman: async (l) => (await bundle(l)).human,
    getContact: async (l) => (await bundle(l)).contact,
    getMedia: async (l) => (await bundle(l)).media,
    getUiMessages: async (l) => (await bundle(l)).ui,
  };
}
