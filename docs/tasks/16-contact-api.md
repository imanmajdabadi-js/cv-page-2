# 16 — Contact API route

## Goal

A secure, serverless `POST /api/contact` that validates input with the same zod schema as the client, filters spam (honeypot + rate limit), sends the message by email via Resend, and returns typed, localizable result codes. It also supports a no-JS form post.

## Depends on

01, 03 (for localized email subject strings, optional)

## Read first

- Foundations §1 (contact, hosting), §2 rule 4 (no real addresses invented)
- RFP §2 row 10, §3.1 item 7 (form submission logs; WP logging comes later in task 20)

## Files owned

`src/app/api/contact/route.ts`, `src/features/contact/schema.ts`, `src/features/contact/server/**` (`send.ts`, `rateLimit.ts`, `templates.ts`), `src/features/contact/types.ts`, `.env.example` (contact keys only).

## Contract (task 15 builds against this, so do not change it without updating 15)

```ts
// src/features/contact/schema.ts (isomorphic, no server imports)
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(200),
  message: z.string().trim().min(10).max(5000),
  company: z.string().max(0).optional(), // honeypot, must be empty
  locale: z.enum(['en', 'fa']),
});
export type ContactInput = z.infer<typeof contactSchema>;

// src/features/contact/types.ts
export type ContactErrorCode =
  'validation' | 'rate_limited' | 'server' | 'not_configured' | 'network';
export type ContactResult =
  | { ok: true }
  | {
      ok: false;
      code: ContactErrorCode;
      fieldErrors?: Partial<Record<keyof ContactInput, string[]>>;
    };
```

| Situation                    | Status | Body                                                                                                   |
| ---------------------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| Success                      | 200    | `{ ok: true }`                                                                                         |
| Honeypot filled              | 200    | `{ ok: true }` (silently dropped, nothing sent)                                                        |
| Invalid input                | 400    | `{ ok: false, code: 'validation', fieldErrors }` (zod issue **codes**, not messages, e.g. `too_small`) |
| Rate limited                 | 429    | `{ ok: false, code: 'rate_limited' }` + `Retry-After`                                                  |
| Missing config in production | 500    | `{ ok: false, code: 'not_configured' }`                                                                |
| Resend failure               | 502    | `{ ok: false, code: 'server' }`                                                                        |

`network` is produced only client-side.

## Implementation notes

1. `route.ts`: `export const runtime = 'nodejs'`, `export const dynamic = 'force-dynamic'`. Accept `application/json` and `application/x-www-form-urlencoded` (the no-JS post). For form posts, respond with `303` redirecting to `/{locale}?sent=1#connection` or `/{locale}?error=<code>#connection`.
2. Reject bodies over 16 KB (413). Reject other methods (405). Check the `Origin`/`Referer` header against `NEXT_PUBLIC_SITE_URL` (and localhost in dev). A mismatch returns 403.
3. **Rate limit** (`rateLimit.ts`): 5 requests / 10 min per IP (from `x-forwarded-for`, first value), plus 50 / day globally. If `UPSTASH_REDIS_REST_URL`/`TOKEN` are set, use `@upstash/ratelimit` + `@upstash/redis` (justify the dependency in the PR). Otherwise fall back to an in-memory sliding window, and document that it's best-effort per serverless instance. Put the interface behind `checkRateLimit(key): Promise<{ ok: boolean; retryAfter?: number }>` so it's swappable.
4. **Send** (`send.ts`): Resend with `RESEND_API_KEY`, from `CONTACT_FROM_EMAIL`, to `CONTACT_TO_EMAIL`, with `replyTo` set to the sender's email. Subject: `[Portfolio] New message from {name}`. Send plain text + simple HTML (`templates.ts`), and escape all user input. Include locale, timestamp (ISO) and a user-agent summary. Never log the message body or email in production logs. Log only a request id and the outcome.
5. **Dev / missing config**: when `RESEND_API_KEY` is missing and `NODE_ENV !== 'production'`, log the would-be email (redacted) to the server console and return `{ ok: true }` (mock mode, used by task 15's e2e). In production, return `not_configured`.
6. Hook point for task 20: after a successful send, call `await logSubmission(input)` from `src/features/contact/server/log.ts`. That's a no-op for now; it will post to WordPress later. Failures there must not fail the request.
7. Add the contact env vars to `.env.example` with comments.

## Acceptance criteria

- [ ] Valid JSON post → 200 `{ ok: true }`. In dev without a key, the redacted email is logged.
- [ ] Each invalid field → 400 with `fieldErrors` holding zod codes for that field.
- [ ] Filled honeypot → 200 and nothing sent (assert the send mock was not called).
- [ ] 6th request from the same IP within 10 min → 429 with `Retry-After`.
- [ ] Wrong `Origin` → 403. GET → 405. Body over 16 KB → 413.
- [ ] Form-encoded post → 303 redirect to the right locale URL with `sent=1` or `error=…`.
- [ ] User input is HTML-escaped in the email template (test with `<script>`).
- [ ] No message bodies or emails in logs when `NODE_ENV=production`.

## Tests

Unit/integration with Vitest: call the route handler directly with `Request` objects, with Resend and the rate limiter mocked. Cover every row of the contract table plus the escape test. `schema.ts` tests use boundary lengths.

## Out of scope

The form UI (15), WordPress logging (20).

## Definition of done

Foundations §9.
