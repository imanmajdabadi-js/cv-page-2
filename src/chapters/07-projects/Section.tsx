import { getLocale } from 'next-intl/server';
import { getContentProvider } from '@/content/provider';
import type { Locale } from '@/content/provider';
import type { MediaAsset } from '@/content/types';
import type { ChapterSectionProps } from '../types';
import { definition } from './definition';
import { ProjectsView } from './ProjectsView';

/**
 * Chapter 07: the Project Universe. Server component: fetches the projects and the screenshots
 * they reference, and hands typed props to the client view (articles, 2.5D stack, dialog).
 */
export async function Section({ title, hideTitle = false }: ChapterSectionProps) {
  const locale = (await getLocale()) as Locale;
  const cp = getContentProvider();
  const [projects, allMedia] = await Promise.all([cp.getProjects(locale), cp.getMedia(locale)]);
  const used = new Set(projects.flatMap((p) => p.screenshots));
  const media: MediaAsset[] = allMedia.filter((m) => used.has(m.id));
  const headingId = `${definition.id}-heading`;

  return (
    <section
      id={definition.id}
      data-chapter={definition.id}
      aria-labelledby={headingId}
      style={{ minHeight: `${definition.length * 100}svh` }}
    >
      <ProjectsView
        projects={projects}
        media={media}
        heading={
          <h2
            id={headingId}
            className={hideTitle ? 'sr-only' : 'font-display text-4xl break-words md:text-5xl'}
          >
            {title}
          </h2>
        }
      />
    </section>
  );
}
