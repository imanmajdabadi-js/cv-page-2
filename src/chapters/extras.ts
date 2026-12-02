import { lazy, type ComponentType } from 'react';
import type { ChapterId } from './types';

/**
 * Lazy in-canvas extras per chapter (client). Mounted by the Experience only while the chapter is
 * within ±1 of `activeChapter`. A chapter task adds its own entry once it has a `SceneExtras.tsx`:
 *
 *   orbit: lazy(() => import('./06-orbit/SceneExtras')),
 *
 * (`React.lazy` from 'react'.) Entries must be client components that render R3F children.
 */
export const sceneExtras: Partial<Record<ChapterId, ComponentType>> = {
  bootcamp: lazy(() => import('./05-bootcamp/SceneExtras')),
  orbit: lazy(() => import('./06-orbit/SceneExtras')),
  projects: lazy(() => import('./07-projects/SceneExtras')),
  layers: lazy(() => import('./08-layers/SceneExtras')),
  connection: lazy(() => import('./10-connection/SceneExtras')),
};
