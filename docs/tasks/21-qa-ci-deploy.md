# 21 — QA, CI & Vercel deployment

## Goal

Ship it. Finish cross-browser and cross-device QA, harden CI, configure the Vercel production deployment (env, domain, headers, previews), and produce the QA report deliverables from RFP §4.5.

## Depends on

17, 18, 19 merged. The content checklist should be complete, or the owner must explicitly accept launching with remaining TODOs.

## Read first

- Foundations §1 (hosting), §9
- RFP §3.4, §4 deliverables 3 & 5
- `docs/CONTENT-CHECKLIST.md`

## Files owned

`.github/workflows/**`, `vercel.json` (only if needed), `next.config.ts` (security headers section), `docs/reports/qa-report.md` (new), `docs/deployment.md` (new), root `README.md` (final pass).

## Implementation notes

1. **CI pipeline** (extend task 01's workflow):
   - PRs run install → `content:check` → typecheck → lint → unit tests → build → Playwright (chromium, webkit, firefox; e2e + a11y specs) → Lighthouse CI (task 19) → upload reports.
   - On main: the same, and Vercel deploys production through its Git integration (or `vercel deploy --prebuilt` from Actions, whichever the owner prefers; document the choice).
   - A `launch-check` job that runs `CONTENT_STRICT=1 pnpm content:check`. It's required to pass before tagging `v1.0.0`.
2. **Vercel**:
   - Framework preset Next.js, Node 22, pnpm.
   - Env vars for Production and Preview: `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, optional `UPSTASH_*`, `CONTENT_SOURCE=yaml`. Previews use the preview URL as the site URL and a test inbox.
   - Domain plus `www` → apex redirect. HTTPS only.
   - Confirm `/en` and `/fa` are served statically from the edge cache and `/api/contact` runs as a Node function.
3. **Security headers** (`next.config.ts` `headers()`): `Content-Security-Policy` (self, plus `blob:` for workers, `data:`/`blob:` for images and textures, Resend not needed client-side; no `unsafe-eval` in production; nonce or hash for the theme inline script), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera=(), microphone=(), geolocation=(), and others not used). Verify the site still works with the CSP (WebGL, workers, fonts).
4. **Cross-browser/device QA**: execute the matrix from task 17 against the production preview, plus the latest two versions of Chrome, Edge, Firefox and Safari. Record the results in `docs/reports/qa-report.md`, which aggregates the adaptive, a11y and performance reports, the open issues and known limitations.
5. **Smoke tests on production**: a post-deploy GitHub Action hits `/en`, `/fa`, `/sitemap.xml` and `/robots.txt`, and a contact POST in a dedicated "test" mode (header `x-smoke-test: <secret>` → the route validates but does not send). Add that mode to task 16's route carefully: secret from env, constant-time compare.
6. **SEO launch checks**: submit the sitemap in Google Search Console (owner action; document it), and check hreflang, canonical, OG previews (LinkedIn Post Inspector) and JSON-LD validity.
7. **docs/deployment.md**: environments, env vars, how to deploy, roll back (Vercel instant rollback), rotate the Resend key, update content (edit YAML → PR → merge → auto deploy), and switch to WordPress later (task 20).
8. **Final README pass**: architecture overview diagram (Mermaid), scripts, a content-editing quick start, and links to all docs.

## Acceptance criteria

- [ ] CI is green on main with all jobs, and branch protection requires them (owner setting; document it).
- [ ] Production URL serves `/en` and `/fa` with all security headers, and securityheaders.com grade ≥ A.
- [ ] The contact form delivers a real email in production (owner verifies), and the smoke test mode works without sending.
- [ ] `docs/reports/qa-report.md` and `docs/deployment.md` exist and are complete.
- [ ] Lighthouse CI against production meets the targets.
- [ ] `CONTENT_STRICT=1` passes, or the owner has signed off on the remaining TODOs in the QA report.

## Out of scope

New features. WordPress (20).

## Definition of done

Foundations §9 + production deployed + reports committed.
