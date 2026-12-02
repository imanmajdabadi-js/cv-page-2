import { Vazirmatn } from 'next/font/google';

// Vazirmatn is both the display and body face in Persian. It is not preloaded: next/font would
// then preload its two subsets (~80 KB) on the English page too, because both locales share one
// layout. `display: swap` plus next/font's metric-matched fallback keeps the swap shift-free.
const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  display: 'swap',
  variable: '--font-vazirmatn',
  preload: false,
});

export const fontVariableClasses = vazirmatn.variable;
