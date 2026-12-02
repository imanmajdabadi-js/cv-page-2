import type { ContactInput } from './schema';
import type { ContactErrorCode, ContactResult } from './types';

export const SUBMIT_TIMEOUT_MS = 15_000;

const CODES: readonly ContactErrorCode[] = [
  'validation',
  'rate_limited',
  'server',
  'not_configured',
  'network',
];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Maps the `POST /api/contact` JSON response to the task-16 contract. */
async function parseResponse(res: Response): Promise<ContactResult> {
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { ok: false, code: 'server' };
  }
  if (isRecord(body) && body.ok === true && res.ok) return { ok: true };
  if (isRecord(body) && typeof body.code === 'string') {
    const code = CODES.find((c) => c === body.code) ?? 'server';
    const fieldErrors = isRecord(body.fieldErrors)
      ? (body.fieldErrors as Partial<Record<keyof ContactInput, string[]>>)
      : undefined;
    return fieldErrors ? { ok: false, code, fieldErrors } : { ok: false, code };
  }
  return { ok: false, code: res.status === 429 ? 'rate_limited' : 'server' };
}

/** Never throws. A network failure or a 15 s timeout resolves to `{ ok: false, code: 'network' }`. */
export async function submitContact(
  data: ContactInput,
  timeoutMs: number = SUBMIT_TIMEOUT_MS,
): Promise<ContactResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: controller.signal,
    });
    return await parseResponse(res);
  } catch {
    return { ok: false, code: 'network' };
  } finally {
    clearTimeout(timer);
  }
}
