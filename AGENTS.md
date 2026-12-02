# Agent instructions

This repo is Iman Majdabadi's interactive 3D scroll-driven portfolio (Next.js · React · TypeScript · Tailwind · R3F · GSAP · Lenis).

Before doing anything:

1. Read `docs/00-foundations.md`. It holds the decisions, rules and shared contracts, and it wins every conflict.
2. Open `docs/README.md` and pick the task you've been assigned, or the next unblocked one.
3. Edit only the files your task owns.
4. Finish with `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.

Hard rules: no audio, no scroll-jacking, no blocking preloader, all text in the DOM (never only in WebGL), no hard-coded copy (use YAML in `/content` for both `en` and `fa`), and no invented facts about Iman (use `TODO:` placeholders).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
