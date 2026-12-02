import { z } from 'zod';
import { idSchema, mediaIdSchema, orderSchema, todo, urlOrNull, yearSchema } from './common';

export const projectItemShared = z.strictObject({
  id: idSchema,
  order: orderSchema,
  year: yearSchema,
  tech: z.array(todo()),
  /** Media ids from shared/media.yaml. */
  screenshots: z.array(mediaIdSchema),
  demoUrl: urlOrNull,
  repoUrl: urlOrNull,
  featured: z.boolean(),
});
export const projectsShared = z.array(projectItemShared);

export const projectItemLocale = z.strictObject({
  name: todo(),
  tagline: todo(),
  problem: todo(),
  solution: todo(),
  role: todo(),
  architecture: z.array(todo()),
});
export const projectsLocale = z.record(idSchema, projectItemLocale);

export type Project = z.infer<typeof projectItemShared> & z.infer<typeof projectItemLocale>;
