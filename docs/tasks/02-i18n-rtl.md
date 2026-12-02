# 02 — i18n routing & RTL (en / fa)

## Goal

Full bilingual routing with next-intl: `/en` (LTR) and `/fa` (RTL), statically generated, with correct `lang`/`dir`, a locale-aware font, a locale switcher, and RTL-safe styling conventions that every chapter will follow.

## Depends on

01

## Read first

- Foundations §1 (i18n), §2 rule 5, §5.5, §6.2
- RFP §3.2 "Bilingual / RTL Readiness"

## Files owned

`src/i18n/routing.ts`, `src/i18n/request.ts`, `src/i18n/navigation.ts`, `src/middleware.ts`, `src/app/[locale]/layout.tsx` (initial version; task 05 extends it), `src/app/layout.tsx`, `src/components/LocaleSwitcher.tsx`, `src/lib/fonts.ts`, `src/lib/rtl.ts`, `docs/conventions/rtl.md` (new).

## Implementation notes

1. next-intl with `defineRouting({ locales, defaultLocale: 'en', localePrefix: 'always' })`. The middleware redirects `/` based on `Accept-Language` (`fa*` → `/fa`, else `/en`) and remembers the choice in the `NEXT_LOCALE` cookie.
2. `[locale]/layout.tsx`: `generateStaticParams` returns both locales, and `setRequestLocale(locale)` is called so pages stay static. Render `<html lang={locale} dir={localeDir[locale]}>`. Unknown locale → `notFound()`.
3. Messages: `src/i18n/request.ts` gets messages from `getContentProvider().getUiMessages(locale)` (task 03). Until 03 merges, use a temporary `content/{en,fa}/ui.yaml` read through a tiny local loader. Leave a `// TODO(03)` note, and keep the file shape exactly as task 03 defines it (nested keys, e.g. `nav.about`).
4. Fonts (`src/lib/fonts.ts`): Space Grotesk, Inter and Vazirmatn via `next/font/google`, each exposing a CSS variable. In the layout, set `--font-display`/`--font-body` to the Latin pair for `en` and to Vazirmatn for `fa`. Tailwind `font-display`/`font-body` utilities read those variables.
5. RTL conventions (write them down in `docs/conventions/rtl.md`, which all chapter tasks must follow):
   - Use only **logical** utilities: `ms-/me-/ps-/pe-/start-/end-/text-start/text-end`, never `ml-/mr-/left-/right-/text-left`. Add an ESLint rule (e.g. `no-restricted-syntax` on className literals, or a small custom check in `scripts/`) that flags `\b(ml|mr|pl|pr|left|right)-` and `text-(left|right)` in `src/`.
   - For directional icons and motion, use `rtl:` variants or `useDirection()` from `src/lib/rtl.ts` (returns `'ltr' | 'rtl'` and a `sign` of `1 | -1` to multiply horizontal offsets).
   - No `letter-spacing` on Persian text. Add a `[lang=fa] .tracking-* { letter-spacing: 0 }` guard in CSS.
   - Mixed-direction strings (Latin brand names inside Persian copy) are wrapped in `<bdi>`, or written with `dir="auto"` where content is user-supplied.
   - Numbers and dates always go through `src/content/format.ts` (task 03).
6. `LocaleSwitcher`: a real `<a>`/`Link` to the same path in the other locale (so it works without JS). Label it from messages (`ui.locale.switchTo`), e.g. "فارسی" / "English", with `hrefLang` and `lang` attributes on the link. Keyboard accessible.
7. The page under `[locale]/page.tsx` can stay a placeholder that shows a translated heading. Task 05 replaces it.

## Acceptance criteria

- [ ] `/en` renders `<html lang="en" dir="ltr">` and `/fa` renders `<html lang="fa" dir="rtl">`. Both are statically generated (`○`/`●` in the `next build` output).
- [ ] `/` redirects to `/fa` for an `Accept-Language: fa-IR` request and to `/en` otherwise. The cookie overrides the header.
- [ ] Persian text renders in Vazirmatn with correct joining. English renders in Space Grotesk/Inter.
- [ ] The locale switcher works with JS disabled and keeps the current path/hash.
- [ ] The lint check fails on `ml-4` or `text-left` in `src/`.
- [ ] `docs/conventions/rtl.md` exists and covers every bullet in note 5.

## Tests

- Unit: `useDirection` returns the correct sign for each locale.
- E2E: `e2e/i18n.spec.ts` covers lang/dir attributes, the redirect by header, and the switcher round-trip.

## Out of scope

Real content schemas (03), theme (04), header layout (05).

## Definition of done

Foundations §9.
