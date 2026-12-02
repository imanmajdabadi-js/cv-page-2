# Deployment (Vercel)

Hosting is Vercel (foundations §1). Nothing in the app is Vercel-only except the optional
`VERCEL_ENV` guard in the contact route and this document. **No deployment has been performed yet**;
everything below is the runbook, not a record.

## Environments

| Environment | Branch / trigger | Site URL (`NEXT_PUBLIC_SITE_URL`) | Contact inbox |
| --- | --- | --- | --- |
| Production | `main` (Vercel Git integration, auto deploy) | `https://<apex-domain>` | real inbox |
| Preview | every PR / branch | the preview URL (set per environment, see below) | a test inbox |
| Local | `pnpm dev` | `http://localhost:3000` | none: mock mode logs a redacted line |

Deploy choice: **Vercel's Git integration** (no `vercel deploy --prebuilt` from Actions). GitHub Actions
(`.github/workflows/ci.yml`) is the quality gate; Vercel builds independently. To make CI a hard gate
for production, enable branch protection (below) so only green PRs reach `main`.

## Project settings

- Framework preset: Next.js. Node.js version 22.x. Package manager: pnpm (detected from `pnpm-lock.yaml`).
- Build command: default (`pnpm build` runs decoder copy, `content:check`, then `next build`).
- Domain: add the apex and `www`; set `www` to redirect (308) to the apex. HTTPS only (Vercel
  default). The app also sends HSTS.
- `NEXT_PUBLIC_SITE_URL` is inlined at build time and drives canonical/hreflang/OG/sitemap and the
  contact route's Origin allow-list. For Preview, set it to the preview host (Vercel exposes
  `VERCEL_URL`, but it has no scheme; simplest is a fixed preview alias or a build-time
  `NEXT_PUBLIC_SITE_URL=https://$VERCEL_URL` override in the project's preview env).

## Environment variables

Set in Project Settings, Environment Variables, for Production and Preview separately.

| Variable | Prod | Preview | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | required | required | Origin with scheme, no trailing slash |
| `CONTENT_SOURCE` | `yaml` | `yaml` | `wordpress` only after task 20 |
| `RESEND_API_KEY` | required | test key | Without it, production returns `not_configured` (500) and shows the form error |
| `CONTACT_TO_EMAIL` | required | test inbox | |
| `CONTACT_FROM_EMAIL` | required | required | Sender on a Resend-verified domain |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | optional | optional | Durable rate limiting; otherwise in-memory per instance |
| `SMOKE_TEST_SECRET` | required for smoke job | optional | 16+ random chars; also add as a GitHub Actions secret of the same name |
| `CONTACT_E2E_MOCK` | **never set** | **never set** | CI-only. Ignored when `VERCEL_ENV=production` |

`CONTENT_STRICT` is only for `pnpm content:check` (CI `launch-check`); do not set it on Vercel while
`TODO:` placeholders remain, or the build fails.

## Security headers

Defined in `next.config.ts` (`securityHeaders`, production builds only; dev needs `unsafe-eval` and
HMR websockets): CSP, HSTS (2 years, `includeSubDomains`, **no `preload`**: submit to the preload
list only once all subdomains are HTTPS-only), `X-Content-Type-Options`, `X-Frame-Options`,
`Referrer-Policy`, `Cross-Origin-Opener-Policy`, `Permissions-Policy`.

CSP trade-off: pages are statically generated, so per-request nonces are impossible, and the Next
bootstrap, the theme script and JSON-LD are inline. `script-src` therefore includes `'unsafe-inline'`;
there is no `'unsafe-eval'` (only `'wasm-unsafe-eval'` for the self-hosted Draco/Basis decoders).
Everything else is `'self'` (plus `blob:`/`data:` for workers, textures and images); `frame-ancestors
'none'`, `object-src 'none'`, `media-src 'none'`. Hash-based script allow-listing would tighten this
but Next's bootstrap inline scripts change every build. Expect securityheaders.com to flag the
`unsafe-inline` but still grade A; **confirm the grade on the real domain** (not done).

## How to deploy

1. Merge a PR to `main` (CI green). Vercel builds and promotes to Production automatically.
2. The `Production smoke test` workflow runs on the successful `deployment_status`: `/en`, `/fa`,
   `/sitemap.xml`, `/robots.txt` return 200, security headers present, and a contact POST with
   `x-smoke-test: <secret>` validates without sending. Run it manually with the *Run workflow* button
   (`url` input) against any deployment.
3. First launch only: tag `v1.0.0` **after** `CONTENT_STRICT=1 pnpm content:check` (job `launch-check`) is
   green, or the owner signs off on remaining TODOs in `docs/reports/qa-report.md`.

Branch protection (owner setting, GitHub, `main`): require pull requests; required status checks
`verify`, `e2e (chromium)`, `e2e (webkit)`, `e2e (firefox)`, `lighthouse`; require branches up to date.
`launch-check` is intentionally not required on branches.

## Roll back

Vercel dashboard, Deployments, pick the last good Production deployment, "Instant Rollback" (or `vercel
rollback <url>`). Then revert the bad commit on `main`. Env var changes need a redeploy to apply.

## Rotate the Resend key

1. Resend dashboard: create a new API key (sending access, restricted to the verified domain).
2. Vercel: update `RESEND_API_KEY` for Production (and Preview), redeploy.
3. Submit a test message on the live form and confirm delivery, then delete the old key in Resend.

## Update content

Edit YAML under `content/` (see `docs/conventions/content-editing.md`), open a PR (CI runs
`content:check`), merge: Vercel redeploys. Persian files still marked `_meta: { status: draft }` need
native review before launch.

## Switch to WordPress later (task 20)

Not implemented. When it lands: set `CONTENT_SOURCE=wordpress` and `WORDPRESS_GRAPHQL_URL`, keep the
YAML as fallback, and add a revalidation webhook. Follow `docs/tasks/20-wordpress-provider.md`.

## Runtime topology to confirm after the first deploy

- `/en` and `/fa` are statically generated (`● SSG` in the build output) and served from the edge
  cache; `/api/contact` is a Node.js function (`runtime = 'nodejs'`, `force-dynamic`). Check with
  `curl -I` (`x-vercel-cache: HIT` on the second request).
- The locale proxy (`src/proxy.ts`) redirects `/` by `Accept-Language`.

## Owner actions after launch (SEO)

1. Google Search Console: verify the domain, submit `https://<domain>/sitemap.xml`.
2. Check hreflang (`en`, `fa`, `x-default`) and canonical in page source.
3. LinkedIn Post Inspector / Facebook Sharing Debugger on `/en` and `/fa` for OG previews (needs a
   real OG image, see content checklist).
4. Validate JSON-LD with the Schema.org validator / Rich Results Test.
5. Run securityheaders.com and Lighthouse CI against production.
