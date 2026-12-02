import { z } from 'zod';

export const UI_GROUPS = ['nav', 'theme', 'locale', 'a11y', 'common'] as const;

/** Returns a problem description for the first non-string leaf, or null. */
function badLeaf(value: unknown, path: string[]): string | null {
  if (typeof value === 'string') return null;
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [k, v] of Object.entries(value)) {
      const bad = badLeaf(v, [...path, k]);
      if (bad) return bad;
    }
    return null;
  }
  return `${path.join('.')} must be a string or a nested object of strings`;
}

/** Free-form nested next-intl messages with required top-level groups. */
export const uiLocale = z.record(z.string(), z.unknown()).superRefine((value, ctx) => {
  for (const group of UI_GROUPS) {
    if (!(group in value)) ctx.addIssue({ code: 'custom', message: `missing group "${group}"` });
  }
  const bad = badLeaf(value, []);
  if (bad) ctx.addIssue({ code: 'custom', message: bad });
});

export type UiMessages = Record<string, unknown>;

/** Dot-joined paths of every leaf, used for en/fa parity. */
export function flattenKeys(value: unknown, prefix = ''): string[] {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([k, v]) => flattenKeys(v, prefix ? `${prefix}.${k}` : k));
  }
  return [prefix];
}
