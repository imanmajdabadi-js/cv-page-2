# 04 — Theme system (dark / light)

## Goal

Dark and light are both first-class themes. They share CSS-variable tokens in Tailwind, apply without a flash of the wrong theme, and come with a typed scene-theme object that the 3D layer interpolates smoothly when the theme changes.

## Depends on

01

## Read first

- Foundations §6.1 (palette + scene params), §8 (focus ring)
- RFP §3.2 "Dual Theme Support"

## Files owned

`src/app/globals.css` (tokens section), `src/theme/tokens.ts`, `src/theme/sceneTheme.ts`, `src/theme/ThemeProvider.tsx`, `src/theme/ThemeScript.tsx`, `src/theme/useSceneTheme.ts`, `src/components/ThemeToggle.tsx`.

## Implementation notes

1. **Tokens**: define the foundations §6.1 palette as CSS variables under `:root[data-theme='dark']` and `:root[data-theme='light']`. Map them into Tailwind v4 with `@theme inline { --color-bg: var(--bg); … }`, so utilities like `bg-bg text-text border-line text-accent` work. Add spacing/radius/shadow tokens only if they're needed. Color transitions use `transition: background-color .6s, color .6s` on `body`, and none at all under reduced motion.
2. **Resolution order**: an explicit user choice (stored in `localStorage['theme']`) wins over `prefers-color-scheme`, which wins over `dark` as the default (the brand is dark-first).
3. **No flash**: `ThemeScript` is a tiny inline `<script>` in `<head>` (rendered by `[locale]/layout.tsx`). It sets `document.documentElement.dataset.theme` before paint and wraps `localStorage` access in try/catch. Add `suppressHydrationWarning` on `<html>`.
4. **ThemeProvider** (client): exposes `{ theme, setTheme, toggle }`, keeps the `data-theme` attribute and `localStorage` in sync, listens for OS changes while no explicit choice is stored, and writes `theme` into the experience store (task 06). If the store isn't there yet, expose an `onChange` callback and leave a `// TODO(06)` note.
5. **ThemeToggle**: a `<button>` with `aria-pressed` or a clear `aria-label` from messages (`ui.theme.toDark` / `ui.theme.toLight`). The sun/moon icon is inline SVG and animates with CSS only. Keyboard accessible, with the visible focus ring.
6. **Scene theme**: `sceneTheme.ts` exports `sceneThemes: Record<'dark'|'light', SceneTheme>`, using the scene params from foundations §6.1 (colors as `THREE.Color`-compatible hex, intensities, fog). `useSceneTheme()` (client, for use inside the Canvas) returns a **mutable ref** whose values are lerped each frame toward the target theme over ~600 ms, or set instantly under reduced motion. Scene components (07/08) read from this ref in `useFrame`. Never re-create materials on a theme change.
7. **Contrast**: add a unit test that computes WCAG contrast for `text/bg`, `muted/bg`, `text/surface`, `accent/bg` (large text) and `danger/surface` in both themes, and asserts AA. Adjust the hex values minimally if one fails, and document the change in the PR.
8. Global focus style: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`.

## Acceptance criteria

- [ ] Reloading in either theme shows no flash of the other theme, even on throttled Slow 4G.
- [ ] The toggle switches theme, persists across reloads and locales, and has an accessible name in en + fa.
- [ ] With no stored choice, the theme follows the OS setting and updates live when the OS setting changes.
- [ ] The contrast test passes for both themes.
- [ ] `useSceneTheme` interpolates. Unit-test the pure lerp helper: halfway through, the values are the midpoint.
- [ ] Transitions are disabled under `prefers-reduced-motion`.

## Tests

Unit tests for the contrast check, the lerp helper and the resolution order. E2E: toggle, reload, then assert `data-theme`.

## Out of scope

Applying the theme to actual 3D objects (07/08 consume `useSceneTheme`). Header placement (05).

## Definition of done

Foundations §9.
