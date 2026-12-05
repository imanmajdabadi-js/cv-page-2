import type { Locale } from '@/i18n/config';

/** Map of Western (ASCII) digits to Eastern Arabic (Persian/Arabic-Indic) digits. */
const WESTERN_TO_EASTERN: Record<string, string> = {
  '0': '٠',
  '1': '١',
  '2': '٢',
  '3': '٣',
  '4': '٤',
  '5': '٥',
  '6': '٦',
  '7': '٧',
  '8': '٨',
  '9': '٩',
};

/**
 * Convert Western (ASCII) digits in a string to Eastern Arabic (Persian) digits.
 * Non-digit characters (including +, -, spaces, parentheses) are preserved as-is.
 * The digit ORDER is NOT reversed — Persian numbers are written left-to-right
 * within RTL text, same as English.
 */
export function toEasternArabicNumerals(input: string): string {
  return input.replace(/[0-9]/g, (d) => WESTERN_TO_EASTERN[d] ?? d);
}

/**
 * Format a phone number for display in the given locale.
 * - For Persian (fa): converts digits to Eastern Arabic numerals, preserves formatting
 * - For English (en): returns as-is
 */
export function formatPhoneForLocale(phone: string, locale: Locale): string {
  if (locale === 'fa') {
    return toEasternArabicNumerals(phone);
  }
  return phone;
}

/**
 * Format any numeric string for display in the given locale.
 * Useful for years, counts, etc. that should show Eastern Arabic numerals in Persian.
 */
export function formatNumberForLocale(num: string | number, locale: Locale): string {
  const str = String(num);
  if (locale === 'fa') {
    return toEasternArabicNumerals(str);
  }
  return str;
}