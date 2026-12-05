import { z } from 'zod';
import { mediaIdSchema, todo, yearSchema } from './common';

const bootcampEntryShared = z.strictObject({
  id: z.string(),
  order: z.number().int().nonnegative(),
  year: yearSchema,
  photoId: mediaIdSchema.nullable(),
});

const bootcampEntryLocale = z.strictObject({
  id: z.string(),
  heading: todo(),
  body: z.array(todo()).min(1),
  badgeLabel: z.string().optional(),
  institution: todo(),
});

export const biographyShared = z.strictObject({
  bootcamps: z.array(bootcampEntryShared).min(1),
  law: z.strictObject({ years: todo() }),
});

export const biographyLocale = z.strictObject({
  law: z.strictObject({
    heading: todo(),
    body: z.array(todo()).min(1),
    fromLabel: todo(),
    toLabel: todo(),
  }),
  bootcamps: z.array(bootcampEntryLocale).min(1),
});

export type Biography = {
  law: z.infer<typeof biographyShared>['law'] & z.infer<typeof biographyLocale>['law'];
  bootcamps: Array<
    z.infer<typeof bootcampEntryShared> & z.infer<typeof bootcampEntryLocale>
  >;
};
