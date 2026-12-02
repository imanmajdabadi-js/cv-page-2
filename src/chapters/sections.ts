import type { ComponentType } from 'react';
import type { ChapterId, ChapterSectionProps } from './types';
import { Section as S01 } from './01-entrance';
import { Section as S02 } from './02-hero';
import { Section as S03 } from './03-transformation';
import { Section as S04 } from './04-law-to-logic';
import { Section as S05 } from './05-bootcamp';
import { Section as S06 } from './06-orbit';
import { Section as S07 } from './07-projects';
import { Section as S08 } from './08-layers';
import { Section as S09 } from './09-human';
import { Section as S10 } from './10-connection';

/**
 * Server-side map of chapter Sections for `[locale]/page.tsx`. Kept apart from `registry.ts` so
 * client code (scene, timeline) can import chapter definitions without bundling Sections.
 * A chapter task that widens its Section props should cast here or update the page call site.
 */
export const chapterSections: Record<ChapterId, ComponentType<ChapterSectionProps>> = {
  entrance: S01,
  hero: S02,
  transformation: S03,
  'law-to-logic': S04,
  bootcamp: S05,
  orbit: S06,
  projects: S07,
  layers: S08,
  human: S09,
  connection: S10,
};
