import { z } from 'zod';
import { idSchema, monthSchema, orderSchema, todo } from './common';

// Reserved for a future blog (RFP §3.1 item 5). Both files hold empty collections and nothing renders them.
export const postItemShared = z.strictObject({
  id: idSchema,
  order: orderSchema,
  date: monthSchema,
  tags: z.array(todo()),
});
export const postsShared = z.array(postItemShared);

export const postItemLocale = z.strictObject({ title: todo(), excerpt: todo(), body: todo() });
export const postsLocale = z.record(idSchema, postItemLocale);

export type Post = z.infer<typeof postItemShared> & z.infer<typeof postItemLocale>;
