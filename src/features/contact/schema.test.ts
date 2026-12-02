import { describe, expect, it } from 'vitest';
import { contactSchema } from './schema';

const ok = { name: 'Al', email: 'a@b.co', message: '1234567890', locale: 'en' as const };

describe('contactSchema boundaries', () => {
  it('accepts minimum lengths', () => expect(contactSchema.safeParse(ok).success).toBe(true));
  it('name: 1 char too small, 100 ok, 101 too big', () => {
    expect(contactSchema.safeParse({ ...ok, name: 'A' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...ok, name: 'a'.repeat(100) }).success).toBe(true);
    expect(contactSchema.safeParse({ ...ok, name: 'a'.repeat(101) }).success).toBe(false);
  });
  it('message: 9 too small, 5000 ok, 5001 too big; trimmed first', () => {
    expect(contactSchema.safeParse({ ...ok, message: '123456789' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...ok, message: '  123456789  ' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...ok, message: 'a'.repeat(5000) }).success).toBe(true);
    expect(contactSchema.safeParse({ ...ok, message: 'a'.repeat(5001) }).success).toBe(false);
  });
  it('email: invalid and >200 rejected', () => {
    expect(contactSchema.safeParse({ ...ok, email: 'nope' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...ok, email: `${'a'.repeat(200)}@b.co` }).success).toBe(
      false,
    );
  });
  it('locale restricted; honeypot must be empty', () => {
    expect(contactSchema.safeParse({ ...ok, locale: 'de' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...ok, company: '' }).success).toBe(true);
    expect(contactSchema.safeParse({ ...ok, company: 'x' }).success).toBe(false);
  });
});
