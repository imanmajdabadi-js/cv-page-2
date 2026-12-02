/**
 * Pure orbit math (no three.js, no DOM). Chapter progress `p` is the orbit chapter's local
 * progress (0..1). Everything here is a pure function of `p`, so scrolling back reverses it.
 */

export const ORBIT_START = 0.1;
export const ORBIT_END = 0.9;
const TAU = Math.PI * 2;

export type Dir = 'ltr' | 'rtl';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Chapter progress at which node `i` of `n` sits at the front focal position. */
export function nodeProgress(i: number, n: number): number {
  return ORBIT_START + ((ORBIT_END - ORBIT_START) * (i + 0.5)) / Math.max(1, n);
}

/** Fractional node index at progress `p` (node i is exactly at the front when this equals i). */
export function nodeFloat(p: number, n: number): number {
  const q = clamp(p, ORBIT_START, ORBIT_END);
  return ((q - ORBIT_START) / (ORBIT_END - ORBIT_START)) * n - 0.5;
}

/** Index of the node nearest the front, clamped to 0..n-1. */
export function activeIndexFromProgress(p: number, n: number): number {
  if (n <= 0) return 0;
  return clamp(Math.round(nodeFloat(p, n)), 0, n - 1);
}

/**
 * Ring angle of node `i` at progress `p`. u = pi/2 is the front (faces the camera).
 * `en` (ltr) moves counter-clockwise seen from above (left to right across the front),
 * `fa` (rtl) is mirrored.
 */
export function nodeAngle(i: number, p: number, n: number, dir: Dir): number {
  const sign = dir === 'rtl' ? -1 : 1;
  const delta = (i - nodeFloat(p, n)) * (TAU / Math.max(1, n));
  return Math.PI / 2 + sign * delta;
}

/** 0 (far side) .. 1 (exactly at the front): a smooth proximity used for scale and glow. */
export function frontness(angle: number): number {
  const s = Math.sin(angle); // 1 at the front, -1 at the back
  const t = clamp((s + 1) / 2, 0, 1);
  return t * t * (3 - 2 * t);
}

/** Active-node emphasis: 1 at the front falling to 0 about one node-spacing away. */
export function emphasis(i: number, p: number, n: number): number {
  const d = Math.abs(i - nodeFloat(p, n));
  const t = clamp(1 - d, 0, 1);
  return t * t * (3 - 2 * t);
}

/** Ring visibility: nodes fade in over the first 8 % of the chapter and out over the last 8 %. */
export function stageOpacity(p: number): number {
  return clamp(Math.min(p / 0.08, (1 - p) / 0.08), 0, 1);
}

/* ---------- roving tabindex ---------- */

export type RovingAction =
  | { type: 'move'; delta: number }
  | { type: 'first' }
  | { type: 'last' }
  | { type: 'set'; index: number };

export interface RovingState {
  index: number;
  count: number;
}

export function rovingReducer(state: RovingState, action: RovingAction): RovingState {
  const last = Math.max(0, state.count - 1);
  switch (action.type) {
    case 'move':
      return { ...state, index: clamp(state.index + action.delta, 0, last) };
    case 'first':
      return { ...state, index: 0 };
    case 'last':
      return { ...state, index: last };
    case 'set':
      return { ...state, index: clamp(action.index, 0, last) };
  }
}

/**
 * Key to roving action. Left/Right follow the reading direction (mirrored in RTL: in `fa`,
 * ArrowLeft goes to the next node). Up/Down always go previous/next. Returns null otherwise.
 */
export function keyToRovingAction(key: string, dir: Dir): RovingAction | null {
  const flip = dir === 'rtl' ? -1 : 1;
  switch (key) {
    case 'ArrowRight':
      return { type: 'move', delta: flip };
    case 'ArrowLeft':
      return { type: 'move', delta: -flip };
    case 'ArrowDown':
      return { type: 'move', delta: 1 };
    case 'ArrowUp':
      return { type: 'move', delta: -1 };
    case 'Home':
      return { type: 'first' };
    case 'End':
      return { type: 'last' };
    default:
      return null;
  }
}

/* ---------- screen projection ---------- */

/**
 * Projects a world point to CSS pixels (origin top-left of the viewport) from column-major
 * 4x4 matrices (three.js `matrixWorldInverse.elements` and `projectionMatrix.elements`).
 * Writes `[x, y, distance]` into `out` (distance = clip-space w, i.e. view distance); returns false
 * when the point is behind the camera.
 */
export function projectToScreen(
  world: readonly [number, number, number],
  viewInverse: ArrayLike<number>,
  projection: ArrayLike<number>,
  width: number,
  height: number,
  out: [number, number, number],
): boolean {
  const [x, y, z] = world;
  const v = viewInverse;
  const vx = v[0]! * x + v[4]! * y + v[8]! * z + v[12]!;
  const vy = v[1]! * x + v[5]! * y + v[9]! * z + v[13]!;
  const vz = v[2]! * x + v[6]! * y + v[10]! * z + v[14]!;
  const p = projection;
  const cx = p[0]! * vx + p[4]! * vy + p[8]! * vz + p[12]!;
  const cy = p[1]! * vx + p[5]! * vy + p[9]! * vz + p[13]!;
  const cw = p[3]! * vx + p[7]! * vy + p[11]! * vz + p[15]!;
  if (cw <= 1e-6) {
    out[0] = out[1] = out[2] = 0;
    return false;
  }
  out[0] = ((cx / cw) * 0.5 + 0.5) * width;
  out[1] = (1 - ((cy / cw) * 0.5 + 0.5)) * height;
  out[2] = cw;
  return true;
}

/* ---------- flat (2.5D) ellipse layout for low tier / no WebGL ---------- */

/** Position on a front-view ellipse: `x`,`y` in -1..1, `depth` 0 (back) .. 1 (front). */
export function ellipsePoint(angle: number): { x: number; y: number; depth: number } {
  return { x: Math.cos(angle), y: Math.sin(angle), depth: (Math.sin(angle) + 1) / 2 };
}
