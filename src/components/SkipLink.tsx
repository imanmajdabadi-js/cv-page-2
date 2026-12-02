import { getTranslations } from 'next-intl/server';

export async function SkipLink() {
  const t = await getTranslations('a11y');
  return (
    <a
      href="#main"
      className="bg-surface text-text focus:ring-accent sr-only z-50 rounded px-4 py-2 focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:ring-2"
    >
      {t('skipToContent')}
    </a>
  );
}
