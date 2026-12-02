'use client';

import { useLocale } from 'next-intl';
import { localeDir, type Locale } from '@/i18n/config';

export type Direction = 'ltr' | 'rtl';

/** Pure helper (usable on the server and in tests). */
export function getDirection(locale: Locale): { dir: Direction; sign: 1 | -1 } {
  const dir = localeDir[locale];
  return { dir, sign: dir === 'rtl' ? -1 : 1 };
}

/** `sign` is 1 for ltr, -1 for rtl: multiply horizontal offsets by it. */
export function useDirection(): { dir: Direction; sign: 1 | -1 } {
  return getDirection(useLocale() as Locale);
}
