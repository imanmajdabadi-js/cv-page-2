import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { CSSProperties, ReactNode } from 'react';
import { ClientProviders } from '@/components/ClientProviders';
import { Experience } from '@/scene/Experience';
import { Header } from '@/components/Header';
import { SkipLink } from '@/components/SkipLink';
import { getContentProvider } from '@/content/provider';
import { localeDir } from '@/i18n/config';
import { routing } from '@/i18n/routing';
import { loadFontVariableClasses, localeFontVars } from '@/lib/fonts';
import { ThemeScript } from '@/theme/ThemeScript';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** "Iman Majdabadi" → "IM". */
function monogramOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => Array.from(w)[0])
    .join('');
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const dir = localeDir[locale];
  const fontVariableClasses = await loadFontVariableClasses(locale);
  const site = await getContentProvider().getSite(locale);

  return (
    <html
      lang={locale}
      dir={dir}
      className={fontVariableClasses}
      style={localeFontVars[locale] as CSSProperties}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="bg-bg text-text font-body">
        <NextIntlClientProvider>
          <ClientProviders locale={locale} dir={dir}>
            <SkipLink />
            <Header name={site.name} monogram={monogramOf(site.name)} titles={site.chapterTitles} />
            <Experience />
            <main id="main" tabIndex={-1} className="relative z-10 outline-none">
              {children}
            </main>
          </ClientProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
