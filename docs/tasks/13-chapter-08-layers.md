# 13 — Chapter 08: The Engineering Layers

## Goal

Show full-stack product thinking with an exploded-view 3D architecture. Seven layers separate (**UI, State, Data, API, Architecture, Performance, Accessibility**), the camera travels between them while each layer's explanation appears, and then they reassemble into one unified system.

## Depends on

05, 08

## Read first

- Foundations §2, §6.3 row 08
- [`_chapter-checklist.md`](./_chapter-checklist.md)
- RFP §2 row 08

## Files owned

`src/chapters/08-layers/**`, `src/scene/motif/states/stack.ts`, YAML: `content/*/engineering.yaml`, `content/shared/engineering.yaml`, `ui.yaml` keys `layers.*`.

## Implementation notes

- Data: `getEngineering(locale)` gives `intro`, plus 7 layers (ordered) with `title`, `description` (TODO) and `skills[]` (TODO, shared).
- **Motif**: `constellation → stack`. Points snap into 7 parallel planes (`aux` = layer index). In this chapter the motif _is_ the layers.
- **Layer slabs** (`SceneExtras.tsx`): 7 thin translucent rounded slabs aligned with the motif planes (frosted glass on `high`: `MeshPhysicalMaterial` with transmission; on `medium`, plain alpha). Each has a thin accent edge line. Each slab can carry a small procedural glyph pattern hinting at its meaning (e.g. UI = rectangles, State = nodes, Data = rows, API = arrows, Architecture = grid, Performance = speed lines, Accessibility = concentric rings). These are abstract, not icons with text.
- **Choreography by progress**:
  - 0.00–0.12: stack compressed (all slabs nearly touching), camera at a 3/4 angle.
  - 0.12–0.25: explode. Slabs separate vertically (spacing 0 → 0.9) and the camera moves to a side elevation.
  - 0.25–0.85: the camera visits each layer in turn (7 equal segments). The active slab brightens and lifts slightly (+0.15 y, mirrored offset in RTL), and the others dim to 40%.
  - 0.85–1.00: reassemble. Slabs compress back and the camera pulls out to show the unified system, ready to dissolve into chapter 09's calm.
- **DOM**: sticky panel showing the active layer's index ("03 / 07", localized digits), title, description and skills as tags. Crossfade between layers. Also render all 7 as an ordered list `<ol>` (SEO/a11y). The active `<li>` gets `aria-current="step"`, and the others are visually condensed but present. A vertical mini-map of 7 ticks shows position. Each tick is a button that calls `scrollToChapter('layers', { offset: segmentCenter(i) })`, keyboard accessible.
- **Mobile / low tier**: no 3D slabs. Seven DOM cards stacked with CSS 3D (`perspective`, `rotateX(55deg)`) exploding and compressing by progress, with the motif `stack` behind. The active card is highlighted.

## Acceptance criteria

- [ ] Clear exploded view: 7 distinct layers, each named in the DOM. The camera visits each in order and the system reassembles at the end. Reversible.
- [ ] Mini-map ticks jump to each layer in ≤ 0.8 s and are keyboard operable.
- [ ] Screen reader gets an ordered list of 7 layers with the current one marked.
- [ ] Tier `low`: CSS 3D fallback is smooth.
- [ ] All items in `_chapter-checklist.md`.

## Tests

- Unit: segment math (`activeLayer(p)`, `segmentCenter(i)`, explode spacing curve).
- E2E: scrolling to the chapter middle makes the active layer title match the expected index. Mini-map button navigation works. Axe scan.

## Out of scope

Skill content (owner supplies).

## Definition of done

Foundations §9 + `_chapter-checklist.md`.
