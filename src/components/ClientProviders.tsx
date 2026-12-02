'use client';

import type { ReactNode } from 'react';
import { ScrollProvider } from '@/experience/ScrollProvider';
import { experienceStore } from '@/experience/store';
import { ThemeProvider } from '@/theme/ThemeProvider';

const syncTheme = (theme: 'dark' | 'light') => experienceStore.getState().set({ theme });

/** ThemeProvider (mirrored into the experience store) + ScrollProvider. */
export function ClientProviders({
  locale,
  dir,
  children,
}: {
  locale: 'en' | 'fa';
  dir: 'ltr' | 'rtl';
  children: ReactNode;
}) {
  return (
    <ThemeProvider onChange={syncTheme}>
      <ScrollProvider locale={locale} dir={dir}>
        {children}
      </ScrollProvider>
    </ThemeProvider>
  );
}
