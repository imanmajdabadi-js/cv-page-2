import { Inter, Space_Grotesk } from 'next/font/google';

// Only the hero display font is preloaded; the body font loads on demand (display: swap).
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-space-grotesk',
});
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  preload: false,
});

export const fontVariableClasses = [spaceGrotesk.variable, inter.variable].join(' ');
