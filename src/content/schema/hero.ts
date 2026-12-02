import { z } from 'zod';
import { todo } from './common';

export const heroLocale = z.strictObject({
  eyebrow: todo(),
  /** The name split into lines for the kinetic type treatment. */
  headline: z.array(todo()).min(1),
  subline: todo(),
  scrollHint: todo(),
});

export type Hero = z.infer<typeof heroLocale>;
