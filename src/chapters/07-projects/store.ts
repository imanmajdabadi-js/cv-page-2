import { createStore } from 'zustand/vanilla';

/** What the in-canvas panels need to know about a project. */
export interface PanelItem {
  id: string;
  name: string;
  /** Path of the first screenshot (loaded downscaled as the panel texture). */
  src: string | null;
}

interface Bridge {
  items: PanelItem[];
  /** Same handler the DOM "View project" buttons use. */
  open: (id: string) => void;
}

/**
 * The canvas (`SceneExtras`) lives in a different React tree from the section DOM, so the DOM
 * view publishes its typed props here (no YAML or fs in client code) and the canvas reads them.
 */
export const projectsBridge = createStore<Bridge>()(() => ({ items: [], open: () => {} }));
