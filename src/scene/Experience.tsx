'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { initTier, initWebgl } from '@/experience/device';
import { useExperience } from '@/experience/store';
import { StaticFallback } from './StaticFallback';

// three.js lives in these lazy chunks, never in the initial bundle.
const ExperienceCanvas = dynamic(() => import('./ExperienceCanvas'), { ssr: false });
const DebugOverlay = dynamic(() => import('./debug/DebugOverlay'), { ssr: false });

const noopSubscribe = () => () => {};
const readDebug = () => new URLSearchParams(window.location.search).has('debug');

const MAX_IDLE_DELAY_MS = 1500;

/**
 * Persistent WebGL layer: fixed, full viewport, behind the DOM. Mounts after idle (or the first
 * scroll/pointer event, max ~1.5 s) and fades in. Renders `StaticFallback` without WebGL.
 * No preloader and no Suspense fallback: the DOM paints first.
 */
export function Experience() {
  const webgl = useExperience((s) => s.webgl);
  const [mountCanvas, setMountCanvas] = useState(false);
  const [visible, setVisible] = useState(false);
  const [lost, setLost] = useState(false);
  const debug = useSyncExternalStore(noopSubscribe, readDebug, () => false);

  useEffect(() => {
    const ok = initWebgl();
    if (!ok) return;

    let started = false;
    const cleanups: Array<() => void> = [];
    const start = () => {
      if (started) return;
      started = true;
      cleanups.forEach((fn) => fn());
      void initTier().then(() => setMountCanvas(true));
    };
    const opts = { once: true, passive: true } as const;
    window.addEventListener('scroll', start, opts);
    window.addEventListener('pointermove', start, opts);
    window.addEventListener('keydown', start, opts);
    cleanups.push(
      () => window.removeEventListener('scroll', start),
      () => window.removeEventListener('pointermove', start),
      () => window.removeEventListener('keydown', start),
    );
    const timer = window.setTimeout(start, MAX_IDLE_DELAY_MS);
    cleanups.push(() => window.clearTimeout(timer));
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(start, { timeout: MAX_IDLE_DELAY_MS });
      cleanups.push(() => window.cancelIdleCallback(id));
    }
    return () => cleanups.forEach((fn) => fn());
  }, []);

  if (!webgl) {
    return (
      <>
        <StaticFallback />
        {debug && <DebugOverlay />}
      </>
    );
  }

  return (
    <>
      {lost && <StaticFallback />}
      <div
        aria-hidden="true"
        data-scene="canvas"
        className="pointer-events-none fixed inset-0 z-0 opacity-0 transition-opacity duration-700 motion-reduce:duration-0"
        style={visible && !lost ? { opacity: 1 } : undefined}
      >
        {mountCanvas && (
          <ExperienceCanvas
            debug={debug}
            onReady={() => setVisible(true)}
            onContextLost={() => setLost(true)}
            onContextRestored={() => setLost(false)}
          />
        )}
      </div>
      {debug && <DebugOverlay />}
    </>
  );
}

export default Experience;
