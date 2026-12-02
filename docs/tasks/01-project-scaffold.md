# 01 — Project scaffold & tooling

## Goal

Create an empty but production-grade Next.js + TypeScript + Tailwind v4 repository: the directory layout from foundations §3, all tooling, scripts and CI. Every later task builds on it.

## Depends on

Nothing. This is the first task.

## Read first

- `docs/00-foundations.md` §1, §3, §9
- RFP §3.2 (lean dependencies), §4.3 (clean, documented, TypeScript)

## Files owned

`package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.prettierrc`, `.editorconfig`, `.nvmrc`, `.gitignore`, `.env.example`, `vitest.config.ts`, `vitest.setup.ts`, `playwright.config.ts`, `.github/workflows/ci.yml`, `src/app/globals.css` (Tailwind import only; task 04 adds tokens), the placeholder `src/app/layout.tsx` + `src/app/page.tsx` (replaced in 02/05), `src/i18n/config.ts`, `README.md` (repo root), and empty folders with `.gitkeep` per foundations §3.

## Implementation notes

1. If `git` is not initialized, run `git init`. Create the app with `pnpm create next-app` (App Router, TypeScript, Tailwind, ESLint, `src/` dir, import alias `@/*`), or hand-roll the equivalent. Remove boilerplate pages and assets.
2. TypeScript: `"strict": true`, `"noUncheckedIndexedAccess": true`, `"noImplicitOverride": true`. Allow importing `.glsl` files as strings: add a `declare module '*.glsl'` in `src/types/glsl.d.ts` and a webpack/turbopack raw loader rule in `next.config.ts` (`asset/source`). Verify it works with both `next dev` and `next build`.
3. Install the runtime deps now so the lockfile is settled early: `three @react-three/fiber @react-three/drei gsap @gsap/react lenis zustand zod next-intl yaml server-only clsx tailwind-merge maath detect-gpu resend react-hook-form @hookform/resolvers`. Dev deps: `@types/three vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @playwright/test @axe-core/playwright prettier prettier-plugin-tailwindcss tsx @lhci/cli`.
4. Scripts in `package.json`:
   ```json
   {
     "dev": "next dev",
     "build": "pnpm content:check && next build",
     "start": "next start",
     "typecheck": "tsc --noEmit",
     "lint": "next lint || eslint .",
     "format": "prettier --write .",
     "test": "vitest run",
     "test:watch": "vitest",
     "test:e2e": "playwright test",
     "content:check": "tsx scripts/content-check.ts",
     "lhci": "lhci autorun"
   }
   ```
   Until task 03 lands, `scripts/content-check.ts` is a stub that exits 0 and prints "content layer not yet implemented".
5. ESLint: Next core-web-vitals + TypeScript rules. Add a rule (`no-restricted-imports`) that bans `fs`, `yaml` and `@/content/providers/*` inside `src/components/**`, `src/scene/**` and `*.client.tsx`. Add a lint rule or test that fails on the strings `<audio`, `new Audio(`, `AudioContext` anywhere in `src/` (foundations §1, no audio).
6. `src/i18n/config.ts`: `export const locales = ['en','fa'] as const; export type Locale = typeof locales[number]; export const defaultLocale: Locale = 'en'; export const localeDir: Record<Locale,'ltr'|'rtl'> = { en: 'ltr', fa: 'rtl' };`
7. Vitest uses jsdom, globals and the Testing Library jest-dom setup. Playwright projects: chromium (desktop 1440×900), webkit (iPhone 14 emulation), firefox. Base URL `http://localhost:3000`. `webServer` runs `pnpm build && pnpm start` in CI and `pnpm dev` locally.
8. `.env.example`: `CONTENT_SOURCE=yaml`, `CONTENT_STRICT=0`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`, `RESEND_API_KEY=`, `CONTACT_TO_EMAIL=`, `CONTACT_FROM_EMAIL=`, `UPSTASH_REDIS_REST_URL=`, `UPSTASH_REDIS_REST_TOKEN=`, `WORDPRESS_GRAPHQL_URL=`.
9. CI (`.github/workflows/ci.yml`) runs on push/PR: pnpm install (cached) → typecheck → lint → test → build → Playwright (chromium only) with report artifact upload.
10. Root `README.md`: what the project is, prerequisites, scripts, how to edit content (point to `/content` and `docs/`), and a link to `docs/README.md`.
11. Add one trivial Vitest test and one Playwright smoke test (page returns 200), so the pipelines are proven green.

## Acceptance criteria

- [ ] `pnpm install && pnpm typecheck && pnpm lint && pnpm test && pnpm build` succeeds on a clean clone.
- [ ] `pnpm test:e2e` runs the smoke test green on chromium.
- [ ] A `.glsl` file imported as a string works in dev and build.
- [ ] ESLint fails if a component imports `fs` or `yaml`.
- [ ] The no-audio check fails if `new Audio(` is added anywhere in `src/`.
- [ ] Folder layout matches foundations §3 (empty folders contain `.gitkeep`).
- [ ] CI workflow is valid YAML and covers all steps listed above.

## Tests

- `src/lib/__tests__/sanity.test.ts` (trivial)
- `e2e/smoke.spec.ts` (GET `/` → 200)

## Out of scope

Routing per locale (02), content (03), tokens (04), any UI.

## Definition of done

Foundations §9.
