import { chapters as defaultChapters } from '@/chapters/registry';
import type {
  CameraPose,
  ChapterDefinition,
  ChapterId,
  ChapterKeyframe,
  LightParams,
  MotifStateId,
  Vec3,
} from '@/chapters/types';
import type { DeviceTier, ExperienceState } from '@/experience/store';

/**
 * Pure scene sampling (foundations §4.3). No three.js imports; safe in node/jsdom tests.
 *
 * Reduced motion: sampling is identical (the camera still follows scroll). The rig skips damping
 * and tilt; the motif crossfades (task 08).
 */

export type EaseName = 'linear' | 'inOut' | 'out';
export interface MotifSample {
  from: MotifStateId;
  to: MotifStateId;
  mix: number;
}
export interface SceneSample {
  camera: Required<CameraPose>;
  motif: MotifSample;
  light: LightParams;
}

export const DEFAULT_FOV = 45;
export const DEFAULT_LIGHT: LightParams = { key: 1, rim: 1, ambient: 1 };

/* ---------- easing & math ---------- */

export const easings: Record<EaseName, (t: number) => number> = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  out: (t) => 1 - (1 - t) ** 3,
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpVec = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

export function blendPose(
  a: Required<CameraPose>,
  b: Required<CameraPose>,
  weight: number,
): Required<CameraPose> {
  const w = clamp01(weight);
  return {
    position: lerpVec(a.position, b.position, w),
    target: lerpVec(a.target, b.target, w),
    fov: lerp(a.fov, b.fov, w),
  };
}

const fullPose = (c: CameraPose): Required<CameraPose> => ({
  position: [...c.position],
  target: [...c.target],
  fov: c.fov ?? DEFAULT_FOV,
});

/* ---------- keyframes ---------- */

/** Tier keyframe set; `medium`/`low` fall back to the desktop set when the chapter has none. */
export function keyframesFor(def: ChapterDefinition, tier: DeviceTier): ChapterKeyframe[] {
  if (tier === 'low') return def.mobileKeyframes ?? def.tabletKeyframes ?? def.keyframes;
  if (tier === 'medium') return def.tabletKeyframes ?? def.keyframes;
  return def.keyframes;
}

/**
 * Samples a sorted keyframe list at local progress `t` (0..1). Outside the range, holds the
 * nearest keyframe. `ease` on the later keyframe of a pair shapes the segment.
 *
 * Motif rule: when the surrounding pair has the same `from/to`, `mix` is interpolated between the
 * two keyframes' mixes. When they differ, the LATER keyframe's `from/to` is emitted and `mix` is
 * still interpolated between the two mix values.
 */
export function sampleKeyframes(
  keyframes: ChapterKeyframe[],
  t: number,
): { camera: Required<CameraPose>; motif: MotifSample; light: LightParams } {
  const first = keyframes[0];
  if (!first) throw new Error('sampleKeyframes: empty keyframes');
  const p = clamp01(t);
  let j = 0;
  while (j < keyframes.length - 1 && keyframes[j + 1]!.at <= p) j++;
  const a = keyframes[j]!;
  const b = keyframes[j + 1] ?? a;
  let e = 0;
  if (b !== a && b.at > a.at) {
    const raw = clamp01((p - a.at) / (b.at - a.at));
    e = easings[b.ease ?? 'linear'](raw);
  }
  const ca = fullPose(a.camera);
  const cb = fullPose(b.camera);
  const la = { ...DEFAULT_LIGHT, ...a.light };
  const lb = { ...DEFAULT_LIGHT, ...b.light };
  return {
    camera: blendPose(ca, cb, e),
    motif: { from: b.motif.from, to: b.motif.to, mix: lerp(a.motif.mix, b.motif.mix, e) },
    light: {
      key: lerp(la.key, lb.key, e),
      rim: lerp(la.rim, lb.rim, e),
      ambient: lerp(la.ambient, lb.ambient, e),
    },
  };
}

export function mirrorPose(pose: Required<CameraPose>): Required<CameraPose> {
  return {
    position: [-pose.position[0], pose.position[1], pose.position[2]],
    target: [-pose.target[0], pose.target[1], pose.target[2]],
    fov: pose.fov,
  };
}

/* ---------- focus pose registry ---------- */

const focusPoses = new Map<string, Required<CameraPose>>();
let focusVersion = 0;
const focusKey = (chapter: ChapterId, id: string) => `${chapter}:${id}`;

/**
 * Chapters register the camera pose that frames a focusable thing (orbit node, project panel).
 * While `state.focus` points at it, the sampled pose is that pose (weight 1). The pose is used as
 * given: world coordinates, NOT mirrored in RTL (register the pose already framing the object).
 * Returns an unregister function.
 */
export function registerFocusPose(chapter: ChapterId, id: string, pose: CameraPose): () => void {
  const key = focusKey(chapter, id);
  const full = fullPose(pose);
  focusPoses.set(key, full);
  focusVersion++;
  return () => {
    if (focusPoses.get(key) === full) {
      focusPoses.delete(key);
      focusVersion++;
    }
  };
}

export function getFocusPose(chapter: ChapterId, id: string): Required<CameraPose> | undefined {
  return focusPoses.get(focusKey(chapter, id));
}

/* ---------- full sample ---------- */

type SampleInput = Pick<
  ExperienceState,
  'activeChapter' | 'chapterProgress' | 'tier' | 'dir' | 'focus'
>;

/**
 * Chapter used for sampling. `activeChapter` flips at the viewport centre, while a chapter's
 * progress only starts at its top edge, so naively sampling the active chapter would jump the
 * camera to that chapter's first keyframe early. If the active chapter has not started yet
 * (progress 0) and the previous one has not finished, keep sampling the previous one.
 */
function effectiveIndex(state: SampleInput, defs: ChapterDefinition[]): number {
  let i = defs.findIndex((d) => d.id === state.activeChapter);
  if (i < 0) i = 0;
  const prev = defs[i - 1];
  if (prev && state.chapterProgress[defs[i]!.id] <= 0 && state.chapterProgress[prev.id] < 1) i--;
  return i;
}

let cache: {
  state: SampleInput;
  defs: ChapterDefinition[];
  version: number;
  out: SceneSample;
} | null = null;

/**
 * Samples the scene for the given store state. The result is memoized per (state object, defs,
 * focus registry version) so the rig, lights and motif can each call it per frame; treat the
 * returned object as read-only.
 */
export function sampleScene(
  state: SampleInput,
  defs: ChapterDefinition[] = defaultChapters,
): SceneSample {
  if (cache && cache.state === state && cache.defs === defs && cache.version === focusVersion) {
    return cache.out;
  }
  const def = defs[effectiveIndex(state, defs)]!;
  const sampled = sampleKeyframes(keyframesFor(def, state.tier), state.chapterProgress[def.id]);
  let camera = sampled.camera;
  if (state.dir === 'rtl' && def.mirrorInRtl !== false) camera = mirrorPose(camera);
  if (state.focus) {
    const fp = getFocusPose(state.focus.chapter, state.focus.id);
    if (fp) camera = blendPose(camera, fp, 1);
  }
  const out: SceneSample = { camera, motif: sampled.motif, light: sampled.light };
  cache = { state, defs, version: focusVersion, out };
  return out;
}

/* ---------- pointer tilt (applied by CameraRig) ---------- */

export const MAX_TILT_DEG = 3;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const norm = (a: Vec3): Vec3 => scale(a, 1 / (Math.hypot(...a) || 1));

/** Rodrigues rotation of `v` about unit `axis` by `angle` radians. */
function rotate(v: Vec3, axis: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return add(add(scale(v, c), scale(cross(axis, v), s)), scale(axis, dot(axis, v) * (1 - c)));
}

/**
 * Rotates the look direction by up to ±`maxDeg` yaw / pitch from a normalized pointer (-1..1),
 * and returns the adjusted look-at target (same distance). The combined tilt never exceeds
 * `maxDeg` (the pointer vector is clamped to the unit disc).
 */
export function tiltTarget(
  position: Vec3,
  target: Vec3,
  pointer: { x: number; y: number },
  maxDeg = MAX_TILT_DEG,
): Vec3 {
  let px = pointer.x;
  let py = pointer.y;
  const len = Math.hypot(px, py);
  if (len > 1) {
    px /= len;
    py /= len;
  }
  if (len === 0) return [...target];
  const dir = sub(target, position);
  if (Math.hypot(...dir) < 1e-6) return [...target];
  const rad = (maxDeg * Math.PI) / 180;
  const yawed = rotate(dir, [0, 1, 0], -px * rad);
  const right = norm(cross(norm(yawed), [0, 1, 0]));
  const pitched = Math.hypot(...right) < 1e-6 ? yawed : rotate(yawed, right, -py * rad);
  return add(position, pitched);
}

/** Tilt applies on high/medium tiers, fine pointer (store pointer is 0,0 on touch), no reduced motion. */
export function tiltEnabled(state: Pick<ExperienceState, 'tier' | 'reducedMotion'>): boolean {
  return !state.reducedMotion && state.tier !== 'low';
}

/** Camera damping rate (maath smoothTime ≈ 1/λ with λ ≈ 4). 0 means "snap" (reduced motion). */
export const DAMP_SMOOTH_TIME = 0.25;
export function dampSmoothTime(state: Pick<ExperienceState, 'reducedMotion'>): number {
  return state.reducedMotion ? 0 : DAMP_SMOOTH_TIME;
}
