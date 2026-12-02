import type { MotifStateId } from '@/chapters/types';
import { motifStates } from './states';

/** Pure (no three.js, no DOM) buffer generation; shared by the worker, the main thread and tests. */
export interface StateData {
  positions: Float32Array;
  aux: Float32Array;
  /** Pairs of point indices (length even). Empty when the state has no lines. */
  edges: Uint32Array;
}

/** Aux used when a generator provides none. */
export const DEFAULT_AUX = 0.7;
export const MOTIF_SEED = 1337;

export function generateState(id: MotifStateId, count: number, seed = MOTIF_SEED): StateData {
  const gen = motifStates[id];
  const positions = new Float32Array(count * 3);
  const aux = new Float32Array(count);
  gen.positions(count, seed, positions);
  if (gen.aux) gen.aux(count, seed, aux);
  else aux.fill(DEFAULT_AUX);
  const edges = gen.edges ? gen.edges(count, seed) : new Uint32Array(0);
  return { positions, aux, edges };
}

export const stateKey = (id: MotifStateId, count: number) => `${id}:${count}`;
