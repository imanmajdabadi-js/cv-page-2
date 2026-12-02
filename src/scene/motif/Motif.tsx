'use client';

import { useFrame, type RootState } from '@react-three/fiber';
import { damp } from 'maath/easing';
import { useEffect, useState } from 'react';
import {
  AddEquation,
  CustomBlending,
  Group,
  LineSegments,
  Points,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  ShaderChunk,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { MotifStateId } from '@/chapters/types';
import { useTier } from '@/experience/hooks';
import { experienceStore, type DeviceTier } from '@/experience/store';
import type { SceneTheme } from '@/theme/sceneTheme';
import { useSceneTheme } from '@/theme/useSceneTheme';
import { sampleScene } from '../timeline';
import { createMotifGpu, loadPair, prefetchAll, type MotifGpu } from './buffers';
import commonGlsl from './common.glsl';
import { motifDebug } from './debug';
import linesFrag from './lines.frag.glsl';
import linesVert from './lines.vert.glsl';
import fragmentShader from './motif.frag.glsl';
import vertexShader from './motif.vert.glsl';
import { MOTIF_STATE_IDS } from './states';
import { SHELL_STATE, createShell, type Shell, type ShellFrame } from './shell';

(ShaderChunk as Record<string, string>)['motif_common'] = commonGlsl;

export const POINT_COUNT: Record<DeviceTier, number> = { high: 9000, medium: 4000, low: 1500 };
/** World-space point diameter per tier (fewer points => larger). */
const POINT_SIZE: Record<DeviceTier, number> = { high: 0.035, medium: 0.05, low: 0.075 };
const DRIFT = 0.06;
const IDLE_RAD_PER_S = 0.02;
const MAX_TILT = (6 * Math.PI) / 180;
const REDUCED_MIX_SMOOTH_S = 0.05; // ~200 ms to settle

const smooth01 = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Premultiplied output: (ONE, ONE_MINUS_SRC_ALPHA). Shader alpha 0 => additive, 1 => normal. */
const blend = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneMinusSrcAlphaFactor,
} as const;

interface Rig {
  root: Group;
  spin: Group;
  tilt: Group;
  gpu: MotifGpu;
  pointsMat: ShaderMaterial;
  fromMat: ShaderMaterial;
  toMat: ShaderMaterial;
  linesFrom: LineSegments;
  linesTo: LineSegments;
  shell: Shell | null;
  shellFrame: ShellFrame;
  reduced: { mix: number; from: MotifStateId | ''; to: MotifStateId | '' };
  angle: number;
  tier: DeviceTier;
}

function createRig(count: number, tier: DeviceTier): Rig {
  const gpu = createMotifGpu(count);
  const lineMat = () =>
    new ShaderMaterial({
      vertexShader: linesVert,
      fragmentShader: linesFrag,
      uniforms: {
        uFromTex: { value: gpu.texFrom },
        uToTex: { value: gpu.texTo },
        uMix: { value: 0 },
        uTime: { value: 0 },
        uDrift: { value: 0 },
        uColor: { value: new Vector3() },
        uAlpha: { value: 0.3 },
        uFade: { value: 0 },
        uAdditive: { value: 1 },
      },
      ...blend,
    });
  const pointsMat = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uMix: { value: 0 },
      uTime: { value: 0 },
      uDrift: { value: 0 },
      uSize: { value: POINT_SIZE[tier] },
      uScale: { value: 1000 },
      uColor: { value: new Vector3() },
      uRim: { value: new Vector3() },
      uAlpha: { value: 0.8 },
      uAdditive: { value: 1 },
    },
    ...blend,
  });
  const fromMat = lineMat();
  const toMat = lineMat();
  const points = new Points(gpu.points, pointsMat);
  const linesFrom = new LineSegments(gpu.linesFrom, fromMat);
  const linesTo = new LineSegments(gpu.linesTo, toMat);
  points.renderOrder = 2;
  linesFrom.renderOrder = linesTo.renderOrder = 1;
  linesFrom.visible = linesTo.visible = false;
  for (const o of [points, linesFrom, linesTo]) o.frustumCulled = false;
  const shell = tier !== 'low' ? createShell() : null;
  const spin = new Group();
  spin.add(points, linesFrom, linesTo);
  if (shell) spin.add(shell.mesh);
  const tilt = new Group();
  tilt.add(spin);
  return {
    root: tilt,
    spin,
    tilt,
    gpu,
    pointsMat,
    fromMat,
    toMat,
    linesFrom,
    linesTo,
    shell,
    shellFrame: {
      opacity: 0,
      scale: 1,
      lightX: 0,
      lightY: 0,
      color: [1, 1, 1],
      rim: [1, 1, 1],
      additive: 1,
    },
    reduced: { mix: 0, from: '', to: '' },
    angle: 0,
    tier,
  };
}

function disposeRig(r: Rig): void {
  r.gpu.dispose();
  r.pointsMat.dispose();
  r.fromMat.dispose();
  r.toMat.dispose();
  r.shell?.dispose();
}

function setLine(
  mat: ShaderMaterial,
  obj: LineSegments,
  mix: number,
  time: number,
  drift: number,
  fade: number,
  additive: number,
  t: SceneTheme,
): void {
  const u = mat.uniforms;
  u.uMix!.value = mix;
  u.uTime!.value = time;
  u.uDrift!.value = drift;
  u.uFade!.value = fade;
  u.uAdditive!.value = additive;
  u.uAlpha!.value = t.lineAlpha;
  (u.uColor!.value as Vector3).set(t.lineColor[0], t.lineColor[1], t.lineColor[2]);
  const geom = obj.geometry;
  obj.visible = fade > 0.01 && geom.drawRange.count > 0;
}

/**
 * Per-frame update (module function: no allocation, no React). Reads the scene timeline (or the
 * debug override), swaps from/to buffers on pair change, then writes uniforms and transforms.
 */
function stepRig(rig: Rig, state: RootState, delta: number, t: SceneTheme): void {
  const s = experienceStore.getState();
  const { gpu } = rig;

  let from: MotifStateId;
  let to: MotifStateId;
  let mix: number;
  if (motifDebug.active) {
    from = motifDebug.from;
    to = motifDebug.to;
    mix = motifDebug.mix;
  } else {
    const m = sampleScene(s).motif;
    from = m.from;
    to = m.to;
    mix = m.mix;
  }
  mix = clamp01(mix);

  const rm = rig.reduced;
  if (gpu.from !== from || gpu.to !== to) {
    // Keep the displayed mix continuous across a pair swap (reduced-motion damping only).
    if (rm.from && rm.to) {
      if (from === rm.to) rm.mix = 0;
      else if (to === rm.from) rm.mix = 1;
      else rm.mix = Math.round(mix);
    }
    loadPair(gpu, from, to);
    rm.from = from;
    rm.to = to;
  }
  let shown = mix;
  if (s.reducedMotion) {
    // Crossfade to the nearest end state within ~200 ms instead of following scroll.
    damp(rm, 'mix', mix >= 0.5 ? 1 : 0, REDUCED_MIX_SMOOTH_S, delta);
    shown = rm.mix;
  } else {
    rm.mix = mix;
  }

  // Theme-derived blending: dark => additive, light => normal alpha (no material swap).
  const lum = 0.2126 * t.clear[0] + 0.7152 * t.clear[1] + 0.0722 * t.clear[2];
  const additive = clamp01(1 - lum * 1.1);
  const drift = s.reducedMotion ? 0 : DRIFT;
  const time = state.clock.elapsedTime;
  const cam = state.camera as PerspectiveCamera;
  const scale =
    (state.size.height * state.viewport.dpr) / (2 * Math.tan((cam.fov * Math.PI) / 360));

  const pu = rig.pointsMat.uniforms;
  pu.uMix!.value = shown;
  pu.uTime!.value = time;
  pu.uDrift!.value = drift;
  pu.uScale!.value = scale;
  (pu.uColor!.value as Vector3).set(t.pointColor[0], t.pointColor[1], t.pointColor[2]);
  (pu.uRim!.value as Vector3).set(t.rimColor[0], t.rimColor[1], t.rimColor[2]);
  pu.uAlpha!.value = lerp(0.95, 0.75, additive);
  pu.uAdditive!.value = additive;

  // Old edges fade out, new edges fade in.
  const same = from === to;
  const e = smooth01(shown);
  setLine(rig.fromMat, rig.linesFrom, shown, time, drift, same ? 0 : 1 - e, additive, t);
  setLine(rig.toMat, rig.linesTo, shown, time, drift, same ? 1 : e, additive, t);

  // `structure` reacts to the pointer: the whole motif tilts <= 6 deg toward it.
  const wStructure = (from === 'structure' ? 1 - e : 0) + (to === 'structure' ? e : 0);
  const tiltWeight = s.reducedMotion ? 0 : wStructure;
  damp(rig.tilt.rotation, 'x', s.pointer.y * MAX_TILT * tiltWeight, 0.3, delta);
  damp(rig.tilt.rotation, 'y', s.pointer.x * MAX_TILT * tiltWeight, 0.3, delta);
  if (!s.reducedMotion) rig.angle += delta * IDLE_RAD_PER_S;
  rig.spin.rotation.y = s.reducedMotion ? 0 : rig.angle;

  if (rig.shell) {
    const sf = SHELL_STATE[from];
    const st = SHELL_STATE[to];
    const f = rig.shellFrame;
    f.opacity = lerp(sf.opacity, st.opacity, e);
    f.scale = lerp(sf.scale, st.scale, e);
    f.lightX = s.pointer.x * tiltWeight; // the key light follows the pointer with the tilt
    f.lightY = s.pointer.y * tiltWeight;
    f.color = t.pointColor;
    f.rim = t.rimColor;
    f.additive = additive;
    rig.shell.update(f);
  }
}

/**
 * The Lattice. Points: `Points` with per-point attributes aFrom/aTo/aAuxFrom/aAuxTo (regular
 * BufferAttributes, swapped in place when the from/to pair changes; index = gl_VertexID).
 * Lines: two LineSegments (edges of the `from` and `to` states, cross-faded by mix) whose vertices
 * carry only a point index and fetch the interpolated position from two RGBA32F data textures
 * (one per state), applying the same stagger/drift as the points. Scene objects are built
 * imperatively and mounted with <primitive> so the per-frame path stays allocation-free.
 */
function MotifInner({ count, tier }: { count: number; tier: DeviceTier }) {
  const theme = useSceneTheme();
  const [rig] = useState(() => createRig(count, tier));

  useEffect(() => {
    prefetchAll(count);
    return () => disposeRig(rig);
  }, [count, rig]);

  useFrame((state, delta) => stepRig(rig, state, delta, theme.current));

  return <primitive object={rig.root} />;
}

/** Reads `?debug&state=<id>` once and activates the motif debug override. */
function useDebugStateParam() {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const id = q.get('state') as MotifStateId | null;
    if (q.has('debug') && id && MOTIF_STATE_IDS.includes(id)) {
      motifDebug.active = true;
      motifDebug.from = motifDebug.to = id;
      motifDebug.mix = 0;
    }
  }, []);
}

export function Motif() {
  const tier = useTier();
  useDebugStateParam();
  return <MotifInner key={tier} count={POINT_COUNT[tier]} tier={tier} />;
}

export default Motif;
