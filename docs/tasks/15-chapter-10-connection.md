# 15 — Chapter 10: The Final Connection & contact form UI

## Goal

Close the story. All prior paths, orbits and lines converge into the motif's final resolved form as the camera pulls back. The closing CTA appears, with direct links (Email, LinkedIn, GitHub) and a fully functional, accessible, bilingual contact form with real validation, submission states, success confirmation and error handling.

## Depends on

05, 08. Live submission needs **16** (build against its contract below; mock with MSW or a local stub until 16 lands).

## Read first

- Foundations §2, §6.3 row 10, §8
- [`_chapter-checklist.md`](./_chapter-checklist.md)
- [`16-contact-api.md`](./16-contact-api.md) (the API contract)
- RFP §2 row 10, §3.4 (keyboard for the contact form)

## Files owned

`src/chapters/10-connection/**`, `src/scene/motif/states/resolved.ts`, `src/features/contact/ContactForm.tsx`, `src/features/contact/client.ts`, YAML: `content/*/contact.yaml`, `ui.yaml` keys `contact.*`. **Shared with 16:** `src/features/contact/schema.ts` (16 owns it; consume it, don't redefine it).

## Implementation notes

### Scene

- Motif: `calm → resolved`. Tune `resolved.ts` so the form clearly feels like the matured version of chapter 01's `seed`: symmetric, refined, bright core.
- **Convergence**: in `SceneExtras.tsx`, faint echoes of earlier chapters (a thin ring fragment from the orbit, 2–3 line strips from the bootcamp, a few planar slivers from the layers) travel inward and dissolve into the motif during progress 0–0.6. They are cheap: lines and planes only, and only on tier `high`/`medium`.
- Camera pulls back (z 8 → 16) and rises slightly, ending on a calm, centered composition with room for the form.
- Lighting brightens slightly toward the end (key 1.2×).

### DOM

- **CTA** heading (`contact.cta`, "Let's Build Something Meaningful." in `en`, the Persian equivalent from `fa/contact.yaml`) in the display font, very large, revealed word by word by progress.
- `contact.intro` paragraph.
- **Direct links**: `mailto:` email, LinkedIn and GitHub (URLs from `shared/site.yaml`; hide any that are null). Each link has inline SVG icons and visible text labels. External links open in a new tab with `rel="noopener noreferrer"` and a screen-reader hint.
- **Contact form** (`ContactForm.tsx`, client) built with `react-hook-form` + `zodResolver(contactSchema)` from `src/features/contact/schema.ts`:
  - Fields: name, email, message (textarea with a character counter using localized digits), plus a hidden honeypot field `company` (`tabIndex={-1}`, `autoComplete="off"`, visually hidden, `aria-hidden`).
  - Labels are always visible (no placeholder-only labels). `aria-invalid`, `aria-describedby` linking to the error text, and errors shown on blur and on submit. On submit with errors, focus moves to the first invalid field.
  - Error messages are localized: map zod issue codes to `contact.form.errors.*` from YAML. Never show raw zod messages.
  - States: `idle → submitting` (button disabled with `aria-busy`, a spinner, label `form.sending`) `→ success | error`.
  - **Success**: replace the form with a confirmation panel (`form.success`). Focus moves to its heading, and an `aria-live="polite"` region announces it. Offer a "Send another message" button that resets the form.
  - **Error**: keep the user's input. Show an alert (`role="alert"`) with the message for the error code (`validation` maps server field errors onto fields; `rate_limited`, `server`, `network`). Offer retry.
  - Send `locale` with the payload. The form must also work as a **progressive enhancement** baseline: `<form method="post" action="/api/contact">`, which task 16 handles (redirect back with `?sent=1` / `?error=…`, and this component reads those params to show the state when JS is off).
- `client.ts`: `submitContact(data): Promise<ContactResult>` uses `fetch` with a 15 s timeout (`AbortController`) and maps responses to a discriminated union per the contract in task 16. A network failure or timeout gives `{ ok: false, code: 'network' }`.
- Footer line at the end: © year (localized digits), name, and a "Back to top" link (`#entrance`).

### Mobile / low tier

The form is full-width with large touch targets (≥ 44 px), and the correct `inputmode`/`type="email"` and `autocomplete` attributes (`name`, `email`). The motif resolves behind it with reduced count, and the convergence echoes are off.

## Acceptance criteria

- [ ] Motif ends in the `resolved` form, reading as the culmination of `seed`. Earlier motifs visibly converge on `high`. Reversible.
- [ ] CTA, links and form are fully localized in `en` and `fa`. The form is right-to-left in `fa`, while the email field stays `dir="ltr"`.
- [ ] Client validation: empty or invalid fields show localized messages, focus goes to the first invalid field, and screen readers announce errors.
- [ ] Submission states visibly and audibly change: submitting, then success (focus on the confirmation), or an error alert with input preserved.
- [ ] Honeypot is not reachable by keyboard and not announced.
- [ ] With JS disabled, the form posts and the redirect shows a success or error message.
- [ ] Null social URLs are hidden.
- [ ] All items in `_chapter-checklist.md`.

## Tests

- Component (Vitest + Testing Library, `fetch` mocked): validation messages per locale, focus management, submitting → success, submitting → each error code, the network timeout path, and the honeypot not in the tab order.
- E2E: `e2e/contact.spec.ts` covers the full keyboard-only fill and submit against the API in mock mode (task 16's dev behavior), the JS-disabled post, and an axe scan in success and error states.

## Out of scope

The server route, email sending and rate limiting (16).

## Definition of done

Foundations §9 + `_chapter-checklist.md`.
