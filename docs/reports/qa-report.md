# QA report (task 21)

Date of run: 2026-12-02. Scope: whole site, `en` and `fa`. **Nothing was deployed to Vercel, so no
production or preview-URL verification exists.** All results are from a local production build
(`pnpm build && pnpm start`, Next 16.4.6) on one macOS machine.

## Verdict

Ready for an owner-driven staging deploy and real-device pass. **Not signed off for launch**: the real
device/browser matrix, screen reader pass, GPU frame rates, securityheaders.com grade and a real
email delivery are all unverified (see below), and content is incomplete.

## What was verified

| Area | Result | Evidence |
| --- | --- | --- |
| Typecheck, lint, unit tests, build | pass | `pnpm typecheck && pnpm lint && pnpm test && pnpm build` |
| Bundle budget | pass (hard 200 KB gzip; 170 KB target not met, see performance audit) | `pnpm bundle:check` |
| E2E, Chromium, production build (`CI=1`) | all pass; 1 test flaked once and passed on retry (`adaptive.spec.ts` WebGL context-loss; reads the GL context right after canvas attach) | `CI=1 pnpm test:e2e --project=chromium` |
| Security headers + CSP in a production build | present on pages and `/api/contact`; no CSP violations on `/en` and `/fa`; theme script ran, fonts (`next/font`) loaded, canvas mounted, states worker and Draco path not blocked | `e2e/security-headers.spec.ts` |
| Contact flow on a production build | form, no-JS POST/redirect and error states pass under `CONTACT_E2E_MOCK=1` | `e2e/contact.spec.ts` |
| Lighthouse CI (local `next start`, mobile + desktop, 3 runs) | assertions pass (targets in `lighthouserc*.json`) | `pnpm lhci`, `pnpm lhci:desktop`; numbers in the performance audit |
| Smoke mode of the contact route | unit-tested: valid secret validates and never sends, wrong secret falls through to the Origin check, payload still validated, disabled when `SMOKE_TEST_SECRET` unset or shorter than 16 chars | `src/app/api/contact/route.test.ts` |

Aggregated sub-reports: [adaptive](./adaptive-audit.md), [accessibility](./a11y-audit.md),
[performance](./performance-audit.md).

## Test-only contact mock (decision)

CI serves a production build with no Resend key, where the route would answer `not_configured`. The
route's mock mode is now allowed outside production **or** when `CONTACT_E2E_MOCK=1` is set, and in
both cases only if `RESEND_API_KEY` is unset. It is ignored when `VERCEL_ENV=production`. A deployment
with a real key can never be mocked. The flag is set only in `playwright.config.ts` for CI. Origin
checks stay strict (CI sets `NEXT_PUBLIC_SITE_URL=http://localhost:3000`). Residual risk: a Vercel
*Preview* with the flag and no key would mock; the docs say never to set it there.

## CSP trade-offs

`script-src` has `'unsafe-inline'` (static pages cannot carry nonces; Next bootstrap, ThemeScript and
JSON-LD are inline) and `'wasm-unsafe-eval'` (Draco/Basis). No `unsafe-eval` in production. This is a
weaker XSS posture than a nonce/strict-dynamic CSP, accepted to keep pages static and edge-cached.
Everything else is same-origin. Third-party additions (analytics, embeds) will need CSP changes.

## Not verified (honest list)

| Item | Why |
| --- | --- |
| Firefox and WebKit (Playwright `webkit` iPhone 14, `firefox`) | Browsers not installed on the QA machine; CI is configured to run them but **they have never been run**. Expect possible failures (WebGL in headless WebKit/Firefox, `Lenis`, layout) that need triage on first CI run |
| Latest two versions of Chrome, Edge, Firefox, Safari (desktop + iOS Safari, Android Chrome) | No real browsers/devices; only Playwright Chromium (headless, SwiftShader software GL) |
| Real-device matrix from task 17 (iPhone, Pixel, low-end Android, iPad) | No devices |
| Real GPU FPS, scroll frame times, thermal behaviour, tier threshold tuning | No GPU/devices; embedded pane throttles rAF |
| KTX2 textures in a browser, Draco through DRACOLoader in a browser | Not produced/measured (see performance audit); CSP allows both paths but only Draco-free scenes were exercised |
| Screen readers: VoiceOver (macOS/iOS), NVDA/JAWS, TalkBack; Persian voices | Manual pass owed (see a11y audit) |
| securityheaders.com grade (target A), SSL Labs, HSTS in a real HTTPS context | Needs a public HTTPS URL; local run is HTTP |
| Lighthouse against production / Vercel edge | No deployment |
| Static edge caching of `/en` `/fa`, `/api/contact` as a Node function, `www` to apex redirect | Vercel behaviours; confirm after first deploy (`docs/deployment.md`) |
| Real email delivery via Resend; rotation procedure | Needs owner's Resend account; only mocked/unit-tested |
| `smoke.yml` and `ci.yml` as actually executed on GitHub | Workflow files written, YAML not run on GitHub; `deployment_status` trigger depends on Vercel's GitHub integration reporting environment `Production` |
| Branch protection | Owner GitHub setting (documented) |
| Search Console sitemap submission, LinkedIn Post Inspector, OG image, JSON-LD validator | Owner actions after launch; JSON-LD presence and hreflang covered by e2e, validity not checked with external validators |

## Open issues and known limitations

- **Content incomplete**: `CONTENT_STRICT=1 pnpm content:check` **fails**: 195 `TODO:` placeholders and 11 `fa` files still `_meta.status: draft` (Persian copy needs native review). CI `launch-check` is therefore red by design until the owner finishes `docs/CONTENT-CHECKLIST.md` or explicitly accepts launching with TODOs (record that sign-off here).
- Initial JS 193 KB gzip vs 170 KB target (performance audit).
- Header controls under the 44 px touch goal at 390 px (adaptive audit); pass the 24 px WCAG 2.5.8 minimum.
- `?webgl=0` never detects the tier (cosmetic, adaptive audit).
- Task 20 (WordPress provider) not implemented; `CONTENT_SOURCE=yaml` only.
- HSTS has no `preload`; CSP allows inline scripts (above).
- The rate limiter is per-instance in memory unless Upstash is configured.

## Owner sign-off

- [ ] Real-device/browser pass done (list devices):
- [ ] Screen reader pass done:
- [ ] Production Lighthouse + securityheaders.com recorded:
- [ ] Real contact email received:
- [ ] Remaining content TODOs accepted or resolved:
