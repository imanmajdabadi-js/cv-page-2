'use client';

import type { ReactElement } from 'react';
import { chapters } from '@/chapters/registry';
import type { MotifStateId } from '@/chapters/types';
import { useExperience } from '@/experience/store';

/* Simple SVG poster of each motif state, drawn in a 200×200 box with theme tokens. */

const C = 100;
const poly = (n: number, r: number, rot = -Math.PI / 2) =>
  Array.from({ length: n }, (_, i) => {
    const a = rot + (i / n) * Math.PI * 2;
    return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
  });
const pts = (p: readonly (readonly [number, number])[]) => p.map((q) => q.join(',')).join(' ');
const sunflower = (n: number, spread: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996;
    const r = Math.sqrt((i + 0.5) / n) * spread;
    return [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
  });

const dots = (p: readonly (readonly [number, number])[], r = 1.6): ReactElement[] =>
  p.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill="var(--accent-2)" />);

function lines(
  p: readonly (readonly [number, number])[],
  q: readonly (readonly [number, number])[],
) {
  return p.map((a, i) => {
    const b = q[i % q.length]!;
    return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
  });
}

const drawings: Record<MotifStateId, () => ReactElement> = {
  seed: () => {
    const o = poly(6, 52);
    const i = poly(6, 26);
    return (
      <>
        <polygon points={pts(o)} fill="none" />
        <polygon points={pts(i)} fill="none" />
        {lines(o, i)}
        {dots(o)}
      </>
    );
  },
  structure: () => {
    const o = poly(8, 64);
    const i = poly(8, 30, -Math.PI / 2 + Math.PI / 8);
    return (
      <>
        <polygon points={pts(o)} fill="none" />
        {lines(o, i)}
        {lines(i, o.slice(1).concat(o.slice(0, 1)))}
        {dots(o)}
      </>
    );
  },
  unfold: () => {
    const o = poly(12, 88);
    const i = poly(12, 20);
    return (
      <>
        {lines(i, o)}
        {dots(o)}
      </>
    );
  },
  grid: () => {
    const g = [30, 65, 100, 135, 170];
    return (
      <>
        {g.map((v) => (
          <line key={`h${v}`} x1={30} y1={v} x2={170} y2={v} />
        ))}
        {g.map((v) => (
          <line key={`v${v}`} x1={v} y1={30} x2={v} y2={170} />
        ))}
        {dots(g.flatMap((x) => g.map((y) => [x, y] as const)))}
      </>
    );
  },
  network: () => {
    const p = sunflower(14, 75);
    return (
      <>
        {lines(p, p.slice(3).concat(p.slice(0, 3)))}
        {dots(p, 2.2)}
      </>
    );
  },
  converge: () => {
    const o = poly(10, 90);
    return (
      <>
        {o.map(([x, y], i) => (
          <path
            key={i}
            d={`M${x},${y} Q${C + (y - C) * 0.4},${C - (x - C) * 0.4} ${C},${C}`}
            fill="none"
          />
        ))}
        <circle cx={C} cy={C} r={7} fill="var(--accent)" />
      </>
    );
  },
  ring: () => (
    <>
      <ellipse cx={C} cy={C} rx={78} ry={26} transform={`rotate(-20 ${C} ${C})`} fill="none" />
      {dots(
        Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          const x = Math.cos(a) * 78;
          const y = Math.sin(a) * 26;
          const r = (-20 * Math.PI) / 180;
          return [
            C + x * Math.cos(r) - y * Math.sin(r),
            C + x * Math.sin(r) + y * Math.cos(r),
          ] as const;
        }),
      )}
    </>
  ),
  constellation: () => {
    const p = sunflower(18, 88);
    return (
      <>
        {lines(p.slice(0, 6), p.slice(6, 12))}
        {dots(p, 2)}
      </>
    );
  },
  stack: () => (
    <>
      {Array.from({ length: 7 }, (_, i) => {
        const y = 42 + i * 18;
        return (
          <polygon key={i} points={`40,${y} 120,${y - 10} 160,${y} 80,${y + 10}`} fill="none" />
        );
      })}
    </>
  ),
  calm: () => <>{dots(sunflower(8, 70), 1.2)}</>,
  resolved: () => (
    <>
      {[84, 58, 32].map((r, i) => (
        <polygon key={r} points={pts(poly(6, r, i % 2 ? 0 : -Math.PI / 2))} fill="none" />
      ))}
      {lines(poly(6, 84), poly(6, 32))}
      <circle cx={C} cy={C} r={4} fill="var(--accent)" />
    </>
  ),
};

/** Motif state shown for a chapter: where its last keyframe ends up. */
const stateByChapter = Object.fromEntries(
  chapters.map((c) => [c.id, c.keyframes[c.keyframes.length - 1]!.motif.to]),
) as Record<string, MotifStateId>;

const STATES = Object.keys(drawings) as MotifStateId[];

/** Fixed full-viewport poster used when WebGL is unavailable. Decorative: aria-hidden. */
export function StaticFallback() {
  const active = useExperience((s) => s.activeChapter);
  const current = stateByChapter[active];
  return (
    <div
      aria-hidden="true"
      data-scene="fallback"
      className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center"
      style={{
        background:
          'radial-gradient(120% 90% at 50% 20%, color-mix(in srgb, var(--accent) 14%, var(--bg)) 0%, var(--bg) 60%, var(--surface-2) 100%)',
      }}
    >
      <svg
        viewBox="0 0 200 200"
        className="h-[min(70vmin,40rem)] w-[min(70vmin,40rem)]"
        stroke="var(--accent)"
        strokeWidth={0.6}
        strokeOpacity={0.6}
      >
        {STATES.map((state) => (
          <g
            key={state}
            style={{ opacity: state === current ? 1 : 0, transition: 'opacity 200ms linear' }}
          >
            {drawings[state]()}
          </g>
        ))}
      </svg>
    </div>
  );
}
