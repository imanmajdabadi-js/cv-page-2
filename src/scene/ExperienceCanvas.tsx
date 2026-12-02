'use client';

import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect, useRef, useState } from 'react';
import { CHAPTER_IDS } from '@/chapters/types';
import { sceneExtras } from '@/chapters/extras';
import { dprForTier, stepDownTier } from '@/experience/device';
import { useTier } from '@/experience/hooks';
import { experienceStore, useExperience } from '@/experience/store';
import { Atmosphere } from './Atmosphere';
import { CameraRig } from './CameraRig';
import { DebugProbe } from './debug/DebugProbe';
import { Lighting } from './Lighting';
import { Motif } from './motif/Motif';

/** Active and ±1 neighbouring chapters' SceneExtras. */
function ActiveExtras() {
  const active = useExperience((s) => s.activeChapter);
  const i = CHAPTER_IDS.indexOf(active);
  return (
    <>
      {CHAPTER_IDS.slice(Math.max(0, i - 1), i + 2).map((id) => {
        const Extras = sceneExtras[id];
        return Extras ? <Extras key={id} /> : null;
      })}
    </>
  );
}

interface Props {
  debug: boolean;
  onReady: () => void;
  /** WebGL context lost / restored (Experience swaps in the StaticFallback while lost). */
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

/** The R3F canvas and everything inside it. Loaded lazily (ssr: false) by `Experience`. */
export default function ExperienceCanvas({
  debug,
  onReady,
  onContextLost,
  onContextRestored,
}: Props) {
  const tier = useTier();
  const shadows = tier === 'high';
  const [hidden, setHidden] = useState(false);
  const downgraded = useRef(false);

  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  const onDecline = () => {
    if (downgraded.current) return;
    downgraded.current = true;
    const s = experienceStore.getState();
    s.set({ tier: stepDownTier(s.tier) });
  };

  return (
    <Canvas
      dpr={dprForTier(tier)}
      shadows={shadows ? 'soft' : false}
      gl={{ antialias: tier === 'high', powerPreference: 'high-performance', alpha: false }}
      frameloop={hidden ? 'demand' : 'always'}
      camera={{ fov: 45, near: 0.1, far: 120, position: [0, 0.3, 6] }}
      onCreated={({ gl }) => {
        const el = gl.domElement;
        // preventDefault() lets the browser restore the context; three re-initialises on restore.
        el.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          onContextLost?.();
        });
        el.addEventListener('webglcontextrestored', () => onContextRestored?.());
        onReady();
      }}
    >
      <PerformanceMonitor ms={300} iterations={10} bounds={() => [45, 200]} onDecline={onDecline} />
      <Atmosphere />
      <Lighting />
      <CameraRig />
      <Motif />
      <Suspense fallback={null}>
        <ActiveExtras />
      </Suspense>
      {debug && <DebugProbe />}
    </Canvas>
  );
}
