# 05 — App shell, semantic DOM layer & SEO

## Goal

Build the page skeleton that every chapter plugs into. This covers the locale layout with all providers, a header woven into the scene, the skip link, chapter navigation, and a fully indexable, statically generated semantic page with every chapter section in order. SEO metadata for both locales is part of it. With JavaScript disabled, the page should read as a complete, well-structured resume.

## Depends on

02, 03, 04

## Read first

- Foundations §2 (rules 1, 3, 5), §3, §4.1 (section contract), §8
- RFP §2 chapter 01 ("Header integrated natively"), §3.4 (SEO, semantic overlay)

## Files owned

`src/app/[locale]/layout.tsx` (extend), `src/app/[locale]/page.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/[locale]/opengraph-image.tsx` (optional), `src/app/icon.svg`, `src/components/Header.tsx`, `src/components/SkipLink.tsx`, `src/components/ChapterNav.tsx`, `src/components/Dialog.tsx`, `src/components/VisuallyHidden.tsx`, `src/components/SmartImage.tsx`, `src/lib/seo.ts`.

**Not owned:** `src/chapters/**` belongs to task 07 (stubs) and the chapter tasks. This task only _imports_ `chapters` from the registry and each chapter's `Section`.

## Implementation notes

1. **Layout stack** (`[locale]/layout.tsx`): `<html lang dir data-theme suppressHydrationWarning>` → `<head>` with `<ThemeScript/>` → `<body class="bg-bg text-text font-body">` → `NextIntlClientProvider` → `ThemeProvider` → `ScrollProvider` (task 06; render children directly until it exists) → `<SkipLink/>`, `<Header/>`, `<Experience/>` (task 07; mount a no-op placeholder until then), `<main id="main">{children}</main>`.
2. **Page** (`[locale]/page.tsx`, server component): load all content for the locale via `getContentProvider()`. Iterate `chapters` from `src/chapters/registry.ts` and render each chapter's `Section`, passing the content slice it needs as typed props. If task 07 hasn't merged yet, create a temporary local list. Keep the import surface identical to foundations §4.1 so the switch is a one-line change.
3. **Semantic structure**: one `<h1>` (name, rendered by chapter 02's Section), and an `<h2>` per chapter taken from `site.chapterTitles`. Work history is an ordered list of `<article>`s with `<time dateTime>`. Projects are `<article>`s with headings and links. Contact is a `<form>` (built by 15). Chapters 01 and 03 are mostly visual, but they still need an accessible label (`aria-label` from `chapterTitles`), and their h2 can be visually hidden.
4. **Header**: transparent and overlaid on the scene (`fixed`, `z-20`, no solid bar). It shows a small wordmark/monogram linking to `#entrance`, then `ChapterNav`, `ThemeToggle` and `LocaleSwitcher`. On desktop, ChapterNav is a compact list of the 10 chapter titles with the active one highlighted via `useIsActive` (task 06; until then, use an IntersectionObserver fallback in a client island). On mobile, it collapses into a menu button that opens `Dialog` with the list. Anchor links use native hash navigation. When Lenis exists, intercept the click and call `lenis.scrollTo(target)` (task 06 exposes `scrollToChapter(id)`).
5. **Dialog**: an accessible primitive used by the mobile menu and by chapter 07. Use the native `<dialog>` with `showModal()`, or a hand-rolled focus trap. It needs `Esc` to close, return-focus, `aria-labelledby`, and to set `experienceStore.inspecting` while open. No UI kit.
6. **SmartImage**: wraps `next/image` with `src`, `width`, `height` and `alt` from the media entry, and accepts a `mediaId` plus the media map. Default to lazy loading, with `priority` only for the hero portrait.
7. **SEO** (`src/lib/seo.ts` + `generateMetadata`):
   - `title`/`description` from `site.meta` per locale, a `metadataBase` from `NEXT_PUBLIC_SITE_URL`, and `alternates.languages` with `en`, `fa` and `x-default` → `/en`.
   - Open Graph and Twitter cards with the og image (placeholder for now) and `locale: en_US` / `fa_IR`.
   - JSON-LD `Person` (name, jobTitle, sameAs from social links that aren't null, alumniOf "Bamdad Bootcamp", worksFor = the most recent company) plus `ItemList` of `CreativeWork` for the projects. Render it with `<script type="application/ld+json">`. Skip any field whose value is a TODO.
   - `sitemap.ts` lists both locale URLs with alternates. `robots.ts` allows everything and points to the sitemap.
8. **No-JS / no-WebGL baseline**: with JS disabled, all chapters must be readable in order and look intentional, using simple stacked sections with the theme background. Sticky wrappers fall back to normal flow.

## Acceptance criteria

- [ ] `next build` shows `/en` and `/fa` as static.
- [ ] With JS disabled, the page shows every chapter's text, the experience entries, projects and contact links, in order and in the right language and direction.
- [ ] Exactly one `<h1>` and ten `<h2>`s (some visually hidden). Heading order passes axe.
- [ ] Skip link is the first tab stop and moves focus to `#main`.
- [ ] The header doesn't cover content in a way that hides focus. Chapter nav highlights the active chapter, and the mobile menu dialog traps focus and closes on `Esc`.
- [ ] `view-source` contains JSON-LD `Person`, hreflang alternates for en/fa/x-default, and OG tags. The Google Rich Results test (or `schema-dts` typing) shows no errors.
- [ ] `/sitemap.xml` and `/robots.txt` resolve.

## Tests

- Unit: `seo.ts` builders, including that TODO fields are omitted.
- E2E: `e2e/semantic.spec.ts` covers heading counts, skip link, the JS-disabled context (Playwright `javaScriptEnabled: false`) containing project names, and the mobile menu dialog keyboard flow. Run an axe scan on `/en` and `/fa`.

## Out of scope

The visual content of each chapter (09–15), the canvas (07), smooth scroll (06).

## Definition of done

Foundations §9.
