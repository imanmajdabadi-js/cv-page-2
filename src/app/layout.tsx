import type { ReactNode } from 'react';
import './globals.css';
import './rtl.css';

// Minimal root: <html> is rendered by src/app/[locale]/layout.tsx (next-intl pattern).
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
