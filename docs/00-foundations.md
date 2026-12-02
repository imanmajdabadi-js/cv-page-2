# 00 — Foundations (read this before every task)

This is the single source of truth for decisions, contracts and conventions. Each task file in `docs/tasks/` assumes you have read this document. If a task and this file disagree, **this file wins**. Raise the conflict in your PR description rather than diverging silently.

Source brief: [`../iman_majdabadi_portfolio_request_for_proposal_rfp.md`](../iman_majdabadi_portfolio_request_for_proposal_rfp.md) (the "RFP").

---

## 1. Decisions (already made, do not re-open)

| Topic              | Decision                                                                                                                                                                                                          |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework          | **Next.js (latest stable, App Router) + React + TypeScript (strict)**                                                                                                                                             |
| Styling            | **Tailwind CSS v4**, with design tokens as CSS variables (see §6)                                                                                                                                                 |
| 3D                 | **three.js + @react-three/fiber + @react-three/drei**. Custom GLSL where needed                                                                                                                                   |
| Scroll / animation | **Lenis** (smooth scroll), **GSAP + ScrollTrigger** (scroll → progress mapping). Framer Motion is allowed for DOM micro-interactions only                                                                         |
| State              | **zustand** (one experience store, §4.2)                                                                                                                                                                          |
| Content            | **YAML files per locale** in `/content` (source of truth now). Validated with **zod**. Accessed only through a `ContentProvider` interface so a **WordPress (WPGraphQL) provider** can replace it later (task 20) |
| i18n               | **Full bilingual now: `en` (LTR) and `fa` (RTL)**, using **next-intl**, routes `/en/...` and `/fa/...`                                                                                                            |
| Contact form       | **Next.js Route Handler `POST /api/contact`**: zod validation, honeypot, rate limit, email via **Resend**                                                                                                         |
| Rendering          | Pages are **statically generated** per locale (`generateStaticParams`). The contact route is a serverless function. **Do not use `output: 'export'`**                                                             |
| Hosting            | **Vercel** (assumed). Nothing should be Vercel-only except the deployment config                                                                                                                                  |
| Package manager    | **pnpm**. Node **≥ 22 LTS**                                                                                                                                                                                       |
| Testing            | **Vitest** + Testing Library (unit/component), **Playwright** + **@axe-core/playwright** (e2e/a11y), **Lighthouse CI** (perf)                                                                                     |
| Audio              | **None, anywhere.** No `<audio>`, no Web Audio, no sound libraries (RFP §1.2)                                                                                                                                     |

Library versions are pinned by `pnpm-lock.yaml` (created in task 01), not in these docs. Any new dependency must be justified in the PR description (RFP §3.2 "lean dependencies"). No UI kits (MUI, Chakra, Ant, etc.).

---

## 2. Non-negotiable rules

1. **All readable text lives in the DOM, never only in WebGL.** Headings, body copy, kinetic typography, labels and logos' accessible names are HTML/CSS layered over the canvas. WebGL draws shapes, light and motion only. This one rule covers SEO, accessibility and correct Persian shaping/bidi.
2. **No scroll-jacking.** Native document scroll drives everything. Scroll position maps **reversibly** to scene state: scrolling up exactly rewinds. No section may block scrolling, force an animation to finish, or snap the user against their will. Click-to-focus interactions may _programmatically scroll_ (≤ 0.8 s, interruptible) but never lock.
3. **No blocking preloader.** The DOM layer paints immediately (SSG HTML). The canvas mounts lazily and fades in when ready.
4. **No fabricated facts about a real person.** Only facts in the RFP may be written as real content. Everything else (dates, achievements, project descriptions, URLs, emails, photos, logos, screenshots) is seeded as a placeholder (§5.4) and listed in [`CONTENT-CHECKLIST.md`](./CONTENT-CHECKLIST.md).
5. **No hard-coded copy in components.** Every user-visible string comes from YAML via the content layer or next-intl messages, in both locales.
6. **Every chapter must work in all modes:** dark + light, `en` + `fa` (RTL), desktop/tablet/mobile tiers, `prefers-reduced-motion`, keyboard only. These are acceptance criteria on each chapter task, not a later retrofit.
7. **Stay in your lane.** Each task lists the files it _owns_. Do not edit files owned by another task. If you must change a shared contract, make the smallest additive change, and call it out in the PR.
8. **YAML is read on the server at build time only** (`server-only` module). Never import YAML or `fs` into client components; pass typed props down instead.

---

## 3. Repository layout (target)

```
/
├─ AGENTS.md                      # short pointer to these docs
├─ content/                       # ← all editable content (YAML)
│  ├─ shared/                     # non-translatable data (URLs, dates, image paths, order, tech tags)
│  │  ├─ site.yaml  biography.yaml  experience.yaml  projects.yaml
│  │  ├─ engineering.yaml  human.yaml  media.yaml  posts.yaml (reserved, empty)
│  ├─ en/                         # English text
│  │  ├─ ui.yaml                  # UI strings (nav, buttons, aria labels, form messages) → next-intl messages
│  │  ├─ site.yaml  hero.yaml  biography.yaml  experience.yaml
│  │  ├─ projects.yaml  engineering.yaml  human.yaml  contact.yaml  media.yaml  posts.yaml
│  └─ fa/                         # Persian text, same files and keys as en/
├─ public/
│  ├─ images/placeholders/        # placeholder portrait, photos, logos, screenshots
│  └─ models/                     # optional .glb (Draco/KTX2) – future
├─ scripts/
│  └─ content-check.ts            # lists TODO placeholders, validates all YAML
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx               # minimal root (no <html> here when using [locale] layout pattern of next-intl)
│  │  ├─ [locale]/layout.tsx      # <html lang dir data-theme>, fonts, providers
│  │  ├─ [locale]/page.tsx        # renders the 10 chapter sections in order
│  │  ├─ api/contact/route.ts
│  │  ├─ sitemap.ts  robots.ts
│  │  └─ globals.css              # Tailwind + tokens
│  ├─ i18n/                       # config.ts, routing.ts, request.ts, navigation.ts
│  ├─ middleware.ts               # next-intl locale detection/redirect
│  ├─ content/
│  │  ├─ schema/                  # zod schemas, one file per content file
│  │  ├─ types.ts                 # inferred TS types
│  │  ├─ provider.ts              # ContentProvider interface + getContent(locale)
│  │  ├─ providers/yaml.ts
│  │  ├─ providers/wordpress.ts   # task 20
│  │  └─ format.ts                # date/number formatting per locale
│  ├─ experience/                 # store.ts, ScrollProvider.tsx, hooks.ts, device.ts
│  ├─ theme/                      # ThemeProvider.tsx, tokens.ts, sceneTheme.ts, ThemeScript.tsx
│  ├─ scene/
│  │  ├─ Experience.tsx           # lazy <Canvas>, fixed full-viewport, z-0
│  │  ├─ CameraRig.tsx  Lighting.tsx  Atmosphere.tsx  StaticFallback.tsx
│  │  ├─ timeline.ts              # keyframe sampling + interpolation
│  │  └─ motif/
│  │     ├─ Motif.tsx  motif.vert.glsl  motif.frag.glsl
│  │     └─ states/<state-id>.ts  # one generator per motif state
│  ├─ chapters/
│  │  ├─ types.ts  registry.ts
│  │  └─ 01-entrance/ … 10-connection/   # each: Section.tsx, definition.ts, (optional) SceneExtras.tsx, index.ts
│  ├─ features/contact/           # schema.ts (shared zod), ContactForm.tsx, client.ts
│  └─ components/                 # Header, ThemeToggle, LocaleSwitcher, SkipLink, ChapterNav, Dialog, VisuallyHidden…
└─ docs/
```

Import alias: `@/*` → `src/*`. Content root is `process.cwd() + '/content'`.

---

## 4. Shared contracts

These are the interfaces chapter agents build against. Task 06 creates the store, task 07 the chapter/scene types and registry. Signatures may gain fields, but existing fields must not change meaning.

### 4.1 Chapters

```ts
// src/chapters/types.ts
export const CHAPTER_IDS = [
  'entrance',
  'hero',
  'transformation',
  'law-to-logic',
  'bootcamp',
  'orbit',
  'projects',
  'layers',
  'human',
  'connection',
] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

export type Vec3 = [number, number, number];

export interface CameraPose {
  position: Vec3;
  target: Vec3;
  fov?: number; // default 45
}

export type MotifStateId =
  | 'seed'
  | 'structure'
  | 'unfold'
  | 'grid'
  | 'network'
  | 'converge'
  | 'ring'
  | 'constellation'
  | 'stack'
  | 'calm'
  | 'resolved';

export interface LightParams {
  key: number;
  rim: number;
  ambient: number;
} // intensity multipliers, 1 = theme default

export interface ChapterKeyframe {
  at: number; // 0..1, local progress inside the chapter
  camera: CameraPose;
  motif: { from: MotifStateId; to: MotifStateId; mix: number }; // mix 0..1
  light?: Partial<LightParams>;
  ease?: 'linear' | 'inOut' | 'out'; // easing from previous keyframe to this one
}

export interface ChapterDefinition {
  id: ChapterId;
  index: number; // 1..10
  length: number; // scroll length in viewport heights (svh), e.g. 1.5
  keyframes: ChapterKeyframe[]; // ≥ 1, sorted by `at`, desktop path
  tabletKeyframes?: ChapterKeyframe[];
  mobileKeyframes?: ChapterKeyframe[];
  mirrorInRtl?: boolean; // default true: negate camera/target x when dir = rtl
}
```

- `src/chapters/registry.ts` imports `definition` from every chapter folder and exports `chapters: ChapterDefinition[]` in order. Task 07 creates all 10 folders with **stub** definitions. Chapter tasks then **only** edit their own folder.
- Each chapter folder exports a server component `Section` that renders `<section id={id} data-chapter={id} aria-labelledby=…>` with height `length * 100svh`. The visible content sits in an inner `position: sticky` wrapper so it stays on screen while the chapter scrubs.
- The optional `SceneExtras.tsx` is a client component rendered **inside** the canvas by `Experience.tsx` (lazy, keyed by chapter id). Use it for chapter-specific 3D objects such as orbit nodes, project panels or layer slabs. It reads progress from the store.

### 4.2 Experience store

```ts
// src/experience/store.ts (zustand, vanilla store + React hook)
export type DeviceTier = 'high' | 'medium' | 'low';
export interface ExperienceState {
  progress: number; // 0..1 across the whole page
  activeChapter: ChapterId;
  chapterProgress: Record<ChapterId, number>; // each 0..1 (clamped)
  tier: DeviceTier;
  webgl: boolean; // false → StaticFallback
  reducedMotion: boolean;
  theme: 'dark' | 'light';
  locale: 'en' | 'fa';
  dir: 'ltr' | 'rtl';
  pointer: { x: number; y: number }; // normalized -1..1, 0 on touch devices
  focus: { chapter: ChapterId; id: string } | null; // selected orbit node / project panel
  inspecting: boolean; // a modal inspection view is open
  set: (patch: Partial<ExperienceState>) => void;
}
export const experienceStore: StoreApi<ExperienceState>;
export const useExperience: <T>(selector: (s: ExperienceState) => T) => T;
```

- **Per-frame consumers** (anything in `useFrame`) must read via `experienceStore.getState()`, not React subscriptions, to avoid re-renders at 60 fps.
- DOM components may use `useExperience(selector)` with narrow selectors.
- Helper hooks in `src/experience/hooks.ts`: `useChapterProgress(id)` (ref-based, no re-render), `useIsActive(id)` (re-renders only on change), `useTier()`, `useReducedMotion()`.

### 4.3 Scene timeline

`src/scene/timeline.ts` exports `sampleScene(state: ExperienceState): { camera: CameraPose; motif: {from,to,mix}; light: LightParams }`. It:

1. picks the active chapter and its keyframe set for the current tier,
2. interpolates between the surrounding keyframes, using `ease`,
3. applies the RTL mirror,
4. blends in a `focus` override pose (orbit node or project panel) when `focus !== null`,
5. applies a pointer offset (desktop `high`/`medium` tier only, ≤ 3° tilt).

`CameraRig` damps toward the sampled pose (`maath/easing.damp3` or equivalent). Under `reducedMotion` damping is instant and the pointer offset is 0.

### 4.4 Content provider

```ts
// src/content/provider.ts
export type Locale = 'en' | 'fa';
export interface ContentProvider {
  getSite(locale: Locale): Promise<Site>;
  getHero(locale: Locale): Promise<Hero>;
  getBiography(locale: Locale): Promise<Biography>; // law-to-logic + bootcamp
  getExperience(locale: Locale): Promise<ExperienceEntry[]>; // sorted by `order`
  getProjects(locale: Locale): Promise<Project[]>; // sorted by `order`
  getEngineering(locale: Locale): Promise<Engineering>;
  getHuman(locale: Locale): Promise<Human>;
  getContact(locale: Locale): Promise<ContactContent>;
  getMedia(locale: Locale): Promise<MediaAsset[]>;
  getUiMessages(locale: Locale): Promise<Record<string, unknown>>; // next-intl messages
}
export function getContentProvider(): ContentProvider; // CONTENT_SOURCE=yaml (default) | wordpress
```

Full schemas are defined in task 03.

---

## 5. Content model (YAML)

### 5.1 Why there are two layers

Text that changes per language lives in `content/<locale>/*.yaml`. Data that does not change (URLs, dates, image paths, ordering, tech tags) lives once in `content/shared/*.yaml`. The loader **merges by `id`**. An editor changing Persian copy never touches URLs, and reordering projects is one `order:` edit.

### 5.2 Example

```yaml
# content/shared/projects.yaml
- id: legal-office
  order: 1
  year: 'TODO: year'
  tech: [react, typescript, 'TODO: confirm stack']
  screenshots: [legal-office-1] # ids from shared/media.yaml
  demoUrl: null
  repoUrl: null
```

```yaml
# content/en/projects.yaml
legal-office:
  name: Legal Office Management System
  tagline: 'TODO: one-line tagline'
  problem: 'TODO: problem statement'
  solution: 'TODO: solution'
  role: 'TODO: role'
  architecture: ['TODO: architecture note']
```

```yaml
# content/fa/projects.yaml
_meta: { status: draft }                 # needs native-speaker review
legal-office:
  name: سامانه مدیریت دفتر حقوقی
  tagline: "TODO: …"
  …
```

### 5.3 Validation rules

- Every `id` in `shared/X.yaml` must have an entry in **both** `en/X.yaml` and `fa/X.yaml`, and vice versa. Otherwise the build fails with a message naming the file and id.
- Unknown keys fail validation (`.strict()`), which catches typos.
- `pnpm content:check` validates everything and prints every `TODO:` value grouped by file. The build fails when `CONTENT_STRICT=1` and TODOs remain (used before launch). Otherwise TODOs only warn.

### 5.4 Placeholder policy

- Unknown text: the string `"TODO: <what is needed>"`. The UI renders it as-is, which is intentionally visible.
- Unknown URL: `null`. The UI hides the link.
- Unknown image: point at `/images/placeholders/*` and keep the real target filename in a `todo` field of `shared/media.yaml`.
- Persian (`fa`) files may contain **draft** translations of RFP-sourced facts (name, titles, chapter headings, project names, layer names, CTA) so RTL can be tested. They carry `_meta: { status: draft }` and are listed in the checklist for native review.

### 5.5 Formatting

- Dates are stored as ISO `YYYY-MM` strings in shared YAML. Ongoing roles use `end: null`, rendered as the localized "Present".
- Format with `Intl.DateTimeFormat`: `en` → `'en-US'`, `{ year: 'numeric', month: 'short' }`. `fa` → `'fa-IR'`, same options. This yields the Solar Hijri calendar and Persian digits.
- Numbers: `Intl.NumberFormat(locale === 'fa' ? 'fa-IR' : 'en-US')`.
- Helpers live in `src/content/format.ts`. Never format dates ad hoc.

---

## 6. Creative direction (concrete baseline)

The RFP asks for moodboards and `.blend` files. Those are replaced here by concrete decisions an agent can implement. The motif is **procedural geometry + shaders in code**. Real `.glb` assets can be dropped into the Draco/KTX2 pipeline later (task 19).

### 6.1 Palette (CSS variables, `src/app/globals.css`)

| Token         | Dark      | Light     |
| ------------- | --------- | --------- |
| `--bg`        | `#07080C` | `#F4F3EF` |
| `--surface`   | `#10131A` | `#FFFFFF` |
| `--surface-2` | `#171B25` | `#ECEAE4` |
| `--text`      | `#EDEFF5` | `#12141A` |
| `--muted`     | `#8A90A2` | `#5B6070` |
| `--line`      | `#2A3040` | `#D6D3CB` |
| `--accent`    | `#6C8CFF` | `#3A55E0` |
| `--accent-2`  | `#3EE6C4` | `#0F9D82` |
| `--danger`    | `#FF6B6B` | `#C62828` |
| `--success`   | `#3EE6C4` | `#0F7A63` |

Scene equivalents (`src/theme/sceneTheme.ts`), interpolated over 600 ms when the theme changes:

| Scene param       | Dark                   | Light                             |
| ----------------- | ---------------------- | --------------------------------- |
| clear/fog color   | `#07080C`              | `#F4F3EF`                         |
| fog near/far      | 8 / 40                 | 12 / 60                           |
| ambient intensity | 0.25                   | 0.9                               |
| key light         | `#9DB4FF` @ 1.2        | `#FFFFFF` @ 1.6 (soft shadows on) |
| rim light         | `#3EE6C4` @ 2.0        | `#3A55E0` @ 0.6                   |
| motif point color | `#C8D4FF`              | `#2B3A8F`                         |
| motif line color  | `#6C8CFF` @ 0.35 alpha | `#3A55E0` @ 0.25 alpha            |

All text/background pairs must meet WCAG AA (4.5:1 body, 3:1 large). Verify this in task 04.

### 6.2 Typography

- Latin display: **Space Grotesk** (variable). Latin body: **Inter** (variable).
- Persian display + body: **Vazirmatn** (variable).
- Load via `next/font/google` with `display: 'swap'`. Font family is chosen by locale through a CSS variable (`--font-display`, `--font-body`).
- Hero name uses fluid oversized type: `clamp(3rem, 12vw, 11rem)`, tight tracking for Latin. Persian has **no letter-spacing** (it breaks joining).

### 6.3 The motif: "Lattice"

A single persistent object made of **N instanced points + connecting line segments + an optional translucent shell**. All states share the same point count, so morphing is a per-point interpolation between two position buffers in the vertex shader (`uFrom`, `uTo`, `uMix`). Point count by tier: high 9000, medium 4000, low 1500.

| #   | Chapter              | Motif (from → to)       | One-line visual                                                                                               |
| --- | -------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| 01  | Digital Entrance     | `seed`                  | Compact icosahedral crystal with translucent layered shells, slow idle rotation, faint depth particles behind |
| 02  | Hero Identity        | `seed → structure`      | Crystal grows and opens slightly; reacts to the pointer (tilt + light follow)                                 |
| 03  | First Transformation | `structure → unfold`    | Camera pulls back; crystal fractures outward along its edges; lines extend radially                           |
| 04  | Law to Logic         | `grid → network`        | Rigid orthogonal 3D grid (order/law) loosens into a fluid, organic node network (code)                        |
| 05  | Bootcamp Moment      | `network → converge`    | Points stream along curved paths into a central bright emblem (the "1st" badge sits in the DOM)               |
| 06  | Professional Orbit   | `converge → ring`       | Points settle into a tilted orbital ring; company nodes ride the ring                                         |
| 07  | Project Universe     | `ring → constellation`  | Ring disperses into a deep field; project panels float at varied Z-depths                                     |
| 08  | Engineering Layers   | `constellation → stack` | Points snap into 7 parallel planar slabs (exploded view), then compress back                                  |
| 09  | Human Side           | `stack → calm`          | Sparse, slow, low-contrast drift; motif steps back so the photography leads                                   |
| 10  | Final Connection     | `calm → resolved`       | Every path converges into a refined, symmetric final form; camera pulls back                                  |

---

## 7. Responsive tiers and fallbacks

| Tier           | Detection (task 07)                            | Behavior                                                                                                                                      |
| -------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `high`         | desktop width ≥ 1024, fine pointer, decent GPU | Full point count, shadows, pointer tilt, optional bloom                                                                                       |
| `medium`       | tablets / mid GPUs                             | Reduced count, no shadows/post-processing, simplified camera paths (`tabletKeyframes`)                                                        |
| `low`          | phones / weak GPUs                             | 1500 points, DPR ≤ 1.5, constrained camera (`mobileKeyframes`), no hover dependencies, 2.5D layering where a chapter needs it                 |
| no WebGL       | context creation fails                         | `StaticFallback`: CSS gradient + SVG motif poster per chapter. All content is still fully usable                                              |
| reduced motion | `prefers-reduced-motion: reduce`               | Lenis off (native scroll), no idle animation, no pointer tilt, keyframes step to nearest `at` with crossfades; static-but-spatial composition |

Pointer interactions must always have a non-hover equivalent (tap, focus, or simply not required).

---

## 8. Accessibility baseline

- One `<h1>` (the name, in chapter 02), with a logical `h2` per chapter.
- Skip link to main content. Chapter nav uses anchor links to `#<chapter-id>`.
- The canvas is `aria-hidden="true"` and is never focusable.
- Visible focus rings (`--accent`, 2px offset) on every interactive element.
- Interactive 3D elements (orbit nodes, project panels) are mirrored by real DOM `<button>`s. Selecting a DOM button drives the 3D focus; clicking the 3D object calls the same handler.
- Dialogs: focus trap, `Esc` closes, focus returns to the trigger, `aria-modal`.

---

## 9. Definition of done (every task)

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

Also:

- run `pnpm test:e2e` when the task touches UI behavior (Playwright, chromium is enough locally),
- add or update tests for what you built, as described in the task,
- manually check the task's acceptance criteria in `pnpm dev` for both `/en` and `/fa`, in both themes,
- leave no hard-coded copy, `any`, `console.log` or unused dependencies,
- write a PR description that lists what was built, any contract changes and any new dependency (with a justification).

---

## 10. Task file template

Every file in `docs/tasks/` follows this shape:

```
# NN — Title
Goal · Depends on · Read first · Files owned · Implementation notes ·
Acceptance criteria (checkable) · Tests · Out of scope · Definition of done
```

Chapter tasks (09–15) also have to satisfy [`tasks/_chapter-checklist.md`](./tasks/_chapter-checklist.md).
