# Accessibility audit (task 18)

Target: WCAG 2.2 AA, `en` and `fa`, dark and light. Date of run: 2026-12-02. Chromium (Playwright), production build.

## What is automated

`e2e/a11y.spec.ts` (69 tests, all passing):

| Check | Matrix |
| --- | --- |
| axe (wcag2a/aa, 21a/aa, 22aa, best-practice), zero serious/critical | locale x theme x (top, each of 10 chapters in view, projects dialog open, mobile menu open, contact error state, contact success state) |
| Landmarks, every chapter `<section>` labelled by a non-empty heading, `lang`/`dir`, canvas not exposed | en, fa |
| Latin prose inside Persian pages carries `lang="en"` (proper nouns in `<bdi>`/`code` tolerated; `TODO:` placeholders ignored) | fa |
| Focus never hidden behind the fixed header (70 Tab stops) | en |
| Every `:focus-visible` control has a >= 2px outline or shadow (60 Tab stops) | en light |
| WebGL/DOM sync: orbit `aria-current` node matches the visible panel after programmatic scroll and after an arrow key; exactly one tab stop in the orbit list | en |
| WebGL/DOM sync: layers list and mini-map agree on `aria-current="step"` at four scroll positions | en |
| Targets >= 24x24 CSS px (inline links exempt) | en |
| 320 CSS px reflow: no horizontal page scroll; WCAG 1.4.12 text-spacing override: no overflow | en, fa |
| `prefers-reduced-motion`: no infinite CSS animation running | en |

Existing specs also cover: skip link, mobile menu dialog, project dialog trap/Esc/focus return, orbit roving tabindex (mirrored arrows in `fa`), contact keyboard flow, no-JS fallbacks.

Run with `pnpm test:e2e e2e/a11y.spec.ts` (CI starts the production server with `CONTACT_E2E_MOCK=1`, which puts `/api/contact` in mock mode, so the contact specs run there too).

## Contrast over the scene (manual, scripted one-off)

axe cannot see WebGL pixels. A one-off script hid all text, screenshotted the live scene (WebGL on), and measured each visible text node's colour against the 10th-percentile worst background pixel in its box, at three scroll positions per chapter, 4 locale/theme combinations. It is not committed (too slow and renderer-dependent for CI).

Found and fixed (see below): header nav over scrolling content, body copy over the bright motif (chapters 02, 04, 08), orbit role text in light theme (3.4:1).

Residual, unverifiable until the real portrait exists: the hero name's last letters ("ADI") cross the portrait placeholder. Dark ink on the dark placeholder in light theme, and white ink over the bright motif in dark theme, score below 3:1 without help. A `text-halo` glow now backs the name, which is visibly legible, but a halo is not measurable with the script. Re-check with the real photograph.

Focus indicator: `--accent` ring, 2px, offset 2px. Dark `#6C8CFF` on `#07080C` is 6.3:1; light `#3A55E0` on `#F4F3EF` is 5.9:1. Form borders use `--line` plus the focus ring; fields are identified by label, so the 3:1 non-text rule is met by the ring on focus and by the visible label and placeholder at rest. (Not independently re-measured for the `--line` border at rest: `#2A3040` on the dark surface is below 3:1. Treated as decorative because the field is also identified by its label and fill contrast; flag for design sign-off.)

## Defects found and fixed

| # | Defect | Fix | File |
| --- | --- | --- | --- |
| 1 | Fixed transparent header: nav text overlapped scrolling headings, images and cards (unreadable in both themes) | Translucent `--bg` backdrop with blur | `src/components/Header.tsx` |
| 2 | Monogram link was 20x28 px (below the 24 px target minimum) | `inline-block min-w-6 px-1` | `src/components/Header.tsx` |
| 3 | Chapter 04 heading, kicker and body over the bright motif (about 1.1-1.8:1 in dark) | `.text-scrim` plate (84% `--bg`, soft edge, no layout change) | `LawToLogicStage.tsx`, `globals.css` |
| 4 | Hero tagline/positioning (muted) over the motif (2.4-3.3:1) | `.text-scrim` | `HeroStage.tsx` |
| 5 | Hero name crossing portrait and motif | `.text-halo` text-shadow | `HeroStage.tsx` |
| 6 | Chapter 08 intro over the scene (1.6-3:1) | `.text-scrim` | `08-layers/Section.tsx` |
| 7 | Orbit role text `--accent-2` on light surface is 3.4:1 | New `--accent-2-ink` token (light `#0B7A64`) | `OrbitStage.tsx`, `globals.css` |
| 8 | 17 px horizontal overflow at 320 px from the layers 3D card stack | Fixed concurrently by the adaptive audit (task 17) with `overflow-x-clip`; covered by my reflow test | `LayersView.tsx` (not mine) |

New utilities live at the end of `src/app/globals.css`: `.text-scrim`, `.text-halo`, `--accent-2-ink`.

## Keyboard-only script (both locales)

1. Tab 1: skip link ("Skip to main content"); Enter moves focus to `#main`.
2. Header: monogram, 10 chapter links, theme toggle, locale link (below `md` the nav collapses to "Open menu": Enter opens a modal dialog, Esc closes and focus returns to the button).
3. Main content in reading order, chapter by chapter; anchor and programmatic scrolls move focus to the chapter heading.
4. Orbit: one tab stop (the current node). Arrow keys move between companies (Left/Right are mirrored in `fa`), Home/End jump; the panel and `aria-current` follow; Tab leaves the list.
5. Projects: five "View project" buttons. Enter opens the native modal dialog (page behind inert, focus trapped by the browser), gallery buttons work, Esc closes and focus returns to the trigger; `?project=` deep link restores it.
6. Layers: the list is read-only text with `aria-current="step"`; the mini-map buttons ("Go to 03 ...") scroll to a step and keep `aria-current` in sync.
7. Contact: name, email, message, then submit (the honeypot is skipped). Invalid submit focuses the first invalid field with `aria-invalid`; success moves focus to the "Message sent" heading; server errors render a `role="alert"` and keep the input.
8. Footer: "Back to top".

## Screen readers

Not run. VoiceOver (Safari macOS/iOS) and NVDA (Firefox/Chrome) need physical or VM access that was not available to this audit. What was verified instead through the accessibility tree and axe:

- Landmarks (`header`, `nav` with a label, `main`, `footer`), one `h1`, ten `h2`, all sections labelled.
- Canvas and decorative SVGs are `aria-hidden`; no focusable element sits inside an `aria-hidden` subtree.
- Orbit: labelled list, `aria-current` on the active company, `aria-live` polite announcement, inactive panels `aria-hidden` and `inert`.
- Layers: labelled ordered list and mini-map, `aria-current="step"`.
- Scrambled/kinetic text exposes the final text via `sr-only` copies.
- Form: visible labels, `aria-invalid`, error association, success focus target.
- `html lang`/`dir` per locale; inline English in `fa` is checked by test.

Manual pass still owed: announcement quality of the orbit live region and the layers step changes, Persian voice selection, and iOS VoiceOver rotor behaviour on the layers mini-map.

## Zoom, reflow, spacing, motion, targets

- 320 CSS px (equivalent to 400% on 1280): no horizontal scroll in both locales (test). 200% zoom was not separately screenshotted; layouts are fluid and the 320 test is the stricter case.
- 1.4.12 text-spacing override: no overflow in both locales.
- Reduced motion: no infinite animations; scene damping, Lenis and idle motion are governed by the store (cross-checked with the adaptive audit's tests). Nothing flashes: no animation exceeds 1 Hz (scroll hint bobs every 2.4 s).
- Targets >= 24 px for all non-inline controls. Primary actions (submit, dialog buttons) use `min-h-12`; the 44 px touch size for every primary control was not exhaustively measured on touch tiers.

## Known limitations

- Screen reader testing outstanding (above).
- Hero name over the portrait: verify with the real image.
- Form border at-rest contrast: design sign-off needed.
- Contrast script ran on Chromium with software GL; colours differ slightly on other GPUs.
- Placeholder (`TODO:`) copy is English in `fa` pages and is not language-tagged; it disappears when real Persian copy lands.
