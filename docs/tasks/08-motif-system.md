# 08 — Central motif "Lattice" & morph system

## Goal

Build the single bespoke 3D motif that anchors the whole journey. It is a procedural point-and-line lattice with a translucent shell that morphs continuously between the 11 named states (foundations §6.3), driven by the scene timeline, theme-aware and tier-scaled. This task ships a **baseline generator for every state**. Chapter tasks later refine their own state files.

## Depends on

07

## Read first

- Foundations §4.1 (`MotifStateId`), §4.3, **§6.3**, §7
- RFP §1.2 "Unified Visual Motif", chapter rows in §2

## Files owned

`src/scene/motif/Motif.tsx`, `src/scene/motif/motif.vert.glsl`, `src/scene/motif/motif.frag.glsl`, `src/scene/motif/lines.vert.glsl`, `src/scene/motif/lines.frag.glsl`, `src/scene/motif/shell.tsx`, `src/scene/motif/buffers.ts`, `src/scene/motif/random.ts`, `src/scene/motif/states/index.ts`, and the **initial version** of each `src/scene/motif/states/<id>.ts`. Each state file's ownership passes to its chapter task per the map in `docs/README.md`.

## Implementation notes

1. **State generator contract** (`states/index.ts`):
   ```ts
   export interface MotifStateGenerator {
     id: MotifStateId;
     /** Fill `out` (length = count*3) with positions. Must be deterministic for (count, seed). */
     positions(count: number, seed: number, out: Float32Array): void;
     /** Optional per-point attribute 0..1 (e.g. brightness, layer index / 7), same length = count. */
     aux?(count: number, seed: number, out: Float32Array): void;
     /** Pairs of point indices to connect with lines (≤ count*2 pairs). Deterministic. */
     edges?(count: number, seed: number): Uint32Array;
   }
   export const motifStates: Record<MotifStateId, MotifStateGenerator>;
   ```
   Use a seeded PRNG (`random.ts`, e.g. mulberry32), never `Math.random`. Keep generators pure and unit-testable without WebGL.
2. **Baseline shapes** (keep them simple but clearly distinct, inside a radius of about 3 units):
   - `seed`: points on nested icosahedron shells (subdivided), 3 layers.
   - `structure`: the same shells, 1.3× scale with slight radial jitter.
   - `unfold`: shell points pushed outward along their normals with distance proportional to noise (a fracture feel).
   - `grid`: a regular 3D lattice (cube grid) filling the volume.
   - `network`: a Poisson-ish sampled organic blob (points on a noise-displaced sphere and interior), with edges to the k-nearest neighbors (k=3, computed once at build time).
   - `converge`: points on curved spirals collapsing into a dense central disc (emblem), brighter `aux` at the center.
   - `ring`: a tilted torus band (major R 3.2, minor 0.25) with slight thickness noise.
   - `constellation`: a wide, deep field (x ±7, y ±4, z −10..2) with clustered density.
   - `stack`: 7 parallel planes (y-spaced 0.9) of points, with `aux` = layer index / 6.
   - `calm`: a sparse wide sphere, with `aux` low (dim).
   - `resolved`: a refined symmetric form, e.g. points on a (2,3) torus knot tube plus a fine outer shell. It must read as the "final" version of `seed`.
3. **Buffers** (`buffers.ts`): lazily generate and cache `Float32Array`s per `(stateId, count)`. Generate in a Web Worker if generation takes over 8 ms on the `high` count (measure it). Only the states near the current chapter (±1) need to exist on the GPU. Upload `from`/`to` positions as two `InstancedBufferAttribute`s (`aFrom`, `aTo`) plus `aAuxFrom`/`aAuxTo`. When the timeline's `from/to` pair changes, swap the attribute data (`needsUpdate`) without rebuilding the geometry.
4. **Points shader**: `mix(aFrom, aTo, smoothstep(0,1,uMix + per-point offset))`. The per-point offset (from a hashed index, ±0.15) staggers the morph so it flows instead of popping. Add curl-noise drift with amplitude `uDrift` (0 under reduced motion). Point size is attenuated by depth, with a soft round sprite in the fragment shader. Color comes from the scene theme (`uColor`, `uRim`), modulated by `aux`. Use additive blending in dark and normal blending in light (switch via a uniform-driven alpha strategy, without recreating the material).
5. **Lines**: `LineSegments` using the `edges` of the current `to` state (fade the old edges out and the new ones in using `uMix`). Lines read point positions from the same interpolated attribute logic (duplicate the attribute pairs per segment endpoint, or use a data texture; pick one and document it). Alpha comes from the theme. Disable lines on tier `low` if they cost over 2 ms/frame.
6. **Shell**: a translucent icosahedron/fresnel mesh, visible in `seed`/`structure`/`resolved` (fade by state), on tier `high`/`medium` only.
7. **Motif.tsx**: each frame, read `sampleScene(...)` motif params, plus the theme ref (07/04) and pointer (`structure` reacts: the whole motif rotates ≤ 6° toward the pointer and the key light follows). Apply idle rotation (0.02 rad/s, off under reduced motion). Point count comes from tier (9000 / 4000 / 1500). Under reduced motion, `uMix` snaps or crossfades within 200 ms, and drift is 0.
8. **Performance budget**: the motif must cost ≤ 4 ms/frame GPU on a mid laptop (Intel Iris / M1 base) at `high`, and stay at 60 fps on a mid Android at `low`. Avoid per-frame allocations (reuse vectors, no `new` inside `useFrame`).

## Acceptance criteria

- [ ] All 11 states render and are visually distinct. The `?debug` overlay gets a state picker (from/to/mix sliders) for inspection.
- [ ] Scrolling the full page morphs continuously through the foundations §6.3 sequence with staggered, flowing transitions and no popping.
- [ ] Theme switch recolors points, lines and shell smoothly. Light theme stays legible: points are darker on the light background.
- [ ] Tier `low` uses 1500 points and no shell. Frame time is within budget (record numbers in the PR).
- [ ] Reduced motion: no drift, no idle rotation, and the morph completes within 200 ms of the scroll reaching a new state.
- [ ] Zero allocations per frame (Chrome perf "JS heap" stays flat while scrolling for 10 s).

## Tests

- Unit: every generator is deterministic for the same seed, fills exactly `count*3` finite values, stays inside its bounding box, and keeps edges in range. `stack` has 7 distinct y levels.
- Visual smoke (Playwright): a screenshot at `?debug&state=<id>` for each state, stored as an artifact (not a strict diff; WebGL output varies by GPU).

## Out of scope

Chapter-specific extras such as orbit nodes and project panels. Fine art direction of individual states is done by the chapter tasks.

## Definition of done

Foundations §9.
