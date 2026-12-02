import type { MotifStateId } from '@/chapters/types';

/**
 * Debug override for the motif (?debug). When `active`, Motif ignores the scroll timeline and
 * renders `from`/`to`/`mix` instead. `?debug&state=<id>` activates it with that single state.
 * Plain mutable object read per frame: no React state, no allocation.
 */
export const motifDebug: { active: boolean; from: MotifStateId; to: MotifStateId; mix: number } = {
  active: false,
  from: 'seed',
  to: 'seed',
  mix: 0,
};
