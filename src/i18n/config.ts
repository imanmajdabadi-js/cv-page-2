export const locales = ['en', 'fa'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';
export const localeDir: Record<Locale, 'ltr' | 'rtl'> = { en: 'ltr', fa: 'rtl' };
