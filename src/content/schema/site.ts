import { z } from 'zod';
import { CHAPTER_TITLE_IDS, mediaIdSchema, todo, todoOr, urlOrNull, urlSchema } from './common';

export const siteShared = z.strictObject({
  siteUrl: urlSchema,
  email: todoOr(z.email(), 'an email address'),
  social: z.strictObject({ linkedin: urlOrNull, github: urlOrNull }),
  phone: z.string().optional().nullable(),
  portraitId: mediaIdSchema,
  ogImageId: mediaIdSchema,
});

const chapterTitles = z.strictObject(
  Object.fromEntries(CHAPTER_TITLE_IDS.map((id) => [id, todo()])) as Record<
    (typeof CHAPTER_TITLE_IDS)[number],
    ReturnType<typeof todo>
  >,
);

export const siteLocale = z.strictObject({
  name: todo(),
  roles: z.array(todo()).min(1),
  positioning: todo(),
  meta: z.strictObject({ title: todo(), description: todo() }),
  chapterTitles,
});

export type Site = z.infer<typeof siteShared> & z.infer<typeof siteLocale>;
