import type { Ref } from 'react';

const COLS = 24;
const ROWS = 16;
const CELL = 50;
const W = COLS * CELL;
const H = ROWS * CELL;

/** Deterministic flowing curves (no randomness: identical on server and client). */
const FLOWS = Array.from({ length: 15 }, (_, i) => {
  const y = 30 + i * 52;
  const a = 26 + (i % 5) * 11;
  const k = i % 2 === 0 ? 1 : -1;
  return `M0 ${y} C ${W * 0.25} ${y - a * k}, ${W * 0.4} ${y + a * 1.6 * k}, ${W * 0.55} ${y} S ${W * 0.85} ${y - a * 1.2 * k}, ${W} ${y + a * 0.4 * k}`;
});

interface Props {
  gridRef: Ref<SVGGElement>;
  flowRef: Ref<SVGGElement>;
}

/** Decorative "code grid": rigid orthogonal lines (law) that give way to flowing curves (code). */
export function CodeGrid({ gridRef, flowRef }: Props) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className="text-accent pointer-events-none absolute inset-0 h-full w-full"
    >
      <g ref={gridRef} stroke="currentColor" strokeWidth="1" fill="none" style={{ opacity: 0.16 }}>
        {Array.from({ length: COLS + 1 }, (_, i) => (
          <line key={`v${i}`} x1={i * CELL} y1={0} x2={i * CELL} y2={H} />
        ))}
        {Array.from({ length: ROWS + 1 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={i * CELL} x2={W} y2={i * CELL} />
        ))}
      </g>
      <g
        ref={flowRef}
        stroke="currentColor"
        strokeWidth="1"
        fill="none"
        className="text-accent-2"
        style={{ opacity: 0 }}
      >
        {FLOWS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}
