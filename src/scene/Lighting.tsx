'use client';

import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { AmbientLight, DirectionalLight, SRGBColorSpace } from 'three';
import { useTier } from '@/experience/hooks';
import { experienceStore } from '@/experience/store';
import { useSceneTheme } from '@/theme/useSceneTheme';
import { sampleScene } from './timeline';

const SHIFT_PERIOD_S = 12;
const SHIFT_AMOUNT = 0.05;

/** Ambient + key + rim. Intensities = theme base × keyframe LightParams, read every frame. */
export function Lighting() {
  const theme = useSceneTheme();
  const tier = useTier();
  const ambient = useRef<AmbientLight>(null);
  const key = useRef<DirectionalLight>(null);
  const rim = useRef<DirectionalLight>(null);

  useFrame(({ clock }) => {
    const t = theme.current;
    const state = experienceStore.getState();
    const { light } = sampleScene(state);
    // Slow ambient lighting shift on the key light (±5%, ~12 s); off under reduced motion.
    const s = state.reducedMotion
      ? 0
      : Math.sin((clock.elapsedTime / SHIFT_PERIOD_S) * Math.PI * 2);
    const shift = 1 + SHIFT_AMOUNT * s;

    if (ambient.current) ambient.current.intensity = t.ambient * light.ambient;
    if (key.current) {
      key.current.intensity = t.keyIntensity * light.key * shift;
      // Hue drift: tilt warm/cool by the same ±5%.
      key.current.color.setRGB(
        Math.min(1, t.keyColor[0] * (1 + SHIFT_AMOUNT * s)),
        t.keyColor[1],
        Math.min(1, t.keyColor[2] * (1 - SHIFT_AMOUNT * s)),
        SRGBColorSpace,
      );
      // Soft shadows fade with the theme's `shadows` weight (no shader recompile).
      key.current.shadow.intensity = t.shadows;
    }
    if (rim.current) {
      rim.current.intensity = t.rimIntensity * light.rim;
      rim.current.color.setRGB(t.rimColor[0], t.rimColor[1], t.rimColor[2], SRGBColorSpace);
    }
  });

  return (
    <>
      <ambientLight ref={ambient} intensity={0.25} />
      <directionalLight
        ref={key}
        position={[4, 6, 5]}
        intensity={1.2}
        castShadow={tier === 'high'}
        shadow-mapSize={[1024, 1024]}
        shadow-radius={6}
      />
      <directionalLight ref={rim} position={[-4, 2, -6]} intensity={2} />
    </>
  );
}
