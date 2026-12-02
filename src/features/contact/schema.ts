import { z } from 'zod';

// Isomorphic: shared by the client form (task 15) and the route handler. No server imports.
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(200),
  message: z.string().trim().min(10).max(5000),
  company: z.string().max(0).optional(), // honeypot, must be empty
  locale: z.enum(['en', 'fa']),
});
export type ContactInput = z.infer<typeof contactSchema>;
