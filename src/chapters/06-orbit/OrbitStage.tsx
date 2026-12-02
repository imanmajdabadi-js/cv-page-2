'use client';

import { useTranslations } from 'next-intl';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useTier } from '@/experience/hooks';
import { scrollToChapter } from '@/experience/scroll';
import { experienceStore, useExperience } from '@/experience/store';
import {
  activeIndexFromProgress,
  ellipsePoint,
  emphasis,
  keyToRovingAction,
  nodeAngle,
  nodeProgress,
  rovingReducer,
  stageOpacity,
} from './math';
import { orbitDom, setOrbitNodes, useOrbitBridge, type OrbitNodeData } from './orbitStore';
import { BUTTON_PX, placeElement } from './place';

export interface StageEntry {
  id: string;
  company: string;
  role: string;
  range: string;
  /** Machine-readable <time> value; null while dates are still TODO placeholders. */
  dateTime: string | null;
  summary: string;
  achievements: string[];
  logoSrc: string;
  /** Server-rendered <SmartImage> (alt text from media.yaml). */
  logo: ReactNode;
}

interface Props {
  entries: StageEntry[];
  /** Portrait + name, server-rendered; centered on the projected core. */
  core: ReactNode;
  /** Full <article> list for SEO / no-JS. Hidden once the client has taken over. */
  articles: ReactNode;
}

const noopSubscribe = () => () => {};
const FOCUS_MS = 900; // 0.6 s scroll + margin: the whole move stays <= 0.8 s of motion
const SCROLL_DURATION = 0.6;

export function OrbitStage({ entries, core, articles }: Props) {
  const t = useTranslations('orbit');
  const n = entries.length;
  const dir = useExperience((s) => s.dir);
  const webgl = useExperience((s) => s.webgl);
  const tier = useTier();
  const bridge = useOrbitBridge();
  const mode = bridge.rendered3d && webgl && tier !== 'low' ? '3d' : 'flat';

  const enhanced = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  ); // false until hydrated
  const [active, setActive] = useState(() =>
    activeIndexFromProgress(experienceStore.getState().chapterProgress.orbit, n),
  );
  const [target, setTarget] = useState<number | null>(null);
  const [announce, setAnnounce] = useState('');

  const stageRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);
  const ellipseRef = useRef<SVGEllipseElement>(null);
  const items = useRef<Array<HTMLLIElement | null>>([]);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const timer = useRef<number | null>(null);

  const shown = target ?? active; // the entry the panel shows and the roving stop

  /* Publish node data + DOM handles to the scene. */
  useEffect(() => {
    const nodes: OrbitNodeData[] = entries.map((e) => ({
      id: e.id,
      company: e.company,
      logoSrc: e.logoSrc,
    }));
    setOrbitNodes(nodes);
    orbitDom.stage = stageRef.current;
    orbitDom.core = coreRef.current;
    entries.forEach((e, i) => {
      const el = items.current[i];
      if (el) orbitDom.buttons.set(e.id, el);
    }); // (the li ref callbacks also register, so remounts stay in sync)
    return () => {
      setOrbitNodes([]);
      orbitDom.buttons.clear();
      orbitDom.stage = null;
      orbitDom.core = null;
    };
  }, [entries]);

  /* Scroll -> active index (state changes only when the index changes). */
  useEffect(() => {
    const sync = () => {
      const p = experienceStore.getState().chapterProgress.orbit;
      setActive(activeIndexFromProgress(p, n));
    };
    sync();
    return experienceStore.subscribe(sync);
  }, [n]);

  /* Flat (2.5D) layout: low tier, no WebGL, or before the canvas is ready. */
  useEffect(() => {
    if (mode === '3d') return;
    const stage = stageRef.current;
    if (!stage) return;
    let lastP = -1;
    const layout = () => {
      const s = experienceStore.getState();
      const p = s.chapterProgress.orbit;
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const compact = w < 768;
      const side = s.dir === 'rtl' ? -1 : 1;
      const cx = compact ? w / 2 : w * (0.5 - 0.15 * side);
      const cy = compact ? h * 0.36 : h * 0.52;
      const rx = compact ? Math.min(w * 0.36, 180) : Math.min(w * 0.24, 320);
      const ry = rx * 0.34;
      const vis = stageOpacity(p);
      const ell = ellipseRef.current;
      if (ell) {
        ell.setAttribute('cx', String(cx));
        ell.setAttribute('cy', String(cy));
        ell.setAttribute('rx', String(rx));
        ell.setAttribute('ry', String(ry));
        ell.style.opacity = String(vis);
      }
      for (let i = 0; i < n; i++) {
        const el = items.current[i];
        if (!el) continue;
        const u = nodeAngle(i, p, n, s.dir);
        const pt = ellipsePoint(u);
        const sc = (0.62 + 0.38 * pt.depth) * (1 + 0.25 * emphasis(i, p, n));
        placeElement(
          el,
          cx + rx * pt.x,
          cy + ry * pt.y,
          sc,
          vis * (0.55 + 0.45 * pt.depth),
          pt.depth,
        );
      }
      if (coreRef.current) placeElement(coreRef.current, cx, cy, 1, vis, 0);
    };
    const onState = () => {
      const p = experienceStore.getState().chapterProgress.orbit;
      if (p === lastP) return;
      lastP = p;
      layout();
    };
    layout();
    const unsub = experienceStore.subscribe(onState);
    const ro = new ResizeObserver(layout);
    ro.observe(stage);
    return () => {
      unsub();
      ro.disconnect();
    };
  }, [mode, n, dir]);

  /* Interruptible focus move. */
  const clearMove = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setTarget(null);
    const f = experienceStore.getState().focus;
    if (f?.chapter === 'orbit') experienceStore.getState().set({ focus: null });
  }, []);

  useEffect(() => {
    if (target === null) return;
    const interrupt = () => clearMove();
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchstart', interrupt, { passive: true });
    return () => {
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchstart', interrupt);
    };
  }, [target, clearMove]);

  useEffect(() => clearMove, [clearMove]);

  const select = useCallback(
    (i: number) => {
      const entry = entries[i];
      if (!entry) return;
      if (timer.current !== null) window.clearTimeout(timer.current);
      setTarget(i);
      setAnnounce(t('announce', { role: entry.role, company: entry.company }));
      experienceStore.getState().set({ focus: { chapter: 'orbit', id: entry.id } });
      scrollToChapter('orbit', { offset: nodeProgress(i, n), duration: SCROLL_DURATION });
      // scrollToChapter moves focus to the heading; keep it on the node.
      buttons.current[i]?.focus({ preventScroll: true });
      timer.current = window.setTimeout(clearMove, FOCUS_MS);
    },
    [entries, n, t, clearMove],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLOListElement>) => {
    const action = keyToRovingAction(e.key, dir);
    if (!action) return;
    e.preventDefault();
    const next = rovingReducer({ index: shown, count: n }, action).index;
    if (next === shown) return;
    select(next);
  };

  return (
    <>
      <div
        ref={stageRef}
        data-orbit-stage
        data-mode={mode}
        className="group pointer-events-none absolute inset-0"
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 size-full text-[var(--accent)] opacity-0 group-data-[mode=flat]:opacity-100"
        >
          <ellipse
            ref={ellipseRef}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
        </svg>

        <div
          ref={coreRef}
          aria-hidden="true"
          className="absolute flex flex-col items-center gap-2 text-center"
          style={{ left: 0, top: 0, opacity: 0, visibility: 'hidden' }}
        >
          {core}
        </div>

        <ol
          role="list"
          aria-label={t('listLabel')}
          onKeyDown={onKeyDown}
          className="absolute inset-0 m-0 list-none p-0"
        >
          {entries.map((e, i) => (
            <li
              key={e.id}
              ref={(el) => {
                items.current[i] = el;
                if (el) orbitDom.buttons.set(e.id, el);
              }}
              className="absolute"
              style={{
                left: 0,
                top: 0,
                width: BUTTON_PX,
                height: BUTTON_PX,
                opacity: 0,
                visibility: 'hidden',
              }}
            >
              <button
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                type="button"
                tabIndex={i === shown ? 0 : -1}
                aria-current={i === shown ? 'true' : undefined}
                aria-controls={`orbit-panel-${e.id}`}
                onClick={() => select(i)}
                className="pointer-events-auto block size-full cursor-pointer overflow-hidden rounded-full border border-[var(--line)] bg-[var(--surface)] transition-colors group-data-[mode=3d]:border-transparent group-data-[mode=3d]:bg-transparent hover:border-[var(--accent-2)] aria-[current=true]:border-[var(--accent)] group-data-[mode=3d]:aria-[current=true]:border-transparent"
              >
                <span className="sr-only">
                  <bdi>{e.company}</bdi>
                </span>
                <span className="block size-full opacity-100 group-data-[mode=3d]:opacity-0 [&_img]:size-full [&_img]:object-cover">
                  {e.logo}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div
          className="pointer-events-auto absolute inset-x-4 bottom-4 z-20 grid max-h-[42svh] overflow-y-auto md:inset-x-auto md:end-10 md:top-1/2 md:bottom-auto md:max-h-[70svh] md:w-[min(26rem,36vw)] md:-translate-y-1/2"
          data-orbit-panel
        >
          {entries.map((e, i) => {
            const on = i === shown;
            return (
              <div
                key={e.id}
                id={`orbit-panel-${e.id}`}
                aria-hidden={!on}
                inert={!on}
                className={`col-start-1 row-start-1 rounded-2xl border border-[var(--line)] bg-[color-mix(in_srgb,var(--surface)_88%,transparent)] p-5 backdrop-blur-md transition-opacity duration-300 ${
                  on ? 'opacity-100' : 'pointer-events-none opacity-0'
                }`}
              >
                <p className="text-xs text-[var(--muted)] uppercase">
                  <time dateTime={e.dateTime ?? undefined}>{e.range}</time>
                </p>
                <h3 className="font-display mt-1 text-xl break-words text-[var(--text)]">
                  <bdi>{e.company}</bdi>
                </h3>
                <p className="mt-1 break-words text-[var(--accent-2-ink)]">{e.role}</p>
                <p className="mt-3 break-words text-[var(--muted)]">{e.summary}</p>
                {e.achievements.length > 0 && (
                  <>
                    <p className="mt-4 text-xs text-[var(--muted)] uppercase">
                      {t('achievements')}
                    </p>
                    <ul className="mt-1 list-disc ps-5 text-sm break-words text-[var(--text)]">
                      {e.achievements.map((a, k) => (
                        <li key={k}>{a}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {announce}
        </div>
      </div>

      <div data-orbit-articles hidden={enhanced} className="sr-only">
        {articles}
      </div>
    </>
  );
}
