'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { SmartImage, type MediaMap } from '@/components/SmartImage';
import type { Project } from '@/content/types';
import { useDirection } from '@/lib/rtl';

const SWIPE_PX = 40;

function Gallery({
  project,
  media,
  showAll,
}: {
  project: Project;
  media: MediaMap;
  /** No-JS rendering: every screenshot, no controls. */
  showAll: boolean;
}) {
  const t = useTranslations();
  const { sign } = useDirection();
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);
  const shots = project.screenshots.filter((id) => media[id]);
  const total = shots.length;
  if (total === 0) return null;

  if (showAll) {
    return (
      <div className="grid gap-3">
        {shots.map((id) => (
          <SmartImage
            key={id}
            mediaId={id}
            media={media}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="border-line h-auto w-full rounded-lg border"
          />
        ))}
      </div>
    );
  }

  const go = (delta: number) => setIndex((i) => (i + delta + total) % total);
  const onKeyDown = (e: KeyboardEvent) => {
    if (total < 2) return;
    if (e.key === 'ArrowRight') go(sign);
    else if (e.key === 'ArrowLeft') go(-sign);
  };
  const onPointerDown = (e: PointerEvent) => {
    start.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (start.current === null || total < 2) return;
    const dx = e.clientX - start.current;
    start.current = null;
    // Swiping toward the inline-start reveals the next screenshot.
    if (Math.abs(dx) > SWIPE_PX) go(dx * sign < 0 ? 1 : -1);
  };

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={t('projects.gallery')}
      onKeyDown={onKeyDown}
      className="grid gap-2"
    >
      <div
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
        className="touch-pan-y select-none"
      >
        <SmartImage
          mediaId={shots[index]!}
          media={media}
          sizes="(min-width: 768px) 60vw, 100vw"
          className="border-line h-auto w-full rounded-lg border"
        />
      </div>
      {total > 1 && (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={t('projects.prevScreenshot')}
            className="border-line rounded-full border px-4 py-2"
          >
            <span aria-hidden="true" className="inline-block rtl:rotate-180">
              ‹
            </span>
          </button>
          <p aria-live="polite" className="text-muted text-sm">
            {t('projects.screenshotCount', { current: index + 1, total })}
          </p>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={t('projects.nextScreenshot')}
            className="border-line rounded-full border px-4 py-2"
          >
            <span aria-hidden="true" className="inline-block rtl:rotate-180">
              ›
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

export function TechTags({ tech }: { tech: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {tech.map((item) => (
        <li
          key={item}
          className="border-line text-muted rounded-full border px-3 py-1 text-xs break-words"
        >
          <bdi>{item}</bdi>
        </li>
      ))}
    </ul>
  );
}

function ExternalLink({ href, label }: { href: string; label: string }) {
  const t = useTranslations('projects');
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="border-accent text-accent inline-block rounded-full border px-4 py-2"
    >
      {label}
      <span className="sr-only"> {t('opensInNewTab')}</span>
    </a>
  );
}

/**
 * The full inspection content of a project: screenshots, then problem, solution, role, tech
 * stack, architecture notes and links. Used inside the dialog, and inline (`inline`) in the
 * server-rendered HTML so the details exist without JavaScript.
 */
export function ProjectBody({
  project,
  media,
  inline = false,
}: {
  project: Project;
  media: MediaMap;
  inline?: boolean;
}) {
  const t = useTranslations();
  return (
    <div className="grid gap-5">
      <Gallery project={project} media={media} showAll={inline} />
      <p className="text-muted break-words">{project.tagline}</p>
      <dl className="grid gap-4">
        <div>
          <dt className="font-display text-text mb-1">{t('common.problem')}</dt>
          <dd className="text-muted break-words">{project.problem}</dd>
        </div>
        <div>
          <dt className="font-display text-text mb-1">{t('common.solution')}</dt>
          <dd className="text-muted break-words">{project.solution}</dd>
        </div>
        <div>
          <dt className="font-display text-text mb-1">{t('common.role')}</dt>
          <dd className="text-muted break-words">{project.role}</dd>
        </div>
        <div>
          <dt className="font-display text-text mb-1">{t('projects.year')}</dt>
          <dd className="text-muted break-words">{project.year}</dd>
        </div>
      </dl>
      <div>
        <p className="font-display text-text mb-2">{t('common.techStack')}</p>
        <TechTags tech={project.tech} />
      </div>
      <div>
        <p className="font-display text-text mb-2">{t('common.architecture')}</p>
        <ul className="text-muted list-disc ps-5 break-words">
          {project.architecture.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
      {(project.demoUrl || project.repoUrl) && (
        <div className="flex flex-wrap gap-3">
          {project.demoUrl && <ExternalLink href={project.demoUrl} label={t('common.liveDemo')} />}
          {project.repoUrl && (
            <ExternalLink href={project.repoUrl} label={t('common.repository')} />
          )}
        </div>
      )}
    </div>
  );
}
