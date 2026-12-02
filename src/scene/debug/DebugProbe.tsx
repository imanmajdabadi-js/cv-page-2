'use client';

import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { debugStats } from './stats';

/** Inside <Canvas>, only mounted with ?debug. Smooths FPS over ~0.5 s. */
export function DebugProbe() {
  const acc = useRef({ t: 0, n: 0 });
  useFrame((_, delta) => {
    const a = acc.current;
    a.t += delta;
    a.n += 1;
    if (a.t >= 0.5) {
      debugStats.fps = a.n / a.t;
      a.t = 0;
      a.n = 0;
    }
  });
  return null;
}
