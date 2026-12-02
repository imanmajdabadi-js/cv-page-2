# Adaptive audit (task 17)

Scope: whole-journey checks of tiers, no-WebGL, reduced motion, orientation and WebGL context loss.
Environment of this run: macOS, Playwright Chromium 1255 (headless, SwiftShader software GL), dev server.
**No real devices, no Firefox/Safari, no GPU, so no real FPS numbers.** Those rows are marked "not run".

## Matrix

Overflow = max `documentElement.scrollWidth` while scrolling the whole page in 0.5 to 0.75 viewport steps.

| Viewport / tier (`?tier=`) | Locale | WebGL | Themes | Horizontal overflow | Console errors | FPS | Status |
| -------------------------- | ------ | ----- | ------ | ------------------- | -------------- | --- | ------ |
| 320 / low                  | en, fa | on, off | dark, light | none (after fix 1) | none | not run | pass |
| 360 / low                  | en, fa | off   | dark, light | none (after fix 1) | none | not run | pass |
| 390 / low                  | en, fa | on, off | dark, light | none (after fix 1) | none | not run | pass |
| 430 / low                  | en, fa | on, off | dark, light | none (after fix 1) | none | not run | pass |
| 768 / medium               | en, fa | on, off | dark, light | none (after fix 1) | none | not run | pass |
| 1024                       | en, fa | off   | dark, light | none (after fix 1) | none | not run | pass |
| 1440 / high                | en, fa | on, off | dark, light | none | none | not run | pass |
| iPad, Android tablet, iPhone, Pixel, low-end Android | - | - | - | - | - | - | not run (no devices) |
| Firefox, Safari (macOS), 1920 and 4K DPR check | - | - | - | - | - | - | not run |

Before fix 1, `en` overflowed by 17 px (320) to 11 px (430) and `fa` by up to 150 px (320) and 144 px (1024).

## Other checks

| Check | Result |
| ----- | ------ |
| Reduced motion (`reducedMotion: 'reduce'`): no `html.lenis`, idle screenshots 2.5 s apart per chapter, 10 chapters x en/fa x WebGL on/off | Identical frames in all chapters (two transient diffs while a crossfade or post-hydration swap was still settling disappeared with a 1.5 s settle; the e2e uses that settle). Canvas included. |
| `?webgl=0` journey | Fallback poster visible, no `<canvas>`, all 10 chapters reachable and active, contact form present. |
| WebGL context loss (`WEBGL_lose_context`) | Was **not handled** (defect 2). Now: poster shown on loss, canvas restored and poster removed on restore. |
| Orientation change 390x844 to 844x390 mid-chapter | Was landing in another chapter (defect 3). Now restored to the same chapter and progress. |
| Touch targets at 390 px | See defect 4 and "Remaining". |
| Tier override (`?tier=low/medium/high`) | Store lands on the requested tier. |

## Defects fixed (each small)

1. **Horizontal overflow from the CSS 3D card stack** (`src/chapters/08-layers/LayersView.tsx`): the rotated stack overflowed the page horizontally on `low` tier / no WebGL in `en` (+11 to 17 px) and much more in RTL (up to 150 px). Fix: `overflow-x-clip` on the `data-layers-cards` wrapper.
2. **No WebGL context-loss handling** (`src/scene/ExperienceCanvas.tsx`, `src/scene/Experience.tsx`): added `webglcontextlost` (with `preventDefault` so the browser can restore) and `webglcontextrestored` listeners. `Experience` shows `StaticFallback` and hides the canvas while lost, and swaps back on restore.
3. **Orientation change or big resize lost the reader's place** (`src/experience/ScrollEngine.ts`): section heights are in svh, so after rotating the clamped scrollY lands in a different chapter. The first resize event now records chapter + progress; after the debounced refresh the engine scrolls back to them (instant, no animation). Only for width change > 100 px or height change > 150 px, so URL-bar collapse is untouched. Also resyncs Lenis (`resize()`), and queues the anchor chapter because the refresh had queued the clamped position's chapter.
4. **Touch targets under 44 px**: project "View project" buttons were 39 px tall (`src/chapters/07-projects/ProjectsView.tsx`, `min-h-11`); layers mini-map ticks were 36x24 (`LayersView.tsx`, hit area extended to 44 px with an `::after`, visual size unchanged).

PR links: none (nothing committed; the working tree is uncommitted by instruction).

## Remaining / not done

- Header controls at 390 px are under 44 px: menu button 103x34, theme toggle 28x28, locale link 36x24, logo 28x28 (shell, owned by task 05; passes WCAG 2.5.8 24 px but not the 44 px goal). Hand to the a11y audit (18) or a follow-up task.
- With `?webgl=0` the tier is never detected (`initTier` runs only when WebGL works), so the store tier stays at its default `high`. Chapters branch on `tier === 'low' || !webgl` so layouts are right, but page height differs from the WebGL case (e.g. 768 px: 16896 vs 18286). Cosmetic; decide whether tier should still be detected without WebGL.
- Real FPS per chapter, `device.ts` threshold tuning on real devices, runtime `PerformanceMonitor` downgrade under CPU/GPU throttle, Safari `100svh` and Lenis jitter, 4K DPR caps, real WebGL-disabled browser, text contrast over the brightest motif pixels: all **not verified** (need real devices and a GPU).
- Dev-server full reloads caused by concurrent edits made a few scripted runs flaky; the e2e spec waits for settling instead of relying on timing.

## Automation

`e2e/adaptive.spec.ts`: overflow at 320/360/390/430 x en/fa (WebGL off), reduced-motion Lenis absence and idle stillness, `?webgl=0` journey, WebGL context loss and restore, orientation-change progress restoration, tier override. Tests that read `window.__experience` use `?debug` so they also work against a production build.
