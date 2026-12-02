'use client';

import { useSyncExternalStore } from 'react';

/**
 * Tiny bridge between the DOM stage (`OrbitStage`, which owns the data and the buttons) and the
 * in-canvas `SceneExtras` (which has no props). The stage publishes the node list; the scene
 * publishes whether 3D nodes are being drawn, and writes the screen position of every button.
 */

export interface OrbitNodeData {
  id: string;
  company: string;
  logoSrc: string;
}

export interface OrbitBridge {
  nodes: readonly OrbitNodeData[];
  /** true while SceneExtras is mounted and drawing 3D nodes. */
  rendered3d: boolean;
}

let state: OrbitBridge = { nodes: [], rendered3d: false };
const listeners = new Set<() => void>();

/** Mutable DOM handles. Written by the stage, read per frame by the scene. Never React state. */
export const orbitDom = {
  buttons: new Map<string, HTMLElement>(),
  core: null as HTMLElement | null,
  /** The visible-area box (stage) used to convert viewport pixels to stage-local pixels. */
  stage: null as HTMLElement | null,
};

function emit() {
  listeners.forEach((l) => l());
}

export function setOrbitNodes(nodes: readonly OrbitNodeData[]) {
  state = { ...state, nodes };
  emit();
}

export function setOrbitRendered3d(rendered3d: boolean) {
  if (state.rendered3d === rendered3d) return;
  state = { ...state, rendered3d };
  emit();
}

export const getOrbitBridge = () => state;
const serverSnapshot: OrbitBridge = { nodes: [], rendered3d: false };

export function useOrbitBridge(): OrbitBridge {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => serverSnapshot,
  );
}
