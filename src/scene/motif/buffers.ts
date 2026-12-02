import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DynamicDrawUsage,
  FloatType,
  NearestFilter,
  RGBAFormat,
} from 'three';
import type { MotifStateId } from '@/chapters/types';
import { MOTIF_SEED, generateState, stateKey, type StateData } from './buffers.core';
import { MOTIF_STATE_IDS } from './states';

/** Texture width for per-point position data (kept small: some mobile GPUs cap at 4096). */
const TEX_WIDTH = 256;

/* ---------- CPU cache (+ worker prefetch) ---------- */

const cache = new Map<string, StateData>();
let worker: Worker | null | undefined;

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./states.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ key: string; data: StateData }>) => {
      if (!cache.has(e.data.key)) cache.set(e.data.key, e.data.data);
    };
    worker.onerror = () => {
      worker = null;
    };
  } catch {
    worker = null;
  }
  return worker;
}

/**
 * Returns the buffers for a state, generating them synchronously when they are not cached yet
 * (the worker normally has them ready). Lazily cached per (stateId, count).
 */
export function getStateData(id: MotifStateId, count: number): StateData {
  const key = stateKey(id, count);
  let d = cache.get(key);
  if (!d) {
    d = generateState(id, count, MOTIF_SEED);
    cache.set(key, d);
  }
  return d;
}

/** Asks the worker to generate states in the background (nearest chapters first). */
export function prefetchStates(ids: readonly MotifStateId[], count: number): void {
  const w = getWorker();
  if (!w) return;
  for (const id of ids) {
    const key = stateKey(id, count);
    if (!cache.has(key)) w.postMessage({ key, id, count, seed: MOTIF_SEED });
  }
}

export const prefetchAll = (count: number) => prefetchStates(MOTIF_STATE_IDS, count);

export function clearStateCache(): void {
  cache.clear();
}

/* ---------- GPU resources ---------- */

export interface MotifGpu {
  count: number;
  /** Points: attributes aFrom/aTo (vec3), aAuxFrom/aAuxTo (float). Index = gl_VertexID. */
  points: BufferGeometry;
  /** Lines for the `from` state's edges and for the `to` state's edges (attribute aIdx = point index). */
  linesFrom: BufferGeometry;
  linesTo: BufferGeometry;
  /** RGBA32F data textures holding the from/to positions, read by the line vertex shader. */
  texFrom: DataTexture;
  texTo: DataTexture;
  from: MotifStateId | null;
  to: MotifStateId | null;
  dispose(): void;
}

function makeTexture(count: number): DataTexture {
  const height = Math.ceil(count / TEX_WIDTH);
  const t = new DataTexture(
    new Float32Array(TEX_WIDTH * height * 4),
    TEX_WIDTH,
    height,
    RGBAFormat,
    FloatType,
  );
  t.minFilter = t.magFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

function makeLineGeometry(count: number): BufferGeometry {
  const g = new BufferGeometry();
  const idx = new BufferAttribute(new Float32Array(count * 4), 1).setUsage(DynamicDrawUsage);
  g.setAttribute('aIdx', idx);
  // Lines are positioned entirely in the shader; a dummy `position` keeps three happy.
  g.setAttribute('position', new BufferAttribute(new Float32Array(count * 4 * 3), 3));
  g.setDrawRange(0, 0);
  return g;
}

export function createMotifGpu(count: number): MotifGpu {
  const points = new BufferGeometry();
  const attr = (n: number) =>
    new BufferAttribute(new Float32Array(count * n), n).setUsage(DynamicDrawUsage);
  points.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  points.setAttribute('aFrom', attr(3));
  points.setAttribute('aTo', attr(3));
  points.setAttribute('aAuxFrom', attr(1));
  points.setAttribute('aAuxTo', attr(1));
  points.setDrawRange(0, count);
  const gpu: MotifGpu = {
    count,
    points,
    linesFrom: makeLineGeometry(count),
    linesTo: makeLineGeometry(count),
    texFrom: makeTexture(count),
    texTo: makeTexture(count),
    from: null,
    to: null,
    dispose() {
      points.dispose();
      gpu.linesFrom.dispose();
      gpu.linesTo.dispose();
      gpu.texFrom.dispose();
      gpu.texTo.dispose();
    },
  };
  return gpu;
}

function writeTexture(tex: DataTexture, positions: Float32Array, count: number): void {
  const data = tex.image.data as Float32Array;
  for (let i = 0; i < count; i++) {
    data[i * 4] = positions[i * 3]!;
    data[i * 4 + 1] = positions[i * 3 + 1]!;
    data[i * 4 + 2] = positions[i * 3 + 2]!;
  }
  tex.needsUpdate = true;
}

function writeLines(g: BufferGeometry, edges: Uint32Array): void {
  const a = g.getAttribute('aIdx') as BufferAttribute;
  const arr = a.array as Float32Array;
  const n = Math.min(edges.length, arr.length);
  for (let i = 0; i < n; i++) arr[i] = edges[i]!;
  a.needsUpdate = true;
  g.setDrawRange(0, n);
}

/**
 * Swaps the from/to data in place (no geometry rebuild). Cheap when only one side changed.
 * Allocation-free once the states are cached.
 */
export function loadPair(gpu: MotifGpu, from: MotifStateId, to: MotifStateId): void {
  const { count } = gpu;
  const pf = gpu.points.getAttribute('aFrom') as BufferAttribute;
  const pt = gpu.points.getAttribute('aTo') as BufferAttribute;
  const af = gpu.points.getAttribute('aAuxFrom') as BufferAttribute;
  const at = gpu.points.getAttribute('aAuxTo') as BufferAttribute;
  if (gpu.from !== from) {
    const d = getStateData(from, count);
    (pf.array as Float32Array).set(d.positions);
    (af.array as Float32Array).set(d.aux);
    pf.needsUpdate = af.needsUpdate = true;
    writeTexture(gpu.texFrom, d.positions, count);
    writeLines(gpu.linesFrom, d.edges);
  }
  if (gpu.to !== to) {
    const d = getStateData(to, count);
    (pt.array as Float32Array).set(d.positions);
    (at.array as Float32Array).set(d.aux);
    pt.needsUpdate = at.needsUpdate = true;
    writeTexture(gpu.texTo, d.positions, count);
    writeLines(gpu.linesTo, d.edges);
  }
  gpu.from = from;
  gpu.to = to;
}
