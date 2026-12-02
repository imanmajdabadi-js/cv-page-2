import type { ChapterSectionProps } from '../types';
import { definition } from './definition';

/**
 * Chapter 03: the first scroll transformation. Its visible content is the hero stage of chapter
 * 02 (fixed, no hard cut) deconstructing as this chapter scrubs (see `motion.ts`). This section
 * only provides the scroll length and the (visually hidden) heading.
 */
export function Section({ title, hideTitle = true }: ChapterSectionProps) {
  const headingId = `${definition.id}-heading`;
  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={headingId}
      style={{ minHeight: `${definition.length * 100}svh` }}
    >
      <h2 id={headingId} className={hideTitle ? 'sr-only' : undefined}>
        {title}
      </h2>
    </section>
  );
}
