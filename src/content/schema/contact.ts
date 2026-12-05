import { z } from 'zod';
import { todo } from './common';

const fields = { name: todo(), email: todo(), message: todo() };

export const contactLocale = z.strictObject({
  cta: todo(),
  intro: todo(),
  form: z.strictObject({
    labels: z.strictObject(fields),
    placeholders: z.strictObject(fields),
    submit: todo(),
    sending: todo(),
    success: todo(),
    errors: z.strictObject({
      required: todo(),
      email: todo(),
      tooShort: todo(),
      tooLong: todo(),
      rateLimited: todo(),
      server: todo(),
      network: todo(),
    }),
  }),
  links: z.strictObject({ email: todo(), linkedin: todo(), github: todo(), phone: todo() }),
});

export type ContactContent = z.infer<typeof contactLocale>;
