# 18 — Accessibility audit

## Goal

Bring the whole site to WCAG 2.2 AA in both locales and themes, with special attention to the areas RFP §3.4 calls out: keyboard navigation across the Chapter 06 orbit nodes, the Chapter 07 inspection views, the theme switcher and the contact form. Also verify that the semantic HTML layer stays in sync with the WebGL canvas.

## Depends on

09–15 merged.

## Read first

- Foundations §2 rule 1, §8, `_chapter-checklist.md`
- RFP §3.4 Accessibility

## Files owned

`docs/reports/a11y-audit.md` (new), `e2e/a11y.spec.ts`. Small fixes anywhere, each listed in the report.

## Implementation notes

1. **Automated**: `@axe-core/playwright` on `/en` and `/fa` × dark/light × (top, each chapter scrolled into view, the projects dialog open, the mobile menu open, contact success and error states). Zero serious or critical violations.
2. **Keyboard-only journey** (record it as a short written script in the report):
   - Tab order: skip link → header (wordmark, nav, theme, locale) → main content in reading order → orbit (single tab stop, arrows) → project buttons → dialog (trap, Esc, focus return) → layers mini-map → contact links → form → footer.
   - Focus is always visible and never hidden behind the fixed header (use `scroll-margin-top` on focus targets).
   - Programmatic scrolls (nav, orbit, mini-map) move focus to a sensible target.
3. **Screen readers**: test VoiceOver (macOS Safari, iOS) and NVDA (Windows Firefox/Chrome) in both languages. Check:
   - the landmarks (`header`, `nav`, `main`, `footer`), the h1/h2 outline, and that each chapter's `<section>` is labelled,
   - the canvas is hidden (`aria-hidden`) and decorative SVGs are hidden,
   - the orbit announces companies and the current one, the layers list announces the current step, and the badge has meaningful text,
   - kinetic or scrambled text exposes the final text only,
   - the form exposes labels, required state, errors and the success announcement,
   - Persian is announced with the Persian voice (`lang` is correct on the page and on inline `en` snippets via `lang` attributes).
4. **Sync between WebGL and DOM**: whatever is visually active in 3D (orbit node, project panel, layer) matches the DOM's `aria-current` and the visible text panel at all times, including after a programmatic scroll and after closing a dialog.
5. **Contrast**: text over the scene. Sample the worst case per chapter (text over the brightest motif region) in both themes, and fix it with a backdrop gradient or a text-shadow token. Also check focus indicator contrast (≥ 3:1) and non-text contrast for form borders.
6. **Zoom & reflow**: 200% zoom and 400% (reflow at 320 CSS px) have no loss of content or function. Text spacing override (WCAG 1.4.12) doesn't break layouts.
7. **Motion**: `prefers-reduced-motion` is fully respected (cross-check with 17). Nothing flashes more than 3 times per second.
8. **Target size**: interactive targets are ≥ 24×24 CSS px (WCAG 2.2 AA), and ≥ 44 on touch for primary actions.

## Acceptance criteria

- [ ] Axe reports zero serious or critical issues across the matrix in note 1 (automated in `e2e/a11y.spec.ts`, running in CI).
- [ ] The keyboard-only script completes every interaction listed in RFP §3.4 in both locales.
- [ ] VoiceOver and NVDA findings are documented, and every blocker is fixed.
- [ ] `docs/reports/a11y-audit.md` lists the checks, results, fixes and any known limitations.

## Out of scope

New features.

## Definition of done

Foundations §9 + the report committed.
