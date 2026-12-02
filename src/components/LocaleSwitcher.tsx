'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { routing } from '@/i18n/routing';
import { usePathname } from '@/i18n/navigation';

/**
 * A plain <a> to the same path in the other locale, so it works without JS.
 * The server-rendered href has no hash; after hydration the current hash is added.
 */
export function LocaleSwitcher() {
  const t = useTranslations('locale');
  const locale = useLocale();
  const pathname = usePathname(); // locale-less path
  const [hash, setHash] = useState('');

  useEffect(() => {
    const update = () => setHash(window.location.hash);
    update();
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  const target = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;
  const path = pathname === '/' ? '' : pathname;

  return (
    <a href={`/${target}${path}${hash}`} hrefLang={target} lang={target}>
      {t('switchTo')}
    </a>
  );
}
