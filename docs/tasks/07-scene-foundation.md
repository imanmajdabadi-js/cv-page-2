# 07 — 3D scene foundation, timeline, device tiers & fallbacks

## Goal

Build the persistent WebGL layer: a single fixed full-viewport R3F canvas behind the DOM, with a camera rig driven by chapter keyframes through the scroll store, theme-aware lighting and fog, device-tier detection, a static fallback when WebGL is missing, and reduced-motion behavior. This task also creates the **chapter registry with stubs for all 10 chapters**, so chapter tasks can work in parallel.

## Depends on

04, 06

## Read first

- Foundations §2 (rules 1–3, 7), **§4.1, §4.2, §4.3**, §6.1, §6.3, **§7**
- RFP §1.2, §3.3, §3.4 (performance)

## Files owned

`src/scene/Experience.tsx`, `src/scene/CameraRig.tsx`, `src/scene/Lighting.tsx`, `src/scene/Atmosphere.tsx`, `src/scene/StaticFallback.tsx`, `src/scene/timeline.ts`, `src/scene/debug/**`, `src/experience/device.ts`, `src/chapters/types.ts`, `src/chapters/registry.ts`, and the **initial stub** of every `src/chapters/NN-*/` folder (`definition.ts`, `Section.tsx`, `index.ts`). Ownership of each chapter folder passes to its chapter task once this task merges.

## Implementation notes

1. **Chapter types and registry**: copy the types from foundations §4.1 into `src/chapters/types.ts`. Create folders `01-entrance`, `02-hero`, `03-transformation`, `04-law-to-logic`, `05-bootcamp`, `06-orbit`, `07-projects`, `08-layers`, `09-human`, `10-connection`. Each gets:
   - a `definition.ts` with `length` 1–2 and two keyframes (`at: 0`, `at: 1`), using the motif `from/to` from foundations §6.3 and a reasonable camera pose (camera roughly on a path from `z = 6` close-up to `z = 14` pulled back, varied per chapter so the stubs already feel like a journey),
   - a `Section.tsx` that renders the semantic `<section>` with the h2 and a "chapter placeholder" body built from the props it receives,
   - an `index.ts` that re-exports both.
     `registry.ts` exports `chapters` (ordered) and `getChapter(id)`. Add a unit test asserting 10 unique ids in `CHAPTER_IDS` order, sorted keyframes, and `at` values within 0..1.
2. **Experience.tsx** (client, lazy via `next/dynamic` with `ssr: false`):
   - `position: fixed; inset: 0; z-index: 0; pointer-events: none` (chapters that need pointer events on 3D objects use `SceneExtras` with drei `<Html>` or raycasting enabled per object; see the rules in 11/12). Set `aria-hidden="true"`.
   - Mount after `requestIdleCallback` or the first scroll/pointer event, whichever comes first, with a max delay of ~1500 ms. Fade the canvas in with a CSS opacity transition. **No preloader, no Suspense fallback that blocks the DOM.**
   - `<Canvas dpr={tier caps} gl={{ antialias: tier==='high', powerPreference: 'high-performance', alpha: false }} frameloop="always">`. Pause the frame loop (`frameloop="demand"` + invalidate) when `document.hidden` is true.
   - Children: `<Atmosphere/>` (clear color + fog from `useSceneTheme`), `<Lighting/>`, `<CameraRig/>`, `<Motif/>` (task 08; render a placeholder icosahedron until it exists), and the active and adjacent chapters' `SceneExtras` (lazy, mounted only while within ±1 chapter of `activeChapter`).
3. **timeline.ts**: implement `sampleScene` exactly as foundations §4.3 describes, as **pure functions** (no three.js imports beyond math types). Easing: `linear`, `inOut` (cubic), `out` (cubic). Lerp vectors and FOV. Motif `{from,to,mix}` comes from the nearest keyframe pair. When the pair has different `from/to`, emit the later keyframe's values and interpolate `mix`; document this rule in a comment. RTL mirror negates `position.x` and `target.x` when `dir==='rtl'` and `mirrorInRtl !== false`. A focus override blends the pose toward `focusPose` (supplied by a registry that chapters write into: `registerFocusPose(chapter, id, pose)`, exported from `timeline.ts`) with weight 1 while `focus` is set. Transitions are handled by rig damping.
4. **CameraRig**: each frame, call `sampleScene(experienceStore.getState())`, then damp the camera position, a look-at target and FOV (`maath/easing`, λ ≈ 4). Pointer tilt only applies on tiers `high`/`medium` with a fine pointer: rotate the look offset by up to ±3° yaw/pitch from `pointer`. Under reduced motion, there is no damping and no tilt.
5. **Lighting**: ambient + key (directional, casting soft shadows only on `high` in light theme) + rim (directional from behind). Intensities = theme base × the keyframe `LightParams`, read from the `useSceneTheme` ref every frame. A slow "ambient lighting shift" (RFP ch01): modulate the key light hue/intensity by ±5% over ~12 s, disabled under reduced motion.
6. **Atmosphere**: theme clear color, fog, and multi-depth background elements, i.e. 2–3 layers of sparse instanced dust points at different Z depths with parallax from the camera. Counts scale with tier.
7. **device.ts**: `detectTier()` combines `detect-gpu` (`getGPUTier`), `matchMedia('(pointer: fine)')`, viewport width, `navigator.hardwareConcurrency` and `deviceMemory`. Rules: phones or GPU tier ≤ 1 → `low`; tablets or GPU tier 2 → `medium`; else `high`. Allow overriding with `?tier=low|medium|high` for testing. Also detect WebGL availability with a try-create-context. Write `tier` and `webgl` into the store. **Runtime downgrade**: if the average FPS stays under 45 for 3 s (drei `PerformanceMonitor`), step the tier down once and lower the DPR.
8. **StaticFallback**: rendered (instead of the canvas) when `webgl === false`. It's a fixed full-viewport layer with a theme gradient plus a simple SVG rendition of the current motif state that crossfades by `activeChapter`. It's also the visual for the static "poster" mode under reduced motion **only if** WebGL is unavailable. With WebGL available, reduced motion keeps the canvas but static (see §7).
9. **Reduced motion inside the scene**: no idle rotation, no ambient shift, no pointer tilt. Camera keyframes still follow scroll but jump without damping, and motif morphs crossfade over at most 200 ms (task 08 implements the motif part).
10. **Debug overlay** (`src/scene/debug`, only with `?debug`): FPS, tier, active chapter, chapter progress, and a camera pose readout, with a button to copy the current pose as a JSON keyframe. Chapter agents will use this to author keyframes.

## Acceptance criteria

- [ ] First paint shows the SSG DOM immediately. The canvas appears later with a fade, and Lighthouse shows no render-blocking caused by three.js. Check that three.js sits in a separate chunk.
- [ ] Scrolling moves the camera smoothly through the 10 stub keyframes, and scrolling back reverses exactly.
- [ ] `/fa` mirrors horizontal camera motion.
- [ ] Switching theme lerps the background, fog and lights over ~600 ms without re-creating materials.
- [ ] `?tier=low|medium|high` changes DPR, dust counts and keyframe set. Forcing WebGL off (`?webgl=0`) shows `StaticFallback`, and content stays readable.
- [ ] Reduced motion: no idle motion at all once scrolling stops.
- [ ] Desktop pointer tilt ≤ 3°, and none on touch devices.
- [ ] Registry test passes, and every chapter folder has a stub.
- [ ] `?debug` overlay works and copies a valid keyframe JSON.

## Tests

- Unit (`timeline.test.ts`): easing endpoints, keyframe interpolation at boundaries and midpoints, RTL mirroring, focus override blending, tier keyframe selection with fallback to the desktop set, and the reduced-motion path.
- Unit: `detectTier` rule table with mocked inputs.
- E2E: canvas exists after idle, has `aria-hidden`, and `?webgl=0` renders the fallback.

## Out of scope

The motif geometry and shaders (08). Chapter-specific visuals (09–15).

## Definition of done

Foundations §9.
