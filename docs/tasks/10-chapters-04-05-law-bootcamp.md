# 10 — Chapters 04–05: From Law to Logic, The Bootcamp Moment

## Goal

Tell the career pivot visually. A rigid, ordered structure (law and frameworks) unfolds into a fluid digital network (code), revealing "Frontend Developer" (04). Then elements converge along a motion path into a distinct first-place emblem for graduating 1st in class at Bamdad Bootcamp (05).

## Depends on

05, 08

## Read first

- Foundations §2, §5 (no invented facts), §6.3 rows 04–05
- [`_chapter-checklist.md`](./_chapter-checklist.md)
- RFP §2 rows 04, 05

## Files owned

`src/chapters/04-law-to-logic/**`, `src/chapters/05-bootcamp/**`, `src/scene/motif/states/grid.ts`, `network.ts`, `converge.ts`, YAML: `content/*/biography.yaml`, `content/shared/biography.yaml`, and the bootcamp photo entry in `media.yaml`.

## Implementation notes

### 04 — From Law to Logic (`law-to-logic`, length ≈ 2.0)

- **No clichés**: no gavels, scales or columns. "Law" is expressed only as order: an orthogonal grid, aligned rows, strict symmetry. "Logic/code" is expressed as an organic network, flowing connections and code-like rhythm.
- Camera: starts close (z ≈ 4, inside the grid's edge) and pulls back (z ≈ 12) as the structure unfolds. Slight rotation reveals depth.
- Motif: `grid → network` over progress 0.1–0.8. Tune `grid.ts` and `network.ts` so the transition reads as "order loosening into flow": grid points first shear along one axis, then release into the network. Use the per-point stagger.
- DOM narrative (sticky, two-column on desktop, stacked on mobile):
  - `law.fromLabel` (e.g. "International Law") is set in a rigid, monospaced or small-caps treatment on a strict baseline grid.
  - `law.body[]` paragraphs reveal by progress (opacity + 16 px rise, staggered).
  - `law.toLabel` = **Frontend Developer** appears at around progress 0.75 in the display font with a "compile" effect: characters resolve from random glyphs into the final text. Scrub it, don't time it. For `fa`, use a crossfade/blur-resolve instead of glyph scrambling, which breaks Persian joining.
  - A thin DOM SVG "code grid" overlay (monospace dim digits/lines) can sit behind the copy at low opacity. It is decorative and `aria-hidden`.
- Copy is `TODO:` except the facts in the RFP (background in Law and International Law, moving into software/UI engineering).

### 05 — The Bootcamp Moment (`bootcamp`, length ≈ 1.5)

- Motif: `network → converge`. Points stream along curved spiral paths into a bright central emblem. Tune `converge.ts` to produce a crisp disc/laurel-like ring with high `aux` at the core.
- **Converging elements**: in `SceneExtras.tsx`, 6–10 thin "code line" strips (planes with a procedural dashed shader, or drei `Line`) and 3–5 small geometric forms travel along `CatmullRomCurve3` paths into the center as progress goes 0 → 0.7. On tier `low`, use DOM/SVG strips converging with CSS transforms instead.
- **Real photography**: optional bootcamp photo (`biography.bootcamp.photoId`, placeholder until supplied). It's a DOM image that converges from the edge into a framed position beside the badge, with progress-driven scale and translate.
- Camera zooms toward the center (FOV narrows slightly 45 → 38, z 12 → 7).
- **Badge**: a distinct visual motif for 1st place, built as a DOM/SVG component (`FirstPlaceBadge.tsx`). It's a ring/laurel abstraction with a large "1" (`fa`: "۱", via `formatNumber`), the `bootcamp.badgeLabel`, and `bootcamp.institution` = **Bamdad Bootcamp**. It is revealed at progress ≈ 0.7 with a scrubbed stroke-draw and scale. In the scene, the converge emblem sits behind it so they read as one object. Give the badge `role="img"` with an accessible label ("1st in class — Bamdad Bootcamp"), or use plain text that conveys the same.
- `bootcamp.heading` and `bootcamp.body[]` sit beside or under the badge.

## Acceptance criteria

- [ ] 04 reads as "order → flow" without any legal clichés. "Frontend Developer" resolves at the end and is readable as DOM text at all times (screen readers get the final text, not scrambled glyphs; use `aria-label`/hidden text).
- [ ] In `fa`, the label resolve uses no glyph scrambling, and Persian text joins correctly throughout.
- [ ] 05: lines, forms and the photo visibly converge along curved paths. The badge is unmistakably "1st place" and states Bamdad Bootcamp. It all reverses on scroll up.
- [ ] Motif runs continuously `unfold (03) → grid → network → converge → (ring in 06)` with no jump at chapter boundaries.
- [ ] Tier `low`: converging elements are DOM/SVG, and frame rate holds.
- [ ] All items in `_chapter-checklist.md`.

## Tests

- Unit: the scramble-resolve function (deterministic for a seed, returns the final string at progress 1, returns the original for `fa`). Badge renders the localized digit.
- E2E: at the end of chapter 04, the DOM text "Frontend Developer" is visible. The badge is in the accessibility tree with its label.

## Out of scope

Work history (11). Any invented biography details.

## Definition of done

Foundations §9 + `_chapter-checklist.md`.
