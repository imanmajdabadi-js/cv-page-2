import { z } from 'zod';
import { idSchema, mediaIdSchema, todo } from './common';

export const MEDIA_KINDS = ['photo', 'logo', 'screenshot', 'og'] as const;

export const mediaItemShared = z.strictObject({
  id: mediaIdSchema,
  src: z.string().startsWith('/', 'src must be a path under /public, e.g. "/images/x.avif"'),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  kind: z.enum(MEDIA_KINDS),
  /** The real target file still to be supplied. Presence means "this is a placeholder". */
  todo: todo().optional(),
});
export const mediaShared = z.array(mediaItemShared);

export const mediaItemLocale = z.strictObject({ alt: todo() });
export const mediaLocale = z.record(idSchema, mediaItemLocale);

export type MediaAsset = z.infer<typeof mediaItemShared> & z.infer<typeof mediaItemLocale>;
