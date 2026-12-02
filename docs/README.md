# Iman Majdabadi — 3D Scroll Portfolio: Build Plan

These docs turn the RFP ([`../iman_majdabadi_portfolio_request_for_proposal_rfp.md`](../iman_majdabadi_portfolio_request_for_proposal_rfp.md)) into tasks an agent can pick up and implement one at a time.

**Stack:** Next.js (App Router) · React · TypeScript · Tailwind CSS v4 · three.js / React Three Fiber · GSAP ScrollTrigger · Lenis · zustand · zod · next-intl · YAML content (en / fa) · Resend.

## Start here

1. Read [`00-foundations.md`](./00-foundations.md). It holds the decisions, rules, shared contracts, content model and creative direction.
2. Pick the lowest-numbered task whose dependencies are done (see the graph below).
3. Follow that task file. Edit only the files it owns.
4. Meet the definition of done (foundations §9).

Chapter tasks (09–15) also share a checklist: [`tasks/_chapter-checklist.md`](./tasks/_chapter-checklist.md). It covers themes, RTL, tiers, reduced motion and keyboard access.

Content still owed by the site owner (photos, logos, real copy, Persian review) is tracked in [`CONTENT-CHECKLIST.md`](./CONTENT-CHECKLIST.md).

## Task index

| #   | Task                                                                                               | Depends on                  | Phase       |
| --- | -------------------------------------------------------------------------------------------------- | --------------------------- | ----------- |
| 01  | [Project scaffold & tooling](./tasks/01-project-scaffold.md)                                       | —                           | Foundation  |
| 02  | [i18n routing & RTL (en / fa)](./tasks/02-i18n-rtl.md)                                             | 01                          | Foundation  |
| 03  | [YAML content layer & schemas](./tasks/03-content-layer-yaml.md)                                   | 01                          | Foundation  |
| 04  | [Theme system (dark / light)](./tasks/04-theme-system.md)                                          | 01                          | Foundation  |
| 05  | [App shell, semantic DOM layer & SEO](./tasks/05-shell-semantic-seo.md)                            | 02, 03, 04                  | Foundation  |
| 06  | [Scroll engine & experience store](./tasks/06-scroll-engine-store.md)                              | 01                          | Engine      |
| 07  | [3D scene foundation, timeline, tiers & fallbacks](./tasks/07-scene-foundation.md)                 | 04, 06                      | Engine      |
| 08  | [Central motif "Lattice" & morph system](./tasks/08-motif-system.md)                               | 07                          | Engine      |
| 09  | [Chapters 01–03: Entrance, Hero, First Transformation](./tasks/09-chapters-01-03-entrance-hero.md) | 05, 08                      | Chapters    |
| 10  | [Chapters 04–05: Law to Logic, Bootcamp](./tasks/10-chapters-04-05-law-bootcamp.md)                | 05, 08                      | Chapters    |
| 11  | [Chapter 06: Professional Orbit](./tasks/11-chapter-06-orbit.md)                                   | 05, 08                      | Chapters    |
| 12  | [Chapter 07: Project Universe](./tasks/12-chapter-07-projects.md)                                  | 05, 08                      | Chapters    |
| 13  | [Chapter 08: Engineering Layers](./tasks/13-chapter-08-layers.md)                                  | 05, 08                      | Chapters    |
| 14  | [Chapter 09: Human Side](./tasks/14-chapter-09-human.md)                                           | 05, 08                      | Chapters    |
| 15  | [Chapter 10: Final Connection & contact form UI](./tasks/15-chapter-10-connection.md)              | 05, 08 (16 for live submit) | Chapters    |
| 16  | [Contact API route](./tasks/16-contact-api.md)                                                     | 01, 03                      | Backend     |
| 17  | [Responsive tiers & reduced-motion audit](./tasks/17-adaptive-audit.md)                            | 09–15                       | Hardening   |
| 18  | [Accessibility audit](./tasks/18-a11y-audit.md)                                                    | 09–15                       | Hardening   |
| 19  | [Performance & 3D asset pipeline](./tasks/19-performance-assets.md)                                | 09–15                       | Hardening   |
| 20  | [WordPress headless provider (deferred)](./tasks/20-wordpress-provider.md)                         | 03                          | CMS (later) |
| 21  | [QA, CI & Vercel deployment](./tasks/21-qa-ci-deploy.md)                                           | 17, 18, 19                  | Launch      |

## Dependency graph / parallelism

```
01 ─┬─ 02 ─┐
    ├─ 03 ─┼─ 05 ─┐
    ├─ 04 ─┘      │
    │    └─┐      │
    ├─ 06 ─┴─ 07 ─ 08 ─┴─► 09 · 10 · 11 · 12 · 13 · 14 · 15   (all parallel)
    │                                         │
    └─ 16 (needs 03) ─────────────────────────┘ (15 wires to 16)
                                              ▼
                              17 · 18 · 19 (parallel) ─► 21
03 ─► 20 (any time later; not required for launch)
```

- After 01: **02, 03, 04, 06** can run in parallel. **16** can start once 03 is done.
- After 05 + 08: **09–15** can all run in parallel, because each owns only its chapter folder and its motif state file(s).
- 17–19 are **audits**. Each chapter task already has to satisfy themes, RTL, tiers, reduced motion and keyboard access.

## Chapter → task → motif map

| Chapter                 | Id               | Task | Motif state file(s) owned |
| ----------------------- | ---------------- | ---- | ------------------------- |
| 01 Digital Entrance     | `entrance`       | 09   | `seed.ts`                 |
| 02 Hero Identity        | `hero`           | 09   | `structure.ts`            |
| 03 First Transformation | `transformation` | 09   | `unfold.ts`               |
| 04 Law to Logic         | `law-to-logic`   | 10   | `grid.ts`, `network.ts`   |
| 05 Bootcamp Moment      | `bootcamp`       | 10   | `converge.ts`             |
| 06 Professional Orbit   | `orbit`          | 11   | `ring.ts`                 |
| 07 Project Universe     | `projects`       | 12   | `constellation.ts`        |
| 08 Engineering Layers   | `layers`         | 13   | `stack.ts`                |
| 09 Human Side           | `human`          | 14   | `calm.ts`                 |
| 10 Final Connection     | `connection`     | 15   | `resolved.ts`             |
