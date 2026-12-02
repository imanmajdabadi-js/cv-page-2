# 03 — YAML content layer & schemas

## Goal

All site content lives in easy-to-edit YAML files, one set per locale plus a shared set, validated by zod and exposed through the `ContentProvider` interface. Editing a YAML file and rebuilding is all it takes to change the site. A WordPress provider can replace the YAML one later without touching components.

## Depends on

01

## Read first

- Foundations §2 (rules 4, 5, 8), §4.4, **§5 (entire)**
- RFP §2 (chapter content), §3.1 (content types the CMS must manage)
- `docs/CONTENT-CHECKLIST.md`, which says what is real and what is a placeholder

## Files owned

`content/**` (all YAML), `src/content/**` (except `providers/wordpress.ts`, which is task 20), `scripts/content-check.ts`, `public/images/placeholders/**`, `docs/conventions/content-editing.md` (new).

## Implementation notes

### Files and shapes

Create these YAML files. `shared/*` holds non-translatable data. `en/*` and `fa/*` hold the same keys in each language.

| File               | shared/                                                                                                   | en/ & fa/                                                                                                                                                                                                                                     |
| ------------------ | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `site.yaml`        | `siteUrl`, `email`, `social: { linkedin, github }` (URLs or null), `portraitId`, `ogImageId`              | `name`, `roles: []`, `positioning`, `meta: { title, description }`, `chapterTitles: { <chapterId>: string }` (used for nav + h2)                                                                                                              |
| `hero.yaml`        | —                                                                                                         | `eyebrow`, `headline` (name split into lines for kinetic type), `subline`, `scrollHint`                                                                                                                                                       |
| `biography.yaml`   | `bootcamp: { year, photoId }`, `law: { years }`                                                           | `law: { heading, body[], fromLabel, toLabel }`, `bootcamp: { heading, body[], badgeLabel ("1st in class"), institution ("Bamdad Bootcamp") }`                                                                                                 |
| `experience.yaml`  | list of `{ id, order, logoId, start, end, url }`                                                          | map `id → { company, role, summary, achievements[] }`                                                                                                                                                                                         |
| `projects.yaml`    | list of `{ id, order, year, tech[], screenshots[] (media ids), demoUrl, repoUrl, featured }`              | map `id → { name, tagline, problem, solution, role, architecture[] }`                                                                                                                                                                         |
| `engineering.yaml` | list of `{ id, order, skills[] }` (ids: `ui, state, data, api, architecture, performance, accessibility`) | map `id → { title, description }`, plus `intro`                                                                                                                                                                                               |
| `human.yaml`       | `photos: [mediaId]`                                                                                       | `heading`, `paragraphs[]`, `pullQuote`                                                                                                                                                                                                        |
| `contact.yaml`     | —                                                                                                         | `cta` ("Let's Build Something Meaningful."), `intro`, `form: { labels, placeholders, submit, sending, success, errors: { required, email, tooShort, tooLong, rateLimited, server, network } }`, `links: { email, linkedin, github }` (labels) |
| `media.yaml`       | list of `{ id, src, width, height, kind: photo\|logo\|screenshot\|og, todo? }`                            | map `id → { alt }`                                                                                                                                                                                                                            |
| `ui.yaml`          | —                                                                                                         | free-form nested next-intl messages: `nav.*`, `theme.*`, `locale.*`, `a11y.*` (skip link, canvas description, close dialog…), `common.*` (present, viewProject, liveDemo, repository…)                                                        |

Also include a reserved `blog` schema (`shared/posts.yaml` + `en|fa/posts.yaml`) holding an empty list, so the model is "future-ready" (RFP §3.1 item 5). It isn't rendered.

### Seed data (follow foundations §5.4 strictly)

- Real (from the RFP): name, roles, the law → engineering story outline, Bamdad Bootcamp 1st in class, the 4 company names, the 5 project names, the 7 layer names, the CTA.
- Everything else is `"TODO: …"` or `null`. Placeholder images go in `public/images/placeholders/` (generate simple SVG/AVIF placeholders that show their purpose, e.g. "PORTRAIT", "LOGO: Golrang", "SCREENSHOT: IDICorp 1"). Dimensions must match the specs in the checklist.
- `fa/*` holds draft Persian for the real facts (e.g. `name: ایمان مجدآبادی`, `roles: [توسعه‌دهنده فرانت‌اند, مهندس خلاق]`) and `TODO:` for the rest. Every fa file starts with `_meta: { status: draft }`.
- Order experience by recency (`order: 1` = most recent). Dates are `"TODO: YYYY-MM"` until supplied. The schema accepts either `YYYY-MM` or a `TODO:` string.

### Schemas and loader

- `src/content/schema/<file>.ts`: one zod schema per shared file and one per locale file, all `.strict()`. A `todo()` helper builds a `z.string()` that also accepts `TODO:`-prefixed values (and lets the checker find them). Media ids referenced elsewhere must exist in `media.yaml`: cross-validate them.
- `src/content/providers/yaml.ts` (`import 'server-only'`): reads with `fs/promises` + `yaml`, validates, and **merges by id** (shared + locale), then sorts by `order`. Memoize per locale per process. Throw a readable error naming the file, the key path and the zod message. Missing-id parity errors look like this: `content/fa/projects.yaml is missing id "idicorp" (present in shared/projects.yaml)`.
- `src/content/provider.ts`: the interface from foundations §4.4, plus `getContentProvider()`, which switches on `process.env.CONTENT_SOURCE` (`yaml` by default; `wordpress` throws "not implemented" until task 20).
- `src/content/types.ts`: export the inferred, **merged** types (`Project`, `ExperienceEntry`, etc.). Those are what components consume.
- `src/content/format.ts`: `formatMonthYear(iso, locale)`, `formatRange(start, end, locale, presentLabel)`, `formatNumber(n, locale)`, implemented with the `Intl` rules in foundations §5.5. If a value is a `TODO:` string, it is returned unchanged.
- `getUiMessages(locale)` returns `ui.yaml` as plain JSON for next-intl.

### Tooling

- `scripts/content-check.ts` (run by `pnpm build`): validates both locales and prints a table of TODOs (`file › key path › value`). With `CONTENT_STRICT=1` it exits 1 if any TODO remains or any fa file has `status: draft`.
- Optionally provide a JSON Schema export (`zod-to-json-schema`, a dev dependency) to `content/.schema/*.json`, with `# yaml-language-server: $schema=…` headers in each YAML file, so editors get autocomplete. Recommended, because it makes editing easier.
- `docs/conventions/content-editing.md`: a short guide for the site owner. It covers where each piece of text lives, how to add a project or job, how to reorder, how to add a photo with alt text, how to run `pnpm content:check`, and what `TODO:` means.

## Acceptance criteria

- [ ] Every file listed above exists in `shared/`, `en/` and `fa/` where applicable, and validates.
- [ ] Renaming a key to a typo, removing a fa entry, or referencing an unknown media id makes `pnpm content:check` fail with a message that names the file and the key.
- [ ] `pnpm content:check` lists all TODOs. `CONTENT_STRICT=1 pnpm content:check` exits 1 with the seed data.
- [ ] No real-world fact beyond the RFP list appears in the seed content.
- [ ] Changing `order` in `shared/projects.yaml` changes the order returned by `getProjects()`.
- [ ] `format.ts` returns Persian-digit, Solar Hijri month/year for `fa` and `Mon YYYY` for `en`.
- [ ] No client bundle contains `yaml` or `fs`. Check with `next build` output or `@next/bundle-analyzer`.

## Tests

- Unit: loader merge + sort, parity errors, strict-key errors, media cross-reference, `todo()` detection, every `format.ts` function (en + fa, null end date).
- Fixture YAML for tests lives in `src/content/__fixtures__/`, never in the real `/content`.

## Out of scope

Rendering any content (05 and the chapter tasks), WordPress (20).

## Definition of done

Foundations §9.
