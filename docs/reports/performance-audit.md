# Performance audit (task 19)

Measured on a production build (`pnpm build && pnpm start`, Next 16.4.6 / Turbopack) with
Lighthouse 12 via `lhci` (3 runs per URL, median), Chrome on an Apple-silicon Mac, simulated
throttling (mobile preset default, desktop preset for desktop).

## Results

| Metric (median of 3)       | `/en` before | `/fa` before | `/en` after | `/fa` after | Target     |
| -------------------------- | ------------ | ------------ | ----------- | ----------- | ---------- |
| Mobile performance score   | 96 (70-98)   | 89 (85-94)   | 99          | 99          | >= 75      |
| Mobile FCP / LCP (ms)      | 1055 / 1055  | 1057 / 1057  | 1056 / 1056 | 1054 / 1054 | < 1800 / <= 2500 |
| Mobile TBT (ms)            | 223          | 434          | 138         | 113         | <= 300     |
| Mobile CLS                 | 0.049        | 0.060        | 0.000       | 0.000       | <= 0.05    |
| Desktop performance score  | n/m          | n/m          | 100         | 100         | >= 85      |
| Desktop FCP / LCP (ms)     | n/m          | n/m          | 286 / 286   | 286 / 286   | < 1000     |
| Desktop TBT / CLS          | n/m          | n/m          | 0 / 0       | 0 / 0.001   | <= 300 / <= 0.05 |

"Before" is the first Lighthouse run, taken after the gsap/lenis split and the zod fix below but
before the CLS fixes; the true starting point for JS was 311 KB gzip (see next table). Desktop was
not measured before (n/m). The LCP element is the hero text; the canvas never contributes to FCP
or LCP (it mounts after idle and fades in).

### Initial JS (before any lazy chunk), gzip / brotli, per route (`/en` = `/fa`)

| Stage                                                  | gzip     | brotli   |
| ------------------------------------------------------ | -------- | -------- |
| Start (incl. legacy `noModule` polyfills, 39 KB)       | 311.5 KB | n/m      |
| Without `noModule` (browsers skip it) and gsap/lenis lazy | 223 KB | 193 KB   |
| Zod out of client bundles (see defects)                | 192.9 KB | 167.0 KB |

Lazy chunks (never in the initial HTML): three/R3F/drei canvas 233 KB gzip, gsap + ScrollTrigger +
lenis 49 KB, detect-gpu on demand. Next 16 + React 19 alone are about 120 KB gzip, so the 170 KB
gzip target is out of reach without removing hydration of below-the-fold chapters (see Remaining).
`pnpm bundle:check` fails above 200 KB gzip (hard budget) and warns above 170 KB (target); it also
fails if three, R3F or detect-gpu appear in an initial chunk.

## Defects found and fixed

1. **gsap + ScrollTrigger + lenis (49 KB gzip) in the initial bundle.** The scroll engine moved to
   `src/experience/ScrollEngine.ts`, loaded by `ScrollProvider` after hydration. Native scroll works
   meanwhile. TBT dropped (mobile `/fa` 434 -> 113 ms).
2. **zod (about 30 KB gzip) shipped to every visitor.** `src/content/format.ts` (used by client
   chapters) imported `isTodo` from `schema/common.ts`, which imports zod. `isTodo` now lives in the
   zod-free `src/content/todo.ts` (re-exported from `schema/common.ts`). The contact form still used
   zod through `@hookform/resolvers`, so it now validates with `src/features/contact/clientValidation.ts`
   (same rules, zod error codes; the server keeps zod). `clientValidation.test.ts` asserts it agrees
   with `contactSchema` on boundary cases. A `import()`-based lazy zod did not work: Turbopack merged
   the lazy zod chunk into a chunk the page loads eagerly.
3. **CLS 0.049 / 0.060 (projects chapter).** The store's default tier is `high` until detect-gpu
   resolves (about 1 s after hydration), so on phones the projects view went stack (SSR) -> rail ->
   stack, shifting the whole page. `initWebgl()` now also writes a synchronous tier estimate
   (viewport, pointer, cores, memory) right after hydration; `detectTier` still refines it. The
   projects heading also keeps one wrapper element across both variants.
4. **Third-party request on mount.** detect-gpu fetched its benchmark tables from unpkg.com. They are
   now self-hosted at `/detect-gpu` (`getGPUTier({ benchmarksURL })`).
5. **Font preloads.** Four woff2 files (Inter, Vazirmatn arabic + latin, Space Grotesk) were preloaded
   on every page. Now only Space Grotesk is preloaded (Inter and Vazirmatn use `display: swap`).
   Fonts are split per locale (`fonts.en.ts`, `fonts.fa.ts`); the layout still preloads Space
   Grotesk on `/fa` because next/font preloads per layout, not per locale (22 KB).
6. **Lighthouse CI and CI wiring**: new `lighthouserc.json` (mobile), `lighthouserc.desktop.json`,
   `pnpm lhci`, `pnpm lhci:desktop`, `pnpm bundle:check`, all added to `.github/workflows/ci.yml`.

## Asset pipeline

See `scripts/assets/README.md`. `pnpm assets:build` ran on the generated samples
(`pnpm assets:samples`): `sample.glb` 14.9 KB -> 2.8 KB with `KHR_draco_mesh_compression` +
`KHR_mesh_quantization` (decoded back to 625 vertices with gltf-transform to confirm); the sample
screenshot produced AVIF 1.8 KB and WebP 3.4 KB. `src/scene/loaders.ts` has the singleton
GLTF/Draco/KTX2 loaders, `loadCompressedTexture` and `useCompressedTexture` with a plain-image
fallback (unit-tested with mocked loaders). Chapter 07 panels route `.ktx2` sources through it.
Caching headers (`immutable`) are set in `next.config.ts` for `/_next/static`, `/models`,
`/textures`, `/draco`, `/basis`, `/detect-gpu`. Bundle analysis: `pnpm analyze` (Next's built-in
Turbopack analyzer; no `@next/bundle-analyzer` dependency).

## Unverified / remaining

- **Scroll frame times (>= 95% of frames under 16.7 ms, no long tasks > 50 ms while scrolling) are
  not verified.** The only browser available to the audit was an embedded pane that throttles
  `requestAnimationFrame` (about 25-37 fps with WebGL, 1 Hz when hidden), so its numbers say nothing
  about a real GPU. Lighthouse shows desktop TBT 0 ms and mobile TBT 113-138 ms. Run a Chrome
  Performance trace on the reference machine and a 4x CPU throttle for the per-chapter table.
- **KTX2 encoding is unverified**: `toktx` is not installed on the audit machine, so `.ktx2` files were
  not produced and `KTX2Loader` was only unit-tested with mocks, not run in a browser against a real
  `.ktx2`. Draco decode was verified in Node only (not through three's DRACOLoader in a browser).
- **Initial JS is 193 KB gzip (167 KB brotli), above the 170 KB gzip target.** The remaining app code
  is about 70 KB (chapter views 31, header/nav/providers 13, dialog 13, react-hook-form 9). Lazy
  hydration of the below-the-fold chapters would close the gap but is a larger change.
- `frameloop="demand"` while the canvas is fully covered (full-screen dialog on mobile) is not done:
  `ExperienceCanvas.tsx` was being edited by the adaptive audit (17). It already switches to demand
  when the tab is hidden.
- The motif buffer generation was not moved to a Worker: canvas mount adds no measurable TBT in
  Lighthouse.
- Next chapters' textures: chapters within +-1 of the active one are mounted (`ActiveExtras`), so
  their lazy chunk and textures load before the chapter is reached; nothing beyond +-1 is requested.
  No separate idle prefetch was added.
