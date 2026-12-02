# 17 — Responsive tiers & reduced-motion audit

## Goal

Verify end to end, and fix where needed, that the full 10-chapter journey works on desktop, tablet and mobile tiers, without WebGL, and under `prefers-reduced-motion`, as RFP §3.3 and foundations §7 require. Each chapter task already had to meet these criteria. This task checks the **whole journey**: transitions between chapters, cumulative performance, and edge cases.

## Depends on

09–15 merged.

## Read first

- Foundations §7, `_chapter-checklist.md` "Modes"
- RFP §3.3, §3.4 (reduced motion)

## Files owned

`docs/reports/adaptive-audit.md` (new), `e2e/adaptive.spec.ts`. Fixes in any chapter or scene file are allowed **only** for issues found here, each kept small and listed in the report.

## Implementation notes

1. **Device matrix** (real devices preferred, emulation acceptable where noted):
   - Desktop: Chrome, Firefox, Safari (macOS) at 1440×900 and 1920×1080, plus a 4K/high-DPR check that DPR caps hold.
   - Tablet: iPad (Safari) portrait + landscape, and an Android tablet (Chrome).
   - Mobile: iPhone 12+ (Safari), mid-range Android (e.g. Pixel 6a / Galaxy A5x, Chrome), and a low-end Android or 4× CPU throttle.
2. For each tier × locale × theme, scroll the whole page down and back up, and record:
   - FPS (`?debug` overlay) per chapter: target a steady 60 on high/medium, ≥ 55 on low,
   - any camera jump at chapter boundaries,
   - horizontal overflow at 320, 360, 390 and 430 px widths,
   - text legibility over the scene (contrast against the brightest motif pixels behind text; add a subtle backdrop where needed),
   - touch: no hover-only affordances; orbit nodes, project panels and mini-map are all tappable with ≥ 44 px targets.
3. **Tier detection sanity**: confirm each test device lands on the expected tier. Tune the `device.ts` thresholds if not, and document the before/after.
4. **Runtime downgrade**: throttle the GPU or CPU mid-scroll and confirm `PerformanceMonitor` steps the tier down once and recovers smoothness.
5. **No WebGL** (`?webgl=0` and a real WebGL-disabled browser): the whole journey is readable and usable, the StaticFallback crossfades per chapter, and the contact form works.
6. **Reduced motion** (OS setting and Playwright `reducedMotion: 'reduce'`): no Lenis, no idle animation anywhere (record 5 s of an idle screen per chapter, with zero pixel changes in the DOM layer and none in the canvas after the crossfade), and the story is still understandable.
7. **Orientation change and resize**: no broken layouts, and ScrollTrigger refreshes correctly (progress is consistent after rotating).
8. **Safari specifics**: `100svh` behavior with a collapsing URL bar, no scroll jitter with Lenis, and WebGL context loss handled (listen for `webglcontextlost` → show StaticFallback, attempt restore).

## Acceptance criteria

- [ ] `docs/reports/adaptive-audit.md` has a filled matrix (device × locale × theme → FPS, issues, status) and a list of fixes with PR links.
- [ ] No horizontal overflow at any tested width in `en` or `fa`.
- [ ] Reduced-motion idle test shows no motion in any chapter.
- [ ] WebGL context loss falls back gracefully.
- [ ] `e2e/adaptive.spec.ts` automates: overflow at 4 widths × 2 locales, reduced-motion Lenis absence, the `?webgl=0` journey, and the orientation-change refresh.

## Out of scope

New features. Large redesigns (raise those as new tasks instead).

## Definition of done

Foundations §9 + the report committed.
