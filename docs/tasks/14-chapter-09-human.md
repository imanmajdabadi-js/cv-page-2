# 14 — Chapter 09: The Human Side

## Goal

Shift the tone to a calmer, human, editorial layout. Large personal photography and editorial typography take the lead, with restrained depth and gentle motion. The 3D motif steps back.

## Depends on

05, 08

## Read first

- Foundations §2, §6.2, §6.3 row 09
- [`_chapter-checklist.md`](./_chapter-checklist.md)
- RFP §2 row 09

## Files owned

`src/chapters/09-human/**`, `src/scene/motif/states/calm.ts`, YAML: `content/*/human.yaml`, `content/shared/human.yaml`, human photo entries in `media.yaml`.

## Implementation notes

- **Motif**: `stack → calm`. Sparse and dim, with slow drift and low contrast. Tune `calm.ts` and the keyframe `light` params (lower key/rim, e.g. 0.5) so the scene recedes. Camera: slow, nearly static, slightly elevated.
- **Layout (desktop)**: an editorial grid, e.g. a 12-column grid with a large photo spanning 7 columns, the heading (`human.heading`) in the display font at large size, paragraphs in a comfortable measure (60–70ch, `leading-relaxed`), and a pull quote (`human.pullQuote`) set large with an accent rule. Secondary photos are offset on the grid.
- **Depth**: restrained. At most 3 layers (photo, text, a faint accent shape), with parallax amplitude ≤ 24 px driven by progress (not the pointer). Photos reveal with a gentle clip-path wipe and a scale from 1.06 to 1.0. In RTL, the wipe direction is mirrored.
- **Photography**: `SmartImage` with responsive `sizes`, AVIF/WebP via next/image, and alt text from `media.yaml`. Placeholders are used until the owner supplies photos (3–6 expected; the layout must handle 1–6 gracefully, so define layouts for 1, 2–3 and 4–6).
- **Typography**: give the editorial feel with generous whitespace, a large drop cap or numeral for `en` (not for `fa`, where drop caps break Persian joining), and small-caps captions in `en` only.
- **Mobile / low tier**: single column. Photos are full-bleed with captions, and parallax is off. Text stays crisp; avoid text over images unless contrast is guaranteed.
- Reduced motion: no wipe or parallax. Photos are simply present.

## Acceptance criteria

- [ ] The chapter reads noticeably calmer than chapters 06–08: slower motion, dimmer motif, more whitespace.
- [ ] Layout looks intentional with 1, 3 and 6 photos (fixture data).
- [ ] Persian layout is mirrored with no drop cap and no letter-spacing.
- [ ] Images are lazy-loaded with correct `sizes`, causing no CLS (reserved aspect ratios).
- [ ] All items in `_chapter-checklist.md`.

## Tests

- Unit: the layout selector by photo count.
- E2E: CLS on this chapter's scroll-in is ≤ 0.02 (PerformanceObserver `layout-shift` during scroll). Images have alt text.

## Out of scope

Blog/articles (reserved schema only, not rendered).

## Definition of done

Foundations §9 + `_chapter-checklist.md`.
