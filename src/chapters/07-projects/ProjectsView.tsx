'use client';

import { useTranslations } from 'next-intl';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Dialog } from '@/components/Dialog';
import { SmartImage, toMediaMap } from '@/components/SmartImage';
import type { MediaAsset, Project } from '@/content/types';
import { useTier } from '@/experience/hooks';
import { refreshScroll } from '@/experience/scroll';
import { experienceStore, useExperience } from '@/experience/store';
import { useDirection } from '@/lib/rtl';
import { registerFocusPose } from '@/scene/timeline';
import { definition } from './definition';
import { ProjectBody, TechTags } from './ProjectBody';
import {
  activeIndex,
  focusPoseFor,
  parseProjectParam,
  slotProgress,
  stackTransform,
  withProjectParam,
} from './slots';
import { projectsBridge, type PanelItem } from './store';

const noopSubscribe = () => () => {};
/** false during SSR and the hydration pass, true afterwards. */
const useHydrated = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

function writeUrl(id: string | null) {
  const next = withProjectParam(window.location.href, id);
  if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(window.history.state, '', next);
  }
}

/** Index of the project nearest the focal slot; re-renders only when it changes. */
function useActiveProject(count: number, enabled: boolean): number {
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const sync = () =>
      setActive(activeIndex(experienceStore.getState().chapterProgress.projects, count));
    sync();
    return experienceStore.subscribe(sync);
  }, [count, enabled]);
  return Math.min(active, Math.max(0, count - 1));
}

interface ArticleProps {
  project: Project;
  index: number;
  media: MediaAsset[];
  mediaMap: ReturnType<typeof toMediaMap>;
  variant: 'rail' | 'stack';
  active: boolean;
  hydrated: boolean;
  onOpen: (id: string) => void;
  register: (id: string, el: HTMLButtonElement | null) => void;
}

function ProjectArticle({
  project,
  index,
  mediaMap,
  variant,
  active,
  hydrated,
  onOpen,
  register,
}: ArticleProps) {
  const t = useTranslations('common');
  const headingId = `project-${project.id}-title`;
  const rail = variant === 'rail';
  const firstShot = project.screenshots.find((id) => mediaMap[id]);
  // Inactive rail rows collapse to the name; their text stays in the DOM for assistive tech.
  const quiet = rail && !active;
  return (
    <article
      aria-labelledby={headingId}
      data-project={project.id}
      data-active={rail ? String(active) : undefined}
      data-stack-index={rail ? undefined : index}
      className={
        rail
          ? 'group border-line data-[active=true]:border-accent border-s-2 ps-4 transition-colors'
          : 'bg-surface/85 border-line grid gap-3 rounded-2xl border p-4 shadow-lg backdrop-blur [transform-style:preserve-3d] md:p-6'
      }
    >
      {!rail && firstShot && (
        <SmartImage
          mediaId={firstShot}
          media={mediaMap}
          sizes="(min-width: 768px) 40rem, 90vw"
          className="border-line h-auto w-full rounded-lg border"
        />
      )}
      <h3
        id={headingId}
        className={`font-display break-words ${rail ? (active ? 'text-xl' : 'text-muted text-base') : 'text-xl'}`}
      >
        <bdi>{project.name}</bdi>
      </h3>
      <div className={quiet ? 'sr-only' : 'grid gap-2'}>
        <p className="text-muted break-words">{project.tagline}</p>
        <TechTags tech={project.tech} />
      </div>
      <div
        className={
          quiet ? 'sr-only group-focus-within:not-sr-only group-hover:not-sr-only' : undefined
        }
      >
        <button
          type="button"
          ref={(el) => register(project.id, el)}
          onClick={() => onOpen(project.id)}
          className="border-accent text-accent mt-1 min-h-11 rounded-full border px-4 py-2"
        >
          {t('viewProject')}
          <span className="sr-only">
            : <bdi>{project.name}</bdi>
          </span>
        </button>
      </div>
      {!hydrated && <ProjectBody project={project} media={mediaMap} inline />}
    </article>
  );
}

interface Props {
  projects: Project[];
  media: MediaAsset[];
  /** Server-rendered `<h2>`. */
  heading: ReactNode;
}

/**
 * Chapter 07 DOM layer + inspection dialog.
 *
 * Buttons are listed in a side rail (inline-start) rather than projected over each 3D panel: a
 * rail is robust (no per-frame layout writes, no overlap with moving panels, works with any
 * project count 1-12, keyboard order is the project order). Panels are also clickable in 3D via
 * the same `openProject` handler (see SceneExtras). Low tier / no WebGL: the same articles render
 * as a vertical 2.5D stack of cards. Without JS they are plain inline articles with full details.
 */
export function ProjectsView({ projects, media, heading }: Props) {
  const t = useTranslations('projects');
  const hydrated = useHydrated();
  const tier = useTier();
  const webgl = useExperience((s) => s.webgl);
  const reducedMotion = useExperience((s) => s.reducedMotion);
  const { sign } = useDirection();
  const mediaMap = useMemo(() => toMediaMap(media), [media]);
  const ids = useMemo(() => projects.map((p) => p.id), [projects]);
  const use3d = hydrated && webgl && tier !== 'low';
  const variant = use3d ? 'rail' : 'stack';
  const active = useActiveProject(projects.length, use3d);

  const [currentId, setCurrentId] = useState<string | null>(null);
  const currentRef = useRef<string | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const register = useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) buttons.current.set(id, el);
    else buttons.current.delete(id);
  }, []);

  const show = useCallback(
    (id: string | null) => {
      currentRef.current = id;
      setCurrentId(id);
      writeUrl(id);
      const store = experienceStore.getState();
      if (id && use3d) store.set({ focus: { chapter: 'projects', id } });
      else if (store.focus?.chapter === 'projects') store.set({ focus: null });
    },
    [use3d],
  );

  const open = useCallback(
    (id: string) => {
      // Focus the project's button first so the dialog returns focus to it (Safari does not
      // focus buttons on click, and 3D clicks have no focusable trigger).
      const btn = buttons.current.get(id);
      if (btn && document.activeElement !== btn) btn.focus({ preventScroll: true });
      show(id);
    },
    [show],
  );
  const close = useCallback(() => {
    if (currentRef.current !== null) show(null);
  }, [show]);

  // Camera pose that frames each panel head-on (used while a project is focused).
  useEffect(() => {
    const offs = projects.map((p, i) => {
      const pose = focusPoseFor(i, projects.length, sign);
      return registerFocusPose('projects', p.id, pose);
    });
    return () => offs.forEach((off) => off());
  }, [projects, sign]);

  // Publish typed props + the open handler to the canvas.
  useEffect(() => {
    const items: PanelItem[] = projects.map((p) => {
      const shot = p.screenshots.find((id) => mediaMap[id]);
      return { id: p.id, name: p.name, src: shot ? mediaMap[shot]!.src : null };
    });
    projectsBridge.setState({ items, open });
    return () => projectsBridge.setState({ items: [], open: () => {} });
  }, [projects, mediaMap, open]);

  // Deep link: ?project=<id> opens on load.
  useEffect(() => {
    const id = parseProjectParam(window.location.search, ids);
    if (!id) return;
    // Land on the project's own slot so the panel is in its active state behind the dialog.
    const section = document.getElementById('projects');
    if (section) {
      const top = section.getBoundingClientRect().top + window.scrollY;
      // Not offsetHeight: before hydration the section renders as the (taller) stack.
      const travel = (definition.length - 1) * window.innerHeight;
      const slot = slotProgress(ids.indexOf(id), ids.length);
      window.scrollTo({ top: top + travel * slot, behavior: 'instant' });
    }
    const raf = requestAnimationFrame(() => open(id));
    return () => cancelAnimationFrame(raf);
    // Only on first mount: later opens are user driven.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The SSR stack and the 3D rail differ in height: re-measure scroll triggers after the swap.
  useEffect(() => {
    const raf = requestAnimationFrame(() => refreshScroll());
    return () => cancelAnimationFrame(raf);
  }, [variant]);

  // Rewrite when the tier changes under an open dialog so focus matches the layout.
  useEffect(() => {
    if (currentRef.current) show(currentRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [use3d]);

  // 2.5D stack: scroll-driven transforms written straight to the DOM (no React renders).
  const stackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = stackRef.current;
    if (!root || variant !== 'stack' || reducedMotion) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-stack-index]'));
    const update = () => {
      const vh = window.innerHeight || 1;
      for (const el of cards) {
        const r = el.getBoundingClientRect();
        const offset = (r.top + r.height / 2 - vh / 2) / vh;
        const tr = stackTransform(offset, Number(el.dataset.stackIndex), sign);
        el.style.transform = `translate3d(${tr.tx}px, 0, ${tr.tz}px) rotateY(${tr.rotY}deg) scale(${tr.scale})`;
      }
    };
    update();
    const unsub = experienceStore.subscribe(update);
    window.addEventListener('resize', update);
    return () => {
      unsub();
      window.removeEventListener('resize', update);
      for (const el of cards) el.style.transform = '';
    };
  }, [variant, reducedMotion, sign, projects]);

  const current = projects.find((p) => p.id === currentId) ?? null;
  const currentIndex = current ? projects.indexOf(current) : -1;
  const step = (delta: number) => {
    const next = projects[(currentIndex + delta + projects.length) % projects.length];
    if (next) show(next.id);
  };

  const articles = projects.map((project, index) => (
    <li key={project.id}>
      <ProjectArticle
        project={project}
        index={index}
        media={media}
        mediaMap={mediaMap}
        variant={variant}
        active={index === active}
        hydrated={hydrated}
        onOpen={open}
        register={register}
      />
    </li>
  ));

  return (
    <>
      {/* One wrapper for both variants so the heading element survives the post-hydration swap. */}
      <div
        className={
          use3d
            ? 'sticky top-0 flex h-svh flex-col justify-center gap-6 px-6 pt-20 pb-10 md:px-12'
            : 'px-6 py-24 md:px-12'
        }
      >
        {heading}
        {use3d ? (
          <ol
            aria-label={t('listLabel')}
            data-ready={hydrated}
            className="grid max-h-[calc(100svh-12rem)] w-full max-w-sm gap-3 overflow-y-auto overscroll-contain py-1"
            data-lenis-prevent
          >
            {articles}
          </ol>
        ) : (
          <div ref={stackRef} className="mt-8 [perspective:900px]">
            <ol
              aria-label={t('listLabel')}
              data-ready={hydrated}
              className="mx-auto grid max-w-2xl gap-8"
            >
              {articles}
            </ol>
          </div>
        )}
      </div>
      <Dialog
        open={current !== null}
        onClose={close}
        title={current?.name ?? ''}
        className="bg-surface text-text border-line m-auto h-svh max-h-svh w-svw max-w-none overflow-auto border p-4 backdrop:bg-black/70 md:h-auto md:max-h-[90svh] md:w-[min(94vw,56rem)] md:rounded-2xl md:p-6"
      >
        {current && (
          <>
            <ProjectBody key={current.id} project={current} media={mediaMap} />
            {projects.length > 1 && (
              <div className="border-line mt-6 flex justify-between gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  className="border-line rounded-full border px-4 py-2"
                >
                  {t('prevProject')}
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  className="border-line rounded-full border px-4 py-2"
                >
                  {t('nextProject')}
                </button>
              </div>
            )}
          </>
        )}
      </Dialog>
    </>
  );
}
