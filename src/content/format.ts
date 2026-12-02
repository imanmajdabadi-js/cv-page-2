import { isTodo } from './todo';
import type { Locale } from './schema/common';

const INTL_LOCALE: Record<Locale, string> = { en: 'en-US', fa: 'fa-IR' };
const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** `"2021-03"` → `Mar 2021` (en) / Solar Hijri month + year with Persian digits (fa). `TODO:` values pass through. */
export function formatMonthYear(iso: string, locale: Locale): string {
  if (isTodo(iso)) return iso;
  const match = MONTH_RE.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    year: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(date);
}

/** `start – end`, with `end === null` rendered as `presentLabel`. */
export function formatRange(
  start: string,
  end: string | null,
  locale: Locale,
  presentLabel: string,
): string {
  const to = end === null ? presentLabel : formatMonthYear(end, locale);
  return `${formatMonthYear(start, locale)} – ${to}`;
}

/** Locale-aware number formatting (Persian digits for `fa`). `TODO:` strings pass through. */
export function formatNumber(n: number | string, locale: Locale): string {
  if (typeof n === 'string') return n;
  return new Intl.NumberFormat(INTL_LOCALE[locale]).format(n);
}
