import { describe, expect, it } from 'vitest';
import { checkContact } from './clientValidation';
import { contactSchema } from './schema';

const ok = { name: 'Al', email: 'a@b.co', message: '1234567890', company: '', locale: 'en' };
const cases: Array<[string, Partial<typeof ok>]> = [
  ['valid', {}],
  ['name 1', { name: 'A' }],
  ['name 100', { name: 'a'.repeat(100) }],
  ['name 101', { name: 'a'.repeat(101) }],
  ['name whitespace', { name: '   ' }],
  ['message 9', { message: '123456789' }],
  ['message padded 9', { message: '  123456789  ' }],
  ['message 5000', { message: 'a'.repeat(5000) }],
  ['message 5001', { message: 'a'.repeat(5001) }],
  ['email bad', { email: 'nope' }],
  ['email empty', { email: '' }],
  ['email too long', { email: `${'a'.repeat(200)}@b.co` }],
  ['email padded', { email: '  a@b.co ' }],
  ['honeypot', { company: 'x' }],
];

describe('client validation mirrors contactSchema', () => {
  it.each(cases)('%s', (_label, patch) => {
    const input = { ...ok, ...patch };
    const client = Object.keys(checkContact(input).errors).length === 0;
    expect(client).toBe(contactSchema.safeParse(input).success);
  });
});
