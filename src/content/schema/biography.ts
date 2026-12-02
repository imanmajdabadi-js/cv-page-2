import { z } from 'zod';
import { mediaIdSchema, todo, yearSchema } from './common';

export const biographyShared = z.strictObject({
  bootcamp: z.strictObject({ year: yearSchema, photoId: mediaIdSchema.nullable() }),
  law: z.strictObject({ years: todo() }),
});

export const biographyLocale = z.strictObject({
  law: z.strictObject({
    heading: todo(),
    body: z.array(todo()).min(1),
    fromLabel: todo(),
    toLabel: todo(),
  }),
  bootcamp: z.strictObject({
    heading: todo(),
    body: z.array(todo()).min(1),
    badgeLabel: todo(),
    institution: todo(),
  }),
});

export type Biography = {
  law: z.infer<typeof biographyShared>['law'] & z.infer<typeof biographyLocale>['law'];
  bootcamp: z.infer<typeof biographyShared>['bootcamp'] &
    z.infer<typeof biographyLocale>['bootcamp'];
};
