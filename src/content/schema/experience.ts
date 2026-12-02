import { z } from 'zod';
import { idSchema, mediaIdSchema, monthSchema, orderSchema, todo, urlOrNull } from './common';

export const experienceItemShared = z.strictObject({
  id: idSchema,
  /** 1 = most recent. */
  order: orderSchema,
  logoId: mediaIdSchema,
  start: monthSchema,
  /** `null` = ongoing (rendered as "Present"). */
  end: monthSchema.nullable(),
  url: urlOrNull,
});
export const experienceShared = z.array(experienceItemShared);

export const experienceItemLocale = z.strictObject({
  company: todo(),
  role: todo(),
  summary: todo(),
  achievements: z.array(todo()),
});
export const experienceLocale = z.record(idSchema, experienceItemLocale);

export type ExperienceEntry = z.infer<typeof experienceItemShared> &
  z.infer<typeof experienceItemLocale>;
