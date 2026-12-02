import type { ContactInput } from './schema';

export type ContactErrorCode =
  'validation' | 'rate_limited' | 'server' | 'not_configured' | 'network';

export type ContactResult =
  | { ok: true }
  | {
      ok: false;
      code: ContactErrorCode;
      fieldErrors?: Partial<Record<keyof ContactInput, string[]>>;
    };
