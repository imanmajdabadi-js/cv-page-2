import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { CHAPTER_IDS, createPatchBatcher, experienceStore, type ChapterId } from './store';
import { startPointerTracking } from './pointer';
import {
  activeChapterAt,
  chapterScrollY,
  jumpToChapter,
  setLenis,
  setRefreshHandler,
  type SectionBox,
} from './scroll';

/**
 * Lenis + GSAP ScrollTrigger engine. Loaded lazily by `ScrollProvider` after hydration so that
 * gsap/lenis stay out of the initial JS bundle (native scroll works without it). Returns cleanup.
 */
export function startScrollEngine(): () => void {
  gsap.registerPlugin(ScrollTrigger);
  const store = experienceStore;
  const cleanups: Array<() => void> = [];

  // Debug handle (never in production unless ?debug).
  if (
    process.env.NODE_ENV !== 'production' ||
    new URLSearchParams(window.location.search).has('debug')
  ) {
    (window as unknown as { __experience?: typeof store }).__experience = store;
    cleanups.push(() => {
      delete (window as unknown as { __experience?: typeof store }).__experience;
    });
  }

  // Reduced motion (live).
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lenis: Lenis | null = null;
  let tickerFn: ((t: number) => void) | null = null;
  let lenisScrollOff: (() => void) | null = null;

  const destroyLenis = () => {
    if (tickerFn) gsap.ticker.remove(tickerFn);
    lenisScrollOff?.();
    lenis?.destroy();
    lenis = tickerFn = lenisScrollOff = null;
    setLenis(null);
  };
  const createLenis = () => {
    lenis = new Lenis({
      autoRaf: false,
      duration: 1.1,
      smoothWheel: true,
      syncTouch: false,
    });
    tickerFn = (t) => lenis?.raf(t * 1000);
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);
    lenisScrollOff = lenis.on('scroll', ScrollTrigger.update);
    setLenis(lenis);
  };
  const syncMotion = () => {
    store.getState().set({ reducedMotion: rm.matches });
    destroyLenis();
    if (!rm.matches) createLenis();
  };
  syncMotion();
  rm.addEventListener('change', syncMotion);
  cleanups.push(() => {
    rm.removeEventListener('change', syncMotion);
    destroyLenis();
  });

  // Batched writes: one `set` per ticker tick.
  const batcher = createPatchBatcher((p) => store.getState().set(p));
  const flush = () => {
    batcher.flush();
  };
  gsap.ticker.add(flush);
  cleanups.push(() => gsap.ticker.remove(flush));

  // Progress triggers.
  let boxes: SectionBox[] = [];
  const triggers: ScrollTrigger[] = [];
  const readBoxes = () => {
    boxes = [];
    for (const id of CHAPTER_IDS) {
      const el = document.querySelector<HTMLElement>(`section[data-chapter="${id}"]`);
      if (!el) continue;
      boxes.push({
        id,
        top: el.getBoundingClientRect().top + window.scrollY,
        height: el.offsetHeight,
      });
    }
  };
  const updateActive = () => {
    const a = activeChapterAt(window.scrollY, window.innerHeight, boxes);
    if (a && a !== store.getState().activeChapter) batcher.queue({ activeChapter: a });
  };
  const build = () => {
    triggers.forEach((t) => t.kill());
    triggers.length = 0;
    readBoxes();
    for (const id of CHAPTER_IDS) {
      const el = document.querySelector<HTMLElement>(`section[data-chapter="${id}"]`);
      if (!el) continue;
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: 'top top',
          // Rule: 'bottom bottom' for sections taller than the viewport, else 'bottom top'.
          end: () => (el.offsetHeight > window.innerHeight ? 'bottom bottom' : 'bottom top'),
          onUpdate: (self) => {
            batcher.queue({
              chapterProgress: { [id]: self.progress } as Record<ChapterId, number>,
            });
            updateActive();
          },
          onRefresh: (self) => {
            batcher.queue({
              chapterProgress: { [id]: self.progress } as Record<ChapterId, number>,
            });
          },
        }),
      );
    }
    const main = document.querySelector('main');
    if (main) {
      triggers.push(
        ScrollTrigger.create({
          trigger: main,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: (self) => batcher.queue({ progress: self.progress }),
          onRefresh: (self) => batcher.queue({ progress: self.progress }),
        }),
      );
    }
    updateActive();
  };
  build();
  cleanups.push(() => triggers.forEach((t) => t.kill()));

  // Refresh handling.
  const doRefresh = () => {
    ScrollTrigger.refresh();
    readBoxes();
    updateActive();
  };
  setRefreshHandler(doRefresh);
  cleanups.push(() => setRefreshHandler(null));
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  // Orientation change / big resize: section heights are in svh, so the document height changes
  // and the browser's clamped scrollY lands in another chapter. Remember where the reader was
  // (chapter + progress, captured on the first resize event, before any scroll clamping) and
  // put them back after the refresh. Small changes (URL-bar collapse) are left alone.
  let anchor: { id: ChapterId; p: number; w: number; h: number } | null = null;
  const lastSize = { w: window.innerWidth, h: window.innerHeight };
  const onResize = () => {
    if (!anchor) {
      const s = store.getState();
      anchor = {
        id: s.activeChapter,
        p: s.chapterProgress[s.activeChapter],
        w: lastSize.w,
        h: lastSize.h,
      };
    }
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const a = anchor;
      anchor = null;
      doRefresh();
      lastSize.w = window.innerWidth;
      lastSize.h = window.innerHeight;
      if (!a) return;
      const big =
        Math.abs(window.innerWidth - a.w) > 100 || Math.abs(window.innerHeight - a.h) > 150;
      const box = boxes.find((b) => b.id === a.id);
      if (!big || !box) return;
      const y = chapterScrollY(box.top, box.height, window.innerHeight, a.p);
      if (lenis) {
        lenis.resize();
        lenis.scrollTo(y, { immediate: true, force: true });
      } else window.scrollTo({ top: y, behavior: 'instant' });
      ScrollTrigger.update();
      // doRefresh() queued the chapter of the clamped position; the anchor wins.
      batcher.queue({ activeChapter: a.id });
    }, 150);
  };
  window.addEventListener('resize', onResize);
  cleanups.push(() => {
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
  });

  // Fonts, then hash deep link (once, no animation).
  let cancelled = false;
  cleanups.push(() => {
    cancelled = true;
  });
  void document.fonts.ready.then(() => {
    if (cancelled) return;
    doRefresh();
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash && (CHAPTER_IDS as readonly string[]).includes(hash)) {
      jumpToChapter(hash as ChapterId);
      lenis?.resize();
      ScrollTrigger.update();
    }
  });

  // Pointer.
  cleanups.push(startPointerTracking());

  return () => cleanups.reverse().forEach((fn) => fn());
}
