# 12 — Chapter 07: The Project Universe

## Goal

Show the flagship projects as spatial panels at varied depths that drift and rotate toward the camera as the user scrolls (not a grid of cards). Selecting a project opens an accessible inspection view with screenshots, problem, role, tech stack, architecture notes and demo/repo links.

## Depends on

05, 08

## Read first

- Foundations §2, §4.2 (`focus`, `inspecting`), §4.3, §8 (dialogs)
- [`_chapter-checklist.md`](./_chapter-checklist.md)
- RFP §2 row 07, §3.4 (keyboard for inspection views; SEO indexing of project details)

## Files owned

`src/chapters/07-projects/**`, `src/scene/motif/states/constellation.ts`, YAML: `content/*/projects.yaml`, `content/shared/projects.yaml`, screenshot entries in `media.yaml`, `ui.yaml` keys `projects.*`.

## Implementation notes

### Data

`getProjects(locale)`, sorted by `order`. Projects (real names from the RFP): **Legal Office Management System**, **IDICorp**, **Peygirino Client Dashboard**, **Rooz Persian ToDo**, **Advanced Sticky Note**. All other fields are TODO or placeholder screenshots. It must support 1–12 projects.

### Scene (`SceneExtras.tsx`)

- Motif: `ring → constellation`. The deep field becomes a starry backdrop the panels live in. Tune `constellation.ts` to leave clear space where the panels sit.
- **Panels**: one per project, as rounded planes (`RoundedBox` thin, or a plane with a rounded-rect alpha shader) textured with the project's first screenshot. Thin accent edge and soft shadow (light theme) or glow (dark theme). Position them along a gentle 3D path at varied Z (e.g. z from −8 to 0) and alternating x (left/right, mirrored in RTL) and y. Base rotation faces slightly away (±20° yaw).
- **Scroll**: as chapter progress passes each panel's slot, the panel moves toward the camera (z +2), rotates to face it (yaw → 0) and scales slightly. The camera also travels forward through the field. The project nearest the focal slot is "active". Register a focus pose per panel (the camera framing that panel head-on).
- Hover (desktop, fine pointer): the panel tilts toward the pointer by ≤ 6°. This is purely visual.
- Texture budget: screenshots for panels are loaded at reduced size (≤ 1024 px wide, KTX2 when task 19 lands). Full-size images load only in the inspection view.

### DOM layer

- Each project has a DOM `<article>` in the section (SEO + no-JS + a11y) containing the name `<h3>`, tagline, tech tags, and a **"View project" `<button>`** (`common.viewProject`). The button is positioned over its 3D panel by per-frame projection through refs (as in task 11), or listed in a side rail on desktop. Choose the more robust option and document it. With JS disabled, the articles show all details inline (the inspection content is server-rendered inside each article, collapsed with `<details>`, or just shown in full).
- Clicking the 3D panel (raycast via R3F `onClick` on the mesh; enable pointer events just for these meshes) calls the same `openProject(id)` handler as the button.

### Inspection view

- `openProject(id)`: set `focus = { chapter: 'projects', id }` (the camera dollies to the panel's focus pose), then open `Dialog` (task 05) with `aria-labelledby` the project name. Setting `inspecting = true` (done by Dialog) pauses scroll-driven progress updates for this chapter visually, without locking page scroll: the dialog is modal, so the page behind can't be scrolled, which is expected modal behavior and not scroll-jacking.
- Content: a screenshot gallery (keyboard-operable prev/next buttons, `SmartImage` with alt text, swipe on touch; no autoplay), then problem, solution, role, tech stack (tags), architecture notes (list), and links (`demoUrl` "Live demo", `repoUrl` "Repository"; hide any that are null; external links get `rel="noopener noreferrer"` and an "opens in new tab" hint for screen readers). Prev/Next project buttons sit inside the dialog.
- Close: `Esc`, a close button, or a backdrop click. Focus returns to the triggering button, `focus` resets to null, and the camera returns to the scroll pose (rig damping).
- **Deep link**: `?project=<id>` opens the dialog on load. Update the URL with `history.replaceState` on open and close (no navigation entries spam), so a project can be shared.
- Mobile: the dialog is full-screen. The gallery swipes.

### Mobile / low tier

- Panels become a vertical stack of DOM cards with 2.5D layering (CSS `perspective` and progress-driven `translateZ`/rotate), offset alternately. No WebGL panels. The motif constellation is still visible behind them.

## Acceptance criteria

- [ ] Panels sit at clearly varied depths and move and rotate toward the camera as you scroll. It never looks like a flat grid. Reversible.
- [ ] Clicking a panel or pressing its button opens the inspection view with every field present (or placeholder). The camera frames the panel behind the dialog.
- [ ] Dialog: focus trapped, `Esc` closes, focus returns to the trigger. Gallery operable by keyboard. Links hidden when null.
- [ ] `?project=idicorp` opens IDICorp on load. Closing removes the param.
- [ ] JS disabled: every project's name, description fields, tech and links are in the HTML.
- [ ] Tier `low`: DOM 2.5D stack, smooth scrolling.
- [ ] All items in `_chapter-checklist.md`.

## Tests

- Unit: panel slot/transform functions (z, yaw, scale vs progress), and the deep-link parser.
- E2E: `e2e/projects.spec.ts` covers keyboard Tab to "View project" → Enter → dialog has the project name → Tab cycles within the dialog → Esc → focus is back on the button. The deep link works. Check JS-disabled content. Axe scan with the dialog open.

## Out of scope

Real screenshots and links (owner supplies). The KTX2 pipeline (19).

## Definition of done

Foundations §9 + `_chapter-checklist.md`.
