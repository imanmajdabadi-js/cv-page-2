# Shared chapter checklist (applies to tasks 09–15)

Every chapter task must satisfy **all** of these in addition to its own acceptance criteria. Copy this list into your PR description and tick each item.

## Ownership

- [ ] I edited only my chapter folder(s) under `src/chapters/`, my motif state file(s) under `src/scene/motif/states/`, and the YAML keys for my chapter in `content/{shared,en,fa}/` (plus `ui.yaml` keys under my chapter's namespace, e.g. `orbit.*`).
- [ ] Any contract change to shared files (store, timeline, registry, Dialog) is additive and called out in the PR.

## Content & text

- [ ] All copy comes from YAML via props (server) or next-intl messages (client). Nothing is hard-coded.
- [ ] All readable text is DOM, never only WebGL. Kinetic typography is HTML/CSS (split into spans per word/line, animated with transforms/opacity driven by `useChapterProgress`).
- [ ] TODO placeholders render without breaking layout (long `TODO:` strings wrap).
- [ ] No facts invented beyond the RFP and YAML.

## Scroll & motion

- [ ] Every animation is a pure function of chapter progress (scrubbed). Scrolling back reverses it exactly. No time-based animation that has to "finish", except ≤ 0.8 s interruptible focus moves.
- [ ] `definition.ts` keyframes are authored with the `?debug` pose tool, for desktop **and** `tabletKeyframes`/`mobileKeyframes`.
- [ ] Transitions in and out connect smoothly with the neighboring chapters' first and last keyframes (no camera jump at chapter boundaries).

## Modes

- [ ] **Dark & light**: checked visually in both. Colors only from tokens or `useSceneTheme`.
- [ ] **RTL (`/fa`)**: layout mirrored with logical properties, horizontal motion and orbit/rotation direction mirrored where it carries meaning, Persian text has no letter-spacing, and Latin names are wrapped in `<bdi>`.
- [ ] **Tiers**: `?tier=high|medium|low` all look intentional. `low` has no hover dependence, reduced geometry, constrained camera, and a 2.5D/DOM fallback where the 3D would be too heavy.
- [ ] **No WebGL** (`?webgl=0`): the chapter is fully readable and usable, and still has some spatial feel (CSS depth/parallax optional).
- [ ] **Reduced motion**: no idle, parallax or pointer motion. State changes are crossfades. The chapter still tells its story.
- [ ] **Keyboard**: everything interactive is reachable with a visible focus ring and a logical tab order. Nothing interactive exists only in WebGL.

## Quality

- [ ] No per-frame React re-renders (use refs plus `useFrame`/rAF-driven style writes).
- [ ] No per-frame allocations in `useFrame`.
- [ ] Images via `SmartImage` with alt text from `media.yaml`.
- [ ] Axe scan on `/en` and `/fa` reports no new violations.
- [ ] Foundations §9 commands pass.
