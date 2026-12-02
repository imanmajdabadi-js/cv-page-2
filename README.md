# Iman Majdabadi — 3D scroll portfolio

Interactive, scroll-driven 3D portfolio built with Next.js (App Router), React, TypeScript,
Tailwind CSS v4, React Three Fiber, GSAP and Lenis. Bilingual: `en` (LTR) and `fa` (RTL).

## Prerequisites

- Node.js ≥ 22 (see `.nvmrc`)
- pnpm

## Scripts

| Script                            | Purpose                                                  |
| --------------------------------- | -------------------------------------------------------- |
| `pnpm dev`                        | Start the dev server                                     |
| `pnpm build`                      | Validate content, then production build                  |
| `pnpm start`                      | Serve the production build                               |
| `pnpm typecheck`                  | TypeScript check                                         |
| `pnpm lint`                       | ESLint (includes the no-audio guard)                     |
| `pnpm test`                       | Vitest unit/component tests                              |
| `pnpm test:e2e`                   | Playwright end-to-end tests                              |
| `pnpm content:check`              | Validate YAML content and list `TODO:` placeholders      |
| `pnpm format`                     | Prettier                                                 |
| `pnpm bundle:check`               | Initial-JS budget (run after `pnpm build`)               |
| `pnpm lhci` / `pnpm lhci:desktop` | Lighthouse CI, mobile / desktop (after `pnpm build`)     |
| `pnpm analyze`                    | Next bundle analyzer                                     |
| `pnpm assets:build`               | Optimise 3D models and textures (needs `toktx` for KTX2) |

## Architecture

```mermaid
flowchart LR
  YAML["content/ (shared + en + fa YAML, zod-validated)"] --> CP[ContentProvider]
  WP["WordPress (task 20, not built)"] -.-> CP
  CP --> RSC["Static pages /en /fa (Server Components)"]
  RSC --> DOM["Semantic DOM chapters (all text)"]
  RSC --> Scene["R3F canvas (lazy, shapes + light only)"]
  Scroll["Lenis + GSAP ScrollTrigger"] --> Store["zustand experience store"]
  Store --> DOM
  Store --> Scene
  Form["Contact form"] --> API["POST /api/contact (Node function)"]
  API --> Resend[Resend email]
```

Native document scroll drives everything (no scroll-jacking); the canvas never carries text.

## Editing content quick start

1. Edit YAML in `content/en`, `content/fa` or `content/shared` (see
   [`docs/conventions/content-editing.md`](./docs/conventions/content-editing.md)).
2. `pnpm content:check` validates it and lists `TODO:` placeholders (`CONTENT_STRICT=1` fails on them).
3. Open a PR; merge to `main` deploys.

## Editing content

All copy lives in YAML under [`/content`](./content) (`shared/`, `en/`, `fa/`). Never hard-code
text in components. Unknown facts use `TODO:` placeholders.

## Environment

Copy `.env.example` to `.env.local`. Without `RESEND_API_KEY` the contact API runs in mock mode in
development. Production variables and the deploy runbook: [`docs/deployment.md`](./docs/deployment.md).

## CI

`.github/workflows/ci.yml`: verify (content check, typecheck, lint, unit tests, build, bundle budget),
Playwright on chromium/webkit/firefox against a production build, Lighthouse CI, and `launch-check`
(`CONTENT_STRICT=1`, required before tagging `v1.0.0`). `smoke.yml` runs after a production deploy.

## Docs

- [`docs/README.md`](./docs/README.md) task index, [`docs/00-foundations.md`](./docs/00-foundations.md) rules
- [`docs/deployment.md`](./docs/deployment.md) Vercel, env vars, rollback, key rotation
- [`docs/CONTENT-CHECKLIST.md`](./docs/CONTENT-CHECKLIST.md) content still owed
- [`docs/conventions/`](./docs/conventions) content editing, RTL
- Reports: [QA](./docs/reports/qa-report.md), [adaptive](./docs/reports/adaptive-audit.md),
  [accessibility](./docs/reports/a11y-audit.md), [performance](./docs/reports/performance-audit.md)
