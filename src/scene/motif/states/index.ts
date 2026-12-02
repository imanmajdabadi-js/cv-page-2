import type { MotifStateId } from '@/chapters/types';
import calm from './calm';
import constellation from './constellation';
import converge from './converge';
import grid from './grid';
import network from './network';
import resolved from './resolved';
import ring from './ring';
import seed from './seed';
import stack from './stack';
import structure from './structure';
import unfold from './unfold';

/**
 * One generator per motif state. Each state file's ownership passes to its chapter task
 * (docs/README.md). Generators are pure and deterministic for (count, seed); no WebGL, no
 * Math.random (use `rngFor` from ../random).
 */
export interface MotifStateGenerator {
  id: MotifStateId;
  /** Fill `out` (length = count*3) with positions. Must be deterministic for (count, seed). */
  positions(count: number, seed: number, out: Float32Array): void;
  /** Optional per-point attribute 0..1 (e.g. brightness, layer index / 7), same length = count. */
  aux?(count: number, seed: number, out: Float32Array): void;
  /** Pairs of point indices to connect with lines (≤ count*2 pairs). Deterministic. */
  edges?(count: number, seed: number): Uint32Array;
}

export const motifStates: Record<MotifStateId, MotifStateGenerator> = {
  seed,
  structure,
  unfold,
  grid,
  network,
  converge,
  ring,
  constellation,
  stack,
  calm,
  resolved,
};

export const MOTIF_STATE_IDS = Object.keys(motifStates) as MotifStateId[];
