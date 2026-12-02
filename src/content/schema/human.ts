import { z } from 'zod';
import { mediaIdSchema, todo } from './common';

export const humanShared = z.strictObject({ photos: z.array(mediaIdSchema) });
export const humanLocale = z.strictObject({
  heading: todo(),
  paragraphs: z.array(todo()).min(1),
  pullQuote: todo(),
});

export type Human = z.infer<typeof humanShared> & z.infer<typeof humanLocale>;
