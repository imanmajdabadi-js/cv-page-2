import { experienceStore } from './store';

/** Normalizes a client coordinate to -1..1 (clamped). */
export function normalizePointer(clientX: number, clientY: number, w: number, h: number) {
  const c = (v: number) => Math.max(-1, Math.min(1, v));
  return { x: c((clientX / (w || 1)) * 2 - 1), y: c((clientY / (h || 1)) * 2 - 1) };
}

/** Tracks the fine pointer into the store (rAF-throttled). Returns a cleanup. 0,0 on coarse pointers. */
export function startPointerTracking(): () => void {
  const mq = window.matchMedia('(pointer: fine)');
  let raf = 0;
  let last = { x: 0, y: 0 };

  const flush = () => {
    raf = 0;
    experienceStore.getState().set({ pointer: last });
  };
  const onMove = (e: PointerEvent) => {
    last = normalizePointer(e.clientX, e.clientY, window.innerWidth, window.innerHeight);
    if (!raf) raf = requestAnimationFrame(flush);
  };
  const sync = () => {
    window.removeEventListener('pointermove', onMove);
    if (mq.matches) {
      window.addEventListener('pointermove', onMove, { passive: true });
    } else {
      last = { x: 0, y: 0 };
      experienceStore.getState().set({ pointer: last });
    }
  };
  sync();
  mq.addEventListener('change', sync);
  return () => {
    mq.removeEventListener('change', sync);
    window.removeEventListener('pointermove', onMove);
    if (raf) cancelAnimationFrame(raf);
  };
}
