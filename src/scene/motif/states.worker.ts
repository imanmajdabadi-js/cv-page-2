import { generateState, type StateData } from './buffers.core';
import type { MotifStateId } from '@/chapters/types';

/** Generates state buffers off the main thread (generation is > 8 ms at the `high` count). */
interface Request {
  key: string;
  id: MotifStateId;
  count: number;
  seed: number;
}
const ctx = self as unknown as {
  onmessage: ((e: { data: Request }) => void) | null;
  postMessage(message: unknown, transfer: Transferable[]): void;
};

ctx.onmessage = ({ data }) => {
  const d: StateData = generateState(data.id, data.count, data.seed);
  ctx.postMessage({ key: data.key, data: d }, [d.positions.buffer, d.aux.buffer, d.edges.buffer]);
};
