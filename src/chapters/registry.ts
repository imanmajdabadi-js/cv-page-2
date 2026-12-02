import { CHAPTER_IDS, type ChapterDefinition, type ChapterId } from './types';
// Import definitions directly (not the folder index) so the client bundle never pulls in Sections.
import { definition as entrance } from './01-entrance/definition';
import { definition as hero } from './02-hero/definition';
import { definition as transformation } from './03-transformation/definition';
import { definition as law_to_logic } from './04-law-to-logic/definition';
import { definition as bootcamp } from './05-bootcamp/definition';
import { definition as orbit } from './06-orbit/definition';
import { definition as projects } from './07-projects/definition';
import { definition as layers } from './08-layers/definition';
import { definition as human } from './09-human/definition';
import { definition as connection } from './10-connection/definition';

const list: ChapterDefinition[] = [
  entrance,
  hero,
  transformation,
  law_to_logic,
  bootcamp,
  orbit,
  projects,
  layers,
  human,
  connection,
];

/** Chapters in page order (CHAPTER_IDS order). */
export const chapters: ChapterDefinition[] = CHAPTER_IDS.map((id) => {
  const def = list.find((c) => c.id === id);
  if (!def) throw new Error(`Missing chapter definition: ${id}`);
  return def;
});

export function getChapter(id: ChapterId): ChapterDefinition {
  const def = chapters.find((c) => c.id === id);
  if (!def) throw new Error(`Unknown chapter: ${id}`);
  return def;
}
