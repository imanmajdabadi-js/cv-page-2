# 19 — Performance & 3D asset pipeline

## Goal

Hit the RFP performance targets: **Lighthouse Performance ≥ 85 desktop, ≥ 75 mobile**, immediate FCP, and smooth 60 fps scroll scrubbing. Set up the compressed asset pipeline (Draco/KTX2) so real `.glb` models and textures can be added later without regressions. Enforce budgets in CI.

## Depends on

09–15 merged.

## Read first

- Foundations §2 rule 3, §6 (procedural motif), §7
- RFP §3.4 Performance, §4 deliverable 2

## Files owned

`lighthouserc.json`, `scripts/assets/**`, `public/models/**`, `public/textures/**`, `src/scene/loaders.ts`, `next.config.ts` (bundle analyzer / headers only), `docs/reports/performance-audit.md` (new). Targeted performance fixes anywhere, each listed in the report.

## Implementation notes

1. **Measure first**: run Lighthouse (mobile + desktop, 3 runs each, median) on a production build for `/en` and `/fa`. Record LCP, FCP, TBT, CLS, JS bytes per route, and the canvas mount time. Run Chrome Performance traces while scrolling the full page on desktop and a 4×-throttled mobile profile, and record frame times per chapter.
2. **JS budget**: the initial route JS (before the canvas chunk) should be ≤ 170 KB gzip. three/R3F/drei and the chapter `SceneExtras` must be in lazy chunks. Use `@next/bundle-analyzer` (dev dependency) to confirm. Tree-shake drei imports (named imports only) and avoid importing `three/examples` wholesale. GSAP: register only ScrollTrigger.
3. **Critical path**: fonts subset (`latin` for Space Grotesk/Inter, `arabic` for Vazirmatn) with `display: swap`, preload only the hero display font. Hero portrait `priority` with AVIF. No render-blocking third-party scripts.
4. **Canvas cost**: confirm deferred mount (task 07) doesn't hurt TBT. If the motif buffer generation is heavy, move it to a Worker (task 08 note). Use `frameloop` demand when the tab is hidden or the canvas is fully covered (e.g. the dialog is open and full-screen on mobile).
5. **Asset pipeline** (`scripts/assets/`):
   - `optimize-models.ts`: `@gltf-transform/cli` / `@gltf-transform/functions` pipeline (dedup, prune, weld, quantize, **Draco** compression) from `assets-src/models/*.glb` to `public/models/`.
   - `optimize-textures.ts`: convert screenshots and panel textures to **KTX2** (Basis UASTC for UI screenshots, ETC1S for photos) using `toktx` or `@gltf-transform` + `ktx2` encoder. Document installing the binary in the README. Also output AVIF/WebP fallbacks.
   - `src/scene/loaders.ts`: a singleton `GLTFLoader` with `DRACOLoader` (decoder from `/draco/`, copied into `public/` by a postinstall or build script) and `KTX2Loader` (transcoder in `/basis/`, `detectSupport(gl)`). Exposed as hooks (`useCompressedTexture(url)`), with a fallback to standard textures when KTX2 isn't supported.
   - Switch the chapter 07 panel textures to KTX2 through the hook (keeping the fallback). Chapter 06 logos can stay SVG.
   - Add `pnpm assets:build` and document it.
6. **Progressive streaming**: textures for chapters beyond ±1 of the active chapter are not requested until needed. Prefetch the next chapter's assets on idle.
7. **Caching headers**: immutable long cache for `/_next/static`, `/models`, `/textures`, `/draco`, `/basis` (set in `next.config.ts` headers).
8. **CI budgets**: `lighthouserc.json` with assertions `performance ≥ 0.85` (desktop preset) and `≥ 0.75` (mobile), `largest-contentful-paint ≤ 2500ms` (mobile), `cumulative-layout-shift ≤ 0.05`, `total-blocking-time ≤ 300ms` (mobile). Run it in CI against a `next start` build. Add a bundle size check script that fails if the initial JS exceeds budget.

## Acceptance criteria

- [ ] Lighthouse medians meet the targets on `/en` and `/fa` (numbers recorded in the report, before and after).
- [ ] FCP < 1.0 s desktop and < 1.8 s mobile (Lighthouse simulated). The canvas never delays FCP or LCP.
- [ ] Scroll traces show ≥ 95% of frames under 16.7 ms on the desktop reference machine, and no long tasks over 50 ms while scrolling.
- [ ] `pnpm assets:build` turns a sample `.glb` and screenshot into Draco and KTX2 outputs. `loaders.ts` loads both, with a working fallback.
- [ ] Lighthouse CI and the bundle budget run in CI and fail on regression.

## Out of scope

Authoring new 3D models (the motif stays procedural). Hosting config beyond headers (21).

## Definition of done

Foundations §9 + the report committed.
