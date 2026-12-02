# Iman Majdabadi — 3D scroll portfolio

Interactive, scroll-driven 3D portfolio built with Next.js (App Router), React, TypeScript,
Tailwind CSS v4, React Three Fiber, GSAP and Lenis. Bilingual: `en` (LTR) and `fa` (RTL).

## Prerequisites

- Node.js ≥ 22 (see `.nvmrc`)
- pnpm

## Scripts

| Script               | Purpose                                             |
| -------------------- | --------------------------------------------------- |
| `pnpm dev`           | Start the dev server                                |
| `pnpm build`         | Validate content, then production build             |
| `pnpm start`         | Serve the production build                          |
| `pnpm typecheck`     | TypeScript check                                    |
| `pnpm lint`          | ESLint (includes the no-audio guard)                |
| `pnpm test`          | Vitest unit/component tests                         |
| `pnpm test:e2e`      | Playwright end-to-end tests                         |
| `pnpm content:check` | Validate YAML content and list `TODO:` placeholders |
| `pnpm format`        | Prettier                                            |

## Editing content

All copy lives in YAML under [`/content`](./content) (`shared/`, `en/`, `fa/`). Never hard-code
text in components. Unknown facts use `TODO:` placeholders.

## Docs

Start at [`docs/README.md`](./docs/README.md); decisions and rules are in
[`docs/00-foundations.md`](./docs/00-foundations.md).
