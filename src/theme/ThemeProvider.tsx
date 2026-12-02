'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { THEME_STORAGE_KEY, isTheme, resolveTheme, type Theme } from './tokens';

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const LIGHT_QUERY = '(prefers-color-scheme: light)';

function readStored(): unknown {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

function readDom(): Theme {
  const attr = document.documentElement.dataset.theme;
  return isTheme(attr) ? attr : resolveTheme(readStored(), window.matchMedia(LIGHT_QUERY).matches);
}

function subscribeDom(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => obs.disconnect();
}

export function ThemeProvider({
  children,
  onChange,
}: {
  children: ReactNode;
  /** Called whenever the theme changes. TODO(06): replace with experienceStore.getState().set({ theme }). */
  onChange?: (theme: Theme) => void;
}) {
  // The <html data-theme> attribute (set pre-paint by ThemeScript) is the source of truth.
  const theme = useSyncExternalStore(subscribeDom, readDom, () => 'dark' as Theme);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  const apply = useCallback((next: Theme) => {
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    onChangeRef.current?.(next);
  }, []);

  useEffect(() => {
    onChangeRef.current?.(readDom());
    const mq = window.matchMedia(LIGHT_QUERY);
    const onOs = (e: MediaQueryListEvent) => {
      if (!isTheme(readStored())) apply(resolveTheme(null, e.matches));
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) apply(resolveTheme(e.newValue, mq.matches));
    };
    mq.addEventListener('change', onOs);
    window.addEventListener('storage', onStorage);
    return () => {
      mq.removeEventListener('change', onOs);
      window.removeEventListener('storage', onStorage);
    };
  }, [apply]);

  const setTheme = useCallback(
    (next: Theme) => {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        /* storage unavailable: choice lasts for this page view only */
      }
      apply(next);
    },
    [apply],
  );

  const toggle = useCallback(() => setTheme(readDom() === 'dark' ? 'light' : 'dark'), [setTheme]);

  const value = useMemo(() => ({ theme, setTheme, toggle }), [theme, setTheme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within <ThemeProvider>');
  return ctx;
}
