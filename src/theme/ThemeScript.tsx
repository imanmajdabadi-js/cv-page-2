import { DEFAULT_THEME, THEME_STORAGE_KEY } from './tokens';

// Keep in sync with resolveTheme() in tokens.ts.
const script = `(function(){var t="${DEFAULT_THEME}";try{var s=localStorage.getItem("${THEME_STORAGE_KEY}");if(s==="dark"||s==="light"){t=s}else if(window.matchMedia("(prefers-color-scheme: light)").matches){t="light"}}catch(e){try{if(window.matchMedia("(prefers-color-scheme: light)").matches){t="light"}}catch(e2){}}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t})();`;

/** Render inside <head> of [locale]/layout.tsx; set suppressHydrationWarning on <html>. */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
