# Editing site content

All text, links and images live in YAML under `content/`. Edit a file, run `pnpm content:check`, rebuild. No code changes needed.

## Where things live

| Folder            | What it holds                                                                      |
| ----------------- | ---------------------------------------------------------------------------------- |
| `content/shared/` | Data that is the same in every language: URLs, dates, order, tech tags, image ids  |
| `content/en/`     | English text                                                                       |
| `content/fa/`     | Persian text (same keys as `en/`; every file starts with `_meta: { status: draft }`) |

| File               | Contains                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| `site.yaml`        | Name, roles, positioning, SEO title/description, chapter titles; email, social links, portrait |
| `hero.yaml`        | Eyebrow, headline lines, subline, scroll hint                                                  |
| `biography.yaml`   | Law-to-logic and bootcamp copy; bootcamp year and photo                                        |
| `experience.yaml`  | Jobs: company, role, summary, achievements (text); dates, logo, link (shared)                  |
| `projects.yaml`    | Projects: name, tagline, problem, solution, role, architecture (text); year, tech, links, screenshots (shared) |
| `engineering.yaml` | The seven layers: title and description (text); skills (shared)                                |
| `human.yaml`       | Human Side copy and pull quote; photo ids                                                      |
| `contact.yaml`     | Call to action, intro, form labels and messages (text only)                                    |
| `media.yaml`       | Every image: file, size, kind (shared); alt text (text)                                        |
| `ui.yaml`          | Buttons, navigation and accessibility labels                                                   |
| `posts.yaml`       | Reserved for a future blog. Leave empty.                                                       |

## `TODO:` means "still to supply"

Unknown text is written as `"TODO: what is needed"` and shows on the page as-is. Unknown links are `null` (the link is hidden). Run:

```
pnpm content:check              # validate, then list every TODO (file › key › value)
CONTENT_STRICT=1 pnpm content:check   # fails while any TODO or draft Persian file remains (pre-launch gate)
```

When a Persian file has been reviewed by a native speaker, change `_meta: { status: draft }` to `status: reviewed`.

## Common tasks

**Change copy.** Edit the value in `en/<file>.yaml` and `fa/<file>.yaml`.

**Add a project (or job).**

1. Add an entry to `shared/projects.yaml` with a new kebab-case `id`, an `order`, year, tech, screenshot ids, links.
2. Add an entry under the same `id` in `en/projects.yaml` and `fa/projects.yaml`.
3. Run `pnpm content:check`. A missing id in either language fails with a message naming the file and id.

**Reorder.** Change `order:` in the shared file (`1` comes first; for jobs `1` is the most recent).

**Dates.** `YYYY-MM` (e.g. `2021-03`). An ongoing role has `end: null` and shows "Present".

**Add a photo.**

1. Put the file in `public/images/`.
2. Add an entry to `shared/media.yaml` (`id`, `src`, `width`, `height`, `kind`). Remove the `todo` line.
3. Add alt text under the same `id` in `en/media.yaml` and `fa/media.yaml`.
4. Reference the `id` where it is used (`portraitId`, `photos`, a project's `screenshots`, a job's `logoId`).

Unknown ids, misspelled keys and missing translations all fail `pnpm content:check`.

## Editor autocomplete

`pnpm content:check --emit-schemas` regenerates `content/.schema/*.json`. Each YAML file has a `# yaml-language-server: $schema=…` header, so editors with the YAML extension offer completion and flag typos.
