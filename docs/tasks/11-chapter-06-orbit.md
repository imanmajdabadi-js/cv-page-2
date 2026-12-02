# 11 — Chapter 06: Professional Orbit

## Goal

Replace the usual timeline with an interactive 3D orbital system centered on Iman. Scroll rotates the orbit through the four companies in order, and a floating detail panel shows the active role. Clicking or keyboard-selecting any company node focuses it directly, without long forced animations.

## Depends on

05, 08

## Read first

- Foundations §2 rule 2, §4.2 (`focus`), §4.3 (focus override), §5.5 (dates), §8 (3D elements mirrored by DOM buttons)
- [`_chapter-checklist.md`](./_chapter-checklist.md)
- RFP §2 row 06, §3.4 (keyboard across orbital nodes)

## Files owned

`src/chapters/06-orbit/**`, `src/scene/motif/states/ring.ts`, YAML: `content/*/experience.yaml`, `content/shared/experience.yaml`, logo entries in `media.yaml`, `ui.yaml` keys `orbit.*`.

## Implementation notes

### Data

Use `getExperience(locale)`, sorted by `order`. Companies (real, from the RFP): **Danesh va Fanavari Bamdad**, **Golpakhsh Aval / Golrang Industrial Group**, **Nami Gasht Iranian**, **Rashin Teb Salamat**. Roles, dates and achievements are TODO in YAML. Logos are placeholders until supplied (`CONTENT-CHECKLIST.md`). The chapter must work for any count from 1 to 8 entries (the CMS can add more).

### Scene (`SceneExtras.tsx`)

- Motif: `converge → ring`. Tune `ring.ts` so the torus band is the orbit path (tilted ~18°, radius ≈ 3.2).
- **Center**: a soft glowing core. The name/portrait itself is DOM-centered over the core: a small circular portrait plus the name in the sticky layer, positioned at the projected screen point of the core.
- **Nodes**: one per company, evenly spaced on the ring. Each node is a disc/plane with the company logo texture (SVG rasterized to a texture via `useTexture`, or a drei `<Html>` image for crisp SVG on tier `high`; pick one and document why). Nodes always face the camera (billboard). The active node scales to 1.25× and gets a rim glow.
- **Scroll mapping**: over chapter progress 0.1–0.9, the ring rotates so node _i_ arrives at the front focal position at `p_i = 0.1 + 0.8 * (i + 0.5) / n`. `activeIndex = round(...)` drives the detail panel. Direction: counter-clockwise in `en`, clockwise in `fa` (mirrored).
- **Focus poses**: register a focus pose for each node with `registerFocusPose('orbit', id, pose)` (camera moves slightly toward that node).

### Direct interaction (the important part)

- **DOM is the source of interaction**. Render an accessible list `<ol aria-label={t('orbit.listLabel')}>` of `<button>`s, one per company. Visually, each button sits over its 3D node, positioned every frame by projecting the node's world position to screen and writing `transform` via a ref (no React state per frame). Buttons have the company name as accessible text. The logo `alt` is in the button. In the no-WebGL fallback, the buttons render as a visible styled list around a CSS circle.
- **Click / Enter / Space on a node**: call `scrollToChapter('orbit', { offset: p_i, duration: 0.6 })` (task 06). Selection then stays consistent with scroll position, which keeps scroll ↔ state reversible. While the scroll animation runs, also set `focus = { chapter: 'orbit', id }`, and clear it when the user scrolls manually or after arrival. The whole action is interruptible and ≤ 0.8 s.
- **Keyboard**: the list is one tab stop (roving tabindex). Arrow Left/Right (mirrored in RTL) and Up/Down move between nodes and select them. Home/End go to the first and last node. The `aria-current="true"` button is the active one. A live region (`aria-live="polite"`) announces "Role at Company" when the active node changes through keyboard use (not during plain scrolling).
- Pointer hover on desktop: a subtle node highlight plus cursor pointer. Nothing depends on hover.

### Detail panel

- A floating DOM card (sticky layer, positioned beside the orbit; on mobile, a bottom sheet area below the orbit). It shows the company name (`<bdi>`), role, `formatRange(start, end)` in a `<time>`, summary, and achievements list. It crossfades between entries. It's linked to the active button via `aria-controls` / `aria-describedby`.
- For SEO and no-JS, the full list of `<article>` entries is rendered in the DOM: all entries, visually condensed or visually hidden on desktop when JS is active, but present in HTML. The panel is the visual presentation of the active one.

### Mobile / low tier

- The orbit becomes a flatter ellipse viewed from the front. Nodes are DOM buttons arranged on an SVG ellipse, rotated by scroll with CSS transforms. There's no 3D logo texture. The detail panel sits below. Tap behaves exactly like click.

## Acceptance criteria

- [ ] Scrolling through the chapter brings each company to the front in `order`, and the panel updates. Reversal works.
- [ ] Clicking any node, or pressing Enter/Space on it, focuses it in ≤ 0.8 s with no input lock. Scrolling during the move interrupts it.
- [ ] Arrow keys cycle nodes (mirrored in `fa`). Tab enters and leaves the orbit in one stop. Focus ring visible on the node button over the 3D logo.
- [ ] Screen reader: the list of 4 companies is announced with names, and the active one is `aria-current`.
- [ ] JS disabled: all 4 experience entries are readable as articles with dates in the correct locale format.
- [ ] Works with 1, 4 and 8 entries (test with fixture data).
- [ ] All items in `_chapter-checklist.md`.

## Tests

- Unit: `nodeProgress(i, n)`, `activeIndexFromProgress(p, n)`, the roving-tabindex reducer (including RTL arrow mapping), and screen projection math (mock camera).
- E2E: `e2e/orbit.spec.ts` covers Tab into the orbit → ArrowRight ×2 → panel shows the 3rd company. Clicking the 4th node puts its name in the panel. Run in `/fa` too, checking the mirrored arrows. Axe scan.

## Out of scope

Projects (12). Real logo files (owner supplies).

## Definition of done

Foundations §9 + `_chapter-checklist.md`.
