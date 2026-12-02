import type Lenis from 'lenis';
import { experienceStore, type ChapterId } from './store';

/* ---------- Pure progress math ---------- */

/**
 * Scroll range of a chapter section, in absolute scrollY.
 * Rule (single, documented): start = section top reaches viewport top ('top top').
 * end = section bottom reaches viewport bottom ('bottom bottom'); if the section is
 * shorter than the viewport that range would be negative, so use 'bottom top'
 * (section bottom reaches viewport top) instead.
 */
export function chapterRange(top: number, height: number, viewportH: number) {
  const start = top;
  const end = height > viewportH ? top + height - viewportH : top + height;
  return { start, end };
}

export function rangeProgress(scrollY: number, start: number, end: number): number {
  if (end <= start) return scrollY >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (scrollY - start) / (end - start)));
}

/** Absolute scrollY of a point (offset 0..1) inside a chapter. */
export function chapterScrollY(top: number, height: number, viewportH: number, offset = 0): number {
  const { start, end } = chapterRange(top, height, viewportH);
  return start + (end - start) * Math.min(1, Math.max(0, offset));
}

export interface SectionBox {
  id: ChapterId;
  top: number;
  height: number;
}

/** Chapter whose section contains the viewport center; clamps to first/last. */
export function activeChapterAt(
  scrollY: number,
  viewportH: number,
  sections: SectionBox[],
): ChapterId | null {
  if (!sections.length) return null;
  const center = scrollY + viewportH / 2;
  const first = sections[0]!;
  const last = sections[sections.length - 1]!;
  for (const s of sections) if (center >= s.top && center < s.top + s.height) return s.id;
  return center < first.top ? first.id : last.id;
}

/* ---------- Programmatic scroll ---------- */

let lenisInstance: Lenis | null = null;
let refreshFn: (() => void) | null = null;

export function setLenis(l: Lenis | null) {
  lenisInstance = l;
}
export function getLenis() {
  return lenisInstance;
}
export function setRefreshHandler(fn: (() => void) | null) {
  refreshFn = fn;
}
/** Call when a chapter's layout changed (content swap, image load, ...). */
export function refreshScroll() {
  refreshFn?.();
}

function sectionFor(id: ChapterId): HTMLElement | null {
  return document.querySelector<HTMLElement>(`section[data-chapter="${id}"]`);
}

function absoluteTop(el: HTMLElement) {
  return el.getBoundingClientRect().top + window.scrollY;
}

function targetY(el: HTMLElement, offset: number) {
  return chapterScrollY(absoluteTop(el), el.offsetHeight, window.innerHeight, offset);
}

export function scrollToY(y: number, opts: { duration?: number; immediate?: boolean } = {}) {
  const reduced = experienceStore.getState().reducedMotion;
  if (lenisInstance && !reduced) {
    lenisInstance.scrollTo(y, {
      duration: opts.duration ?? 0.8,
      immediate: opts.immediate ?? false,
    });
  } else {
    window.scrollTo({ top: y, behavior: opts.immediate || reduced ? 'auto' : 'smooth' });
  }
}

function focusHeading(el: HTMLElement) {
  const labelledBy = el.getAttribute('aria-labelledby')?.split(/\s+/)[0];
  const heading =
    (labelledBy ? document.getElementById(labelledBy) : null) ??
    el.querySelector<HTMLElement>('h1, h2');
  if (!heading) return;
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
}

export function scrollToChapter(
  id: ChapterId,
  opts: { offset?: number; duration?: number } = {},
): void {
  const el = sectionFor(id);
  if (!el) return;
  scrollToY(targetY(el, opts.offset ?? 0), { duration: opts.duration });
  focusHeading(el);
}

/** Scroll to a 0..1 point of the whole page. */
export function scrollToProgress(p: number, opts: { duration?: number } = {}): void {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scrollToY(Math.min(1, Math.max(0, p)) * Math.max(0, max), opts);
}

/** Instant jump to a chapter (used for hash deep links). */
export function jumpToChapter(id: ChapterId, offset = 0) {
  const el = sectionFor(id);
  if (!el) return;
  scrollToY(targetY(el, offset), { immediate: true });
}
