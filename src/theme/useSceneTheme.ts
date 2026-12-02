'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import {
  SCENE_THEME_DURATION_MS,
  cloneSceneTheme,
  lerpSceneThemeInto,
  sceneThemes,
  type SceneTheme,
} from './sceneTheme';
import { useTheme } from './ThemeProvider';

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * Call inside <Canvas>. Returns a mutable ref that is lerped toward the active theme each frame
 * (~600 ms, instant under reduced motion). Read `ref.current` inside useFrame; never re-create materials.
 */
export function useSceneTheme(): RefObject<SceneTheme> {
  const { theme } = useTheme();
  const current = useRef<SceneTheme>(cloneSceneTheme(sceneThemes[theme]));
  const from = useRef<SceneTheme>(cloneSceneTheme(sceneThemes[theme]));
  const elapsed = useRef(SCENE_THEME_DURATION_MS);
  const target = useRef<SceneTheme>(sceneThemes[theme]);
  const first = useRef(true);

  useEffect(() => {
    target.current = sceneThemes[theme];
    if (first.current) {
      first.current = false;
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    from.current = cloneSceneTheme(current.current);
    elapsed.current = reduced ? SCENE_THEME_DURATION_MS : 0;
    if (reduced) lerpSceneThemeInto(current.current, from.current, target.current, 1);
  }, [theme]);

  useFrame((_, delta) => {
    if (elapsed.current >= SCENE_THEME_DURATION_MS) return;
    elapsed.current = Math.min(SCENE_THEME_DURATION_MS, elapsed.current + delta * 1000);
    lerpSceneThemeInto(
      current.current,
      from.current,
      target.current,
      easeInOut(elapsed.current / SCENE_THEME_DURATION_MS),
    );
  });

  return current;
}
