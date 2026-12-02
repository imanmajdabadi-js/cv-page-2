import type { FieldErrors, Resolver } from 'react-hook-form';
import type { ContactInput } from './schema';

/**
 * Client-side validation WITHOUT zod (~60 KB gzip kept out of the initial bundle). It mirrors the
 * rules of `contactSchema` (schema.ts); the server re-validates with zod and `clientValidation.test.ts`
 * asserts both agree. Error `type`s reuse zod's issue codes, which `errorKeyFor` maps to messages.
 */
export const CONTACT_LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 200 },
  message: { min: 10, max: 5000 },
} as const;

// Pragmatic address check (the server's stricter zod check is authoritative).
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;

type Issue = 'too_small' | 'too_big' | 'invalid_format';

export function checkContact(v: Partial<Record<keyof ContactInput, unknown>>) {
  const str = (x: unknown) => (typeof x === 'string' ? x : '');
  const name = str(v.name).trim();
  const email = str(v.email).trim();
  const message = str(v.message).trim();
  const errors: Partial<Record<'name' | 'email' | 'message' | 'company', Issue>> = {};
  const L = CONTACT_LIMITS;

  if (name.length < L.name.min) errors.name = 'too_small';
  else if (name.length > L.name.max) errors.name = 'too_big';

  if (email.length < 1 || !EMAIL.test(email)) errors.email = 'invalid_format';
  else if (email.length > L.email.max) errors.email = 'too_big';

  if (message.length < L.message.min) errors.message = 'too_small';
  else if (message.length > L.message.max) errors.message = 'too_big';

  if (str(v.company).length > 0) errors.company = 'too_big';
  const locale: ContactInput['locale'] | null =
    v.locale === 'en' || v.locale === 'fa' ? (v.locale as ContactInput['locale']) : null;
  return { errors, value: { name, email, message, company: str(v.company), locale } };
}

export const contactResolver: Resolver<ContactInput> = (values) => {
  const { errors, value } = checkContact(values);
  const keys = Object.keys(errors) as Array<keyof typeof errors>;
  if (keys.length === 0 && value.locale) {
    const ok: ContactInput = { ...value, locale: value.locale };
    return { values: ok, errors: {} };
  }
  const out: FieldErrors<ContactInput> = {};
  for (const k of keys) out[k] = { type: errors[k]!, message: errors[k]! };
  return { values: {}, errors: out };
};
