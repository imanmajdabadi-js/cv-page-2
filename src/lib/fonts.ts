import type { Locale } from '@/i18n/config';

/**
 * Font loading is split per locale (`fonts.en.ts`, `fonts.fa.ts`) so each page preloads only its
 * own hero font; the layout imports the matching module. This file keeps the shared variable map.
 */
export async function loadFontVariableClasses(locale: Locale): Promise<string> {
  const mod = locale === 'fa' ? await import('./fonts.fa') : await import('./fonts.en');
  return mod.fontVariableClasses;
}

/** Maps a locale to the CSS variables behind `--font-display` / `--font-body`. */
export const localeFontVars = {
  en: { '--font-display': 'var(--font-space-grotesk)', '--font-body': 'var(--font-inter)' },
  fa: { '--font-display': 'var(--font-vazirmatn)', '--font-body': 'var(--font-vazirmatn)' },
} as const;
