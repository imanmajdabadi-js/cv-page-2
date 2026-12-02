import type { ReactNode } from 'react';

// Foundations §4.1. Canonical home of the chapter contracts.
export const CHAPTER_IDS = [
  'entrance',
  'hero',
  'transformation',
  'law-to-logic',
  'bootcamp',
  'orbit',
  'projects',
  'layers',
  'human',
  'connection',
] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

export type Vec3 = [number, number, number];

export interface CameraPose {
  position: Vec3;
  target: Vec3;
  fov?: number; // default 45
}

export type MotifStateId =
  | 'seed'
  | 'structure'
  | 'unfold'
  | 'grid'
  | 'network'
  | 'converge'
  | 'ring'
  | 'constellation'
  | 'stack'
  | 'calm'
  | 'resolved';

export interface LightParams {
  key: number;
  rim: number;
  ambient: number;
} // intensity multipliers, 1 = theme default

export interface ChapterKeyframe {
  at: number; // 0..1, local progress inside the chapter
  camera: CameraPose;
  motif: { from: MotifStateId; to: MotifStateId; mix: number }; // mix 0..1
  light?: Partial<LightParams>;
  ease?: 'linear' | 'inOut' | 'out'; // easing from previous keyframe to this one
}

export interface ChapterDefinition {
  id: ChapterId;
  index: number; // 1..10
  length: number; // scroll length in viewport heights (svh), e.g. 1.5
  keyframes: ChapterKeyframe[]; // ≥ 1, sorted by `at`, desktop path
  tabletKeyframes?: ChapterKeyframe[];
  mobileKeyframes?: ChapterKeyframe[];
  mirrorInRtl?: boolean; // default true: negate camera/target x when dir = rtl
}

/**
 * Props every chapter `Section` (server component) receives from `[locale]/page.tsx`.
 * Chapter tasks may widen this per chapter (extra optional/required props for their own
 * content slice), but `title` stays: it is the localized h2 text (`site.chapterTitles[id]`).
 * The stubs only use `title` and `children`.
 */
export interface ChapterSectionProps {
  /** Localized chapter heading (rendered as the section's h2). */
  title: string;
  /** Visually hide the h2 (chapters 01 and 03 are mostly visual). Default false. */
  hideTitle?: boolean;
  /** Extra DOM content rendered inside the sticky wrapper, below the heading. */
  children?: ReactNode;
}
