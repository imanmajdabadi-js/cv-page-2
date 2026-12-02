// Zod-free so client bundles can use it without pulling zod (see performance audit).
export const TODO_PREFIX = 'TODO:';

/** True for placeholder strings such as `"TODO: one-line tagline"`. */
export function isTodo(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(TODO_PREFIX);
}
