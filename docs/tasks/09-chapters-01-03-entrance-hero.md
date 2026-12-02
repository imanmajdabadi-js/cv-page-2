# 09 — Chapters 01–03: Digital Entrance, Hero Identity, First Scroll Transformation

## Goal

Build the opening sequence. The site opens into a deep 3D space around the motif (01) and resolves into the hero identity, with oversized kinetic typography, a spatially layered portrait and desktop pointer reactions (02). The first scroll then pulls the camera back, deconstructs the typography and starts the narrative without a hard cut (03).

## Depends on

05, 08

## Read first

- Foundations §2, §4.1, §6.2, §6.3 rows 01–03, §7
- [`_chapter-checklist.md`](./_chapter-checklist.md)
- RFP §2 rows 01, 02, 03

## Files owned

`src/chapters/01-entrance/**`, `src/chapters/02-hero/**`, `src/chapters/03-transformation/**`, `src/scene/motif/states/seed.ts`, `structure.ts`, `unfold.ts`, YAML: `content/*/hero.yaml`, `site.yaml` keys `name`, `roles`, `positioning`.

## Implementation notes

### 01 — The Digital Entrance (`entrance`, length ≈ 1.0)

- Full viewport. The motif is in `seed`, with idle rotation and translucent shell, from a cinematic low three-quarter angle (e.g. camera `[2.5, 0.8, 7]` looking at `[0, 0.3, 0]`, FOV 40).
- Multi-depth background: Atmosphere dust (07). Optionally add 2–3 faint "digital line" strokes drifting at different depths in `SceneExtras.tsx` (thin `Line` from drei, very low alpha).
- DOM: minimal. The header (05) floats on top. A small scroll hint at the bottom (`hero.scrollHint`) animates gently (CSS only, removed under reduced motion), and its opacity fades to 0 by progress 0.3.
- **Instant**: this chapter must look finished from the SSG HTML alone, before the canvas mounts. Use a CSS radial gradient of the theme accent behind where the motif appears, so the fade-in of the canvas feels like the scene "lighting up".

### 02 — The Hero Identity (`hero`, length ≈ 1.5)

- `<h1>`: **IMAN MAJDABADI** (from `site.name`) as oversized custom typography (foundations §6.2), one span per word. In `en`, use uppercase via CSS (`uppercase`). In `fa`, don't transform case.
- Roles: `Frontend Developer / Creative Engineer` (from `site.roles`), and the positioning statement (`site.positioning`, TODO for now).
- **Portrait layered in space, not in a card**: use the PNG/AVIF with a transparent background (placeholder for now). Place it in the DOM with depth: at least 3 layers (back glow/kinetic lines, portrait, foreground type) with CSS `transform: translate3d` parallax tied to `pointer` (desktop) and progress. Optionally mirror it as a textured plane in `SceneExtras` on tier `high` only, so the motif's light can rim it. The DOM image remains for SEO/a11y, marked `aria-hidden` when duplicated.
- **Kinetic lines**: SVG strokes behind and around the name, drawn with `stroke-dashoffset` scrubbed by progress.
- **Pointer (desktop `high`/`medium`, fine pointer only)**: camera tilt (handled by the rig), motif reaction (rotate toward the pointer in `structure`), a light that follows the pointer (key light offset), and DOM parallax shifts of ≤ 12 px per layer. All of it is disabled on touch devices and under reduced motion.
- Motif: `seed → structure` across the chapter.
- LCP: the h1 text or the portrait will be the LCP element. The portrait uses `priority` and correct `sizes`. Don't hide the h1 behind opacity 0 at load: it must be visible at progress 0.

### 03 — First Scroll Transformation (`transformation`, length ≈ 1.5)

- No hard cut: the hero section's sticky content is still visible as this chapter starts. Use a negative top margin or overlapping sticky containers so the DOM of 02 deconstructs while 03 scrolls (keep the scroll engine's progress semantics; overlap is visual only).
- Camera pulls back smoothly (z 7 → 13) with a slight orbit. The motif goes `structure → unfold`.
- Typography deconstructs: name letters/words drift apart on Z (scale + translate + blur ≤ 4px + opacity), as a function of progress. In RTL, translate in mirrored x.
- The portrait shifts back into depth (scale 1 → 0.7, translateZ, desaturate slightly) and fades to ~0 by the end.
- Digital lines expand outward (SVG paths scale from center, or `SceneExtras` lines extend radially).
- The section's h2 (`chapterTitles.transformation`) is visually hidden but present.
- Reduced motion: crossfade from the hero composition to an "unfolded" still. No deconstruction motion.

### Mobile / low tier

- Name is stacked on 2 lines and sized to fit `100vw` with no overflow in either language (test the long Persian name).
- Portrait is a single layer with a subtle progress-driven scale, no pointer effects. The camera path is shorter (`mobileKeyframes`).

## Acceptance criteria

- [ ] Opening `/en` with throttled CPU 4× shows the name, roles and scroll hint at first paint, before the canvas.
- [ ] The hero has exactly one `<h1>` containing the name text in the DOM.
- [ ] Desktop pointer movement produces camera tilt, motif reaction, light shift and layer parallax. None of it happens on touch emulation or under reduced motion.
- [ ] Scrolling from 02 into 04 shows no visible hard section edge. Typography deconstructs and the portrait recedes, and it all reverses on scroll up.
- [ ] The motif morphs `seed → structure → unfold` across 01–03.
- [ ] All items in `_chapter-checklist.md`.

## Tests

- Unit: progress → style mapping functions (e.g. `deconstruct(progress, index, dir)`) are pure and tested, including RTL sign.
- E2E: h1 visible at load; with `?tier=low`, no element overflows horizontally at 360 px width in `/en` and `/fa`.

## Out of scope

Header (05), motif core (08), other chapters.

## Definition of done

Foundations §9 + `_chapter-checklist.md`.
