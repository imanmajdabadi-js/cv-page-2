import { z } from 'zod';

export const LOCALES = ['en', 'fa'] as const;
export type Locale = (typeof LOCALES)[number];

export { TODO_PREFIX, isTodo } from '../todo';

/** Free text. Any non-empty string, including `TODO:` placeholders (found later by the checker). */
export const todo = () => z.string().min(1, 'must not be empty (use "TODO: …" if unknown)');

const todoString = z.string().regex(/^TODO:/);

/** A value that must match `inner`, or be a `TODO:` placeholder string. */
export const todoOr = <T extends z.ZodType>(inner: T, expected: string) =>
  z.union([todoString, inner], { error: `expected ${expected} or a "TODO: …" string` });

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const idSchema = z
  .string()
  .regex(ID_RE, 'ids are lowercase kebab-case, e.g. "legal-office"');
export const mediaIdSchema = idSchema;
export const orderSchema = z.number().int().nonnegative();

export const monthSchema = todoOr(z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), 'a "YYYY-MM" month');
export const yearSchema = todoOr(z.string().regex(/^\d{4}$/), 'a "YYYY" year');
export const urlSchema = todoOr(z.url(), 'a URL');
export const urlOrNull = urlSchema.nullable();

export const ENGINEERING_LAYER_IDS = [
  'ui',
  'state',
  'data',
  'api',
  'architecture',
  'performance',
  'accessibility',
] as const;

export const CHAPTER_TITLE_IDS = [
  'entrance',
  'hero',
  'transformation',
  'law-to-logic',
  'bootcamp',
  'orbit',
  'projects',
  'layers',
  'human',
  'connection',
] as const;

/** `_meta` block carried by locale files. Required in `fa`, stripped before validation. */
export const metaSchema = z.strictObject({ status: z.enum(['draft', 'reviewed']) });
export type LocaleMeta = z.infer<typeof metaSchema>;
