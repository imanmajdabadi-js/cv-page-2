# 06 — Scroll engine & experience store

## Goal

Implement the experience store (foundations §4.2) and the scroll engine that maps native document scroll to global and per-chapter progress, in a way that is reversible, jank-free and never traps the user. Everything that animates reads from here.

## Depends on

01

## Read first

- Foundations §2 rule 2 (no scroll-jacking), §4.1, §4.2, §7 (reduced motion)
- RFP §1.2 "User Agency & Zero Scroll-Jacking"

## Files owned

`src/experience/store.ts`, `src/experience/ScrollProvider.tsx`, `src/experience/hooks.ts`, `src/experience/scroll.ts` (`scrollToChapter`, `scrollToProgress`), `src/experience/pointer.ts`, `src/experience/__tests__/**`.

## Implementation notes

1. **Store**: a zustand vanilla store (`createStore`) plus a `useExperience` hook (`useStore` with selectors), exactly as specified in foundations §4.2. Initial `chapterProgress` is all 0, `activeChapter` is `'entrance'`, and `tier`/`webgl` are set later by task 07.
2. **Lenis**: create it in `ScrollProvider` (client) with `autoRaf: false`. Drive it from `gsap.ticker` (`gsap.ticker.add(t => lenis.raf(t*1000))`, `gsap.ticker.lagSmoothing(0)`) and call `ScrollTrigger.update` on Lenis scroll. Use a moderate duration (~1.1) and `smoothWheel: true`. Leave touch at native (`syncTouch: false`). **Do not create Lenis when `reducedMotion` is true**: native scroll only.
3. **Progress mapping**: for each `section[data-chapter]`, create one ScrollTrigger (`start: 'top top'`, `end: 'bottom bottom'`, or `'bottom top'` when the section is shorter than the viewport; pick one rule and document it in code). Its `onUpdate` writes `chapterProgress[id]` (0..1). Avoid `scrub` smoothing here, because Lenis already smooths. **No `pin`, no `snap`.** Another trigger on `<main>` writes the global `progress`. `activeChapter` = the chapter whose section contains the viewport center. Batch store writes through a single `set` per tick.
4. **Hooks** (`hooks.ts`):
   - `useChapterProgress(id)` returns a `MutableRefObject<number>` kept updated via `experienceStore.subscribe`. It doesn't trigger React renders.
   - `useIsActive(id)`, `useTier()`, `useReducedMotion()`, `useDirection()` (from store `dir`) re-render only when their value changes.
5. **Programmatic scroll** (`scroll.ts`): `scrollToChapter(id, { offset?: number /* 0..1 within chapter */, duration?: number })` computes the absolute scrollY of that chapter's progress point and calls `lenis.scrollTo` (or `window.scrollTo` with `behavior: 'smooth'`/`'auto'` under reduced motion). The default duration is ≤ 0.8 s and must be interruptible by user input (Lenis does this by default; don't use `lock: true`). Then move focus to the chapter heading for keyboard users (`preventScroll: true`). Header nav (05), orbit (11) and project (12) use this.
6. **Environment sync**: on mount, write `reducedMotion` (from `matchMedia` and live updates), `locale`/`dir` (from props), and pointer position (`pointer.ts`: `pointermove` on window, normalized to -1..1, only when `matchMedia('(pointer: fine)')` matches; 0 otherwise; rAF-throttled).
7. **Resize / content changes**: call `ScrollTrigger.refresh()` on resize (debounced), after fonts load (`document.fonts.ready`), and when a chapter signals a layout change (export `refreshScroll()`).
8. **Hash on load**: if the URL has `#chapter-id`, scroll there once after the first refresh, without animation.
9. Clean up all triggers and Lenis on unmount (React strict mode mounts twice in dev, so this must be idempotent).

## Acceptance criteria

- [ ] Scrolling down then up returns each `chapterProgress` to the same values at the same scroll positions (reversible, deterministic).
- [ ] No `pin`/`snap` is used anywhere. The wheel, keyboard (Space, PageDown, arrows, Home/End), the scrollbar drag and touch all scroll normally.
- [ ] Under `prefers-reduced-motion: reduce`, Lenis isn't instantiated and progress still updates.
- [ ] `scrollToChapter('orbit', { offset: 0.5 })` lands mid-chapter in ≤ 0.8 s, and any wheel input during the animation interrupts it.
- [ ] Loading `/en#projects` opens at the projects chapter.
- [ ] Profiling shows no React re-render of chapter sections per scroll frame (React DevTools "highlight updates" stays quiet while scrolling).

## Tests

- Unit: progress math helpers (pure functions extracted from the trigger setup), `scrollToChapter` offset calculation, and that the store `set` batching merges patches.
- E2E: `e2e/scroll.spec.ts` scrolls to fixed Y positions and reads `window.__experience?.getState()` (expose the store on `window` only when `NODE_ENV !== 'production'` or `?debug`), checking reversibility and hash deep links. Run it with `reducedMotion: 'reduce'` too.

## Out of scope

What the scene does with progress (07+), chapter content.

## Definition of done

Foundations §9.
