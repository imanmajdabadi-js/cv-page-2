/**
 * Pure layout maths for chapter 07 (no three.js, no DOM). Every function is a pure function of
 * chapter progress, so scrolling back rewinds exactly (checklist: scrubbed, reversible).
 *
 * World layout: panel 0 sits nearest the camera (z = 0), the last panel deepest (z = -DEPTH).
 * The camera (see definition.ts) flies from z = 8.4 to z = 2.4 across the slot window, so the
 * active panel is always ~6.4 units in front of it. This is independent of the project count.
 */

export const PANEL_W = 3.2;
export const PANEL_H = 2;
/** Total z distance between the first and last panel. */
export const DEPTH = 6;
/** Chapter progress window in which panels take their turn. */
export const WINDOW_START = 0.1;
export const WINDOW_END = 0.9;
/** How far an active panel moves toward the camera. */
export const APPROACH = 2;
export const BASE_YAW_DEG = 20;
export const MAX_HOVER_TILT_DEG = 6;
/** Panels sit around this x (inline-end side, leaving the rail free), spread ± SPREAD. */
const CENTER_X = 1.7;
const SPREAD = 1.3;
const ACTIVE_SCALE = 0.14;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const smoothstep = (a: number, b: number, v: number) => smooth(clamp01((v - a) / (b - a)));

/** 0..1 position of panel `i` along the path (single panel sits mid-way). */
export function slotQ(i: number, n: number): number {
  return n <= 1 ? 0.5 : i / (n - 1);
}

/** Chapter progress at which panel `i` is exactly active. */
export function slotProgress(i: number, n: number): number {
  return WINDOW_START + (WINDOW_END - WINDOW_START) * slotQ(i, n);
}

/** Half-width (in progress) of a panel's activation bell. */
export function slotHalfWidth(n: number): number {
  if (n <= 1) return 0.3;
  return Math.max(0.14, (1.2 * (WINDOW_END - WINDOW_START)) / (n - 1));
}

/** 0..1 activation of panel `i` at progress `p` (1 = at its slot). */
export function panelAct(p: number, i: number, n: number): number {
  return smooth(clamp01(1 - Math.abs(p - slotProgress(i, n)) / slotHalfWidth(n)));
}

/** Index of the project nearest the focal slot (lowest index wins ties). */
export function activeIndex(p: number, n: number): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < n; i++) {
    const d = Math.abs(p - slotProgress(i, n));
    if (d < bestD - 1e-9) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

export interface PanelTransform {
  x: number;
  y: number;
  z: number;
  /** Radians. */
  yaw: number;
  scale: number;
  /** Effective activation (progress bell, or the focus override). */
  act: number;
  /** 0..1, includes the chapter fade in/out and dimming of inactive panels. */
  opacity: number;
}

export const makePanelTransform = (): PanelTransform => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  scale: 1,
  act: 0,
  opacity: 0,
});

/** +1 / -1: which side of the centre line panel `i` sits on (before RTL mirroring). */
export const panelSide = (i: number): 1 | -1 => (i % 2 === 0 ? -1 : 1);

/**
 * Writes panel `i`'s transform at chapter progress `p` into `out`. `sign` is 1 (ltr) / -1 (rtl),
 * `focusMix` (0..1) forces the panel active while it is being inspected.
 */
export function panelTransform(
  out: PanelTransform,
  p: number,
  i: number,
  n: number,
  sign: 1 | -1,
  focusMix = 0,
): PanelTransform {
  const act = Math.max(panelAct(p, i, n), clamp01(focusMix));
  const side = panelSide(i);
  const sideX = side * sign;
  const fade = smoothstep(0, WINDOW_START, p) * (1 - smoothstep(WINDOW_END, 1, p));
  out.x = sign * (CENTER_X + side * SPREAD * (1 - 0.6 * act));
  out.y = ((i % 3) - 1) * 0.75 * (1 - 0.5 * act);
  out.z = -DEPTH * slotQ(i, n) + APPROACH * act;
  out.yaw = sideX * ((BASE_YAW_DEG * Math.PI) / 180) * (1 - act);
  out.scale = 1 + ACTIVE_SCALE * act;
  out.act = act;
  out.opacity = Math.max(fade, clamp01(focusMix)) * (0.5 + 0.5 * act);
  return out;
}

/** Camera pose framing panel `i` head-on in its active state (registered as the focus pose). */
export function focusPoseFor(
  i: number,
  n: number,
  sign: 1 | -1,
): { position: [number, number, number]; target: [number, number, number] } {
  const t = panelTransform(makePanelTransform(), 0, i, n, sign, 1);
  return {
    position: [t.x, t.y, t.z + 5.2],
    target: [t.x, t.y, t.z],
  };
}

/* ---------- DOM 2.5D stack (low tier / no WebGL) ---------- */

export interface StackTransform {
  /** px */
  tx: number;
  /** px, negative = away from the viewer */
  tz: number;
  /** degrees */
  rotY: number;
  scale: number;
}

/**
 * Transform of a stacked card from where its centre sits relative to the viewport centre
 * (`offset`, in viewport heights: 0 = centred). Pure in scroll position, so it reverses exactly.
 */
export function stackTransform(offset: number, index: number, sign: 1 | -1): StackTransform {
  const act = smooth(clamp01(1 - Math.abs(offset) * 1.3));
  const sideX = panelSide(index) * sign;
  return {
    tx: sideX * 24 * (1 - act),
    tz: -90 * (1 - act),
    rotY: sideX * 12 * (1 - act),
    scale: 0.94 + 0.06 * act,
  };
}

/* ---------- deep link ---------- */

export const PROJECT_PARAM = 'project';

/** `?project=<id>` → the id when it names a known project, else null. */
export function parseProjectParam(search: string, ids: readonly string[]): string | null {
  const raw = new URLSearchParams(search).get(PROJECT_PARAM);
  return raw !== null && ids.includes(raw) ? raw : null;
}

/** Returns `href` with `?project` set (id) or removed (null); other params and hash are kept. */
export function withProjectParam(href: string, id: string | null): string {
  const url = new URL(href, 'http://local.invalid');
  if (id) url.searchParams.set(PROJECT_PARAM, id);
  else url.searchParams.delete(PROJECT_PARAM);
  return `${url.pathname}${url.search}${url.hash}`;
}
