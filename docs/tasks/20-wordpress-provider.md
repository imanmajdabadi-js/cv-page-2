# 20 — WordPress headless provider (deferred, not required for launch)

## Goal

Implement the RFP's headless WordPress architecture as a second `ContentProvider`, so the site owner can manage content in WordPress (via WPGraphQL + ACF) instead of YAML, by switching `CONTENT_SOURCE=wordpress`. YAML stays the default and the fallback. No component changes are allowed: if this task needs component edits, the content layer abstraction is leaking and should be fixed there.

## Depends on

03 (and a reachable WordPress instance, see `CONTENT-CHECKLIST.md`).

## Read first

- Foundations §4.4, §5
- Task 03 (schemas: the WP provider must return the **same merged types**)
- RFP §3.1 (entire), §4 deliverable 4

## Files owned

`src/content/providers/wordpress.ts`, `src/content/providers/wordpress/**` (queries, mappers), `src/features/contact/server/log.ts` (WP submission log), `wordpress/` (new folder: WP-side setup), `docs/cms-user-guide.md` (new), `scripts/content-export-wp.ts` (optional YAML → WP importer).

## Implementation notes

### WordPress side (`wordpress/` folder, as code where possible)

- Required plugins: **WPGraphQL**, **Advanced Custom Fields** (Pro if repeaters are needed, or use free ACF with flexible structures), **WPGraphQL for ACF**, and **Polylang** + **WPGraphQL Polylang** (or WPML) for en/fa.
- A small must-use plugin `wordpress/mu-plugins/portfolio-schema.php` that registers:
  - CPTs: `experience`, `project`, `engineering_layer`, `photo` (or use the Media Library with ACF fields), `contact_submission` (private, not public in GraphQL), and reuse `post` for blog articles (RFP §3.1 item 5).
  - An options page `Site Settings` for bio/hero metadata, contact details and social links.
  - All CPTs `show_in_graphql: true` with GraphQL single/plural names.
  - Ordering via `menu_order` (drag-and-drop with a plugin like Simple Page Ordering) mapped to `order`.
  - A REST endpoint `POST /wp-json/portfolio/v1/submissions` (application-password or shared-secret auth) that creates a `contact_submission`.
- ACF field groups exported as JSON in `wordpress/acf-json/`, mirroring the task 03 schemas one to one (shared vs translatable fields: translatable fields per Polylang language, shared fields synced across translations).
- `wordpress/README.md`: installation steps, plugin list, how to import the ACF JSON, how to create an application password, and a local Docker compose (`wordpress/docker-compose.yml` with WordPress + MariaDB) for development.

### Frontend provider

- `wordpress.ts` implements `ContentProvider` with typed GraphQL queries (plain `fetch` to `WORDPRESS_GRAPHQL_URL`; no Apollo needed, so justify any client library). Use `next: { revalidate: 300, tags: ['wp'] }`. Add an on-demand revalidation route `POST /api/revalidate?secret=…` called by a WP webhook on save.
- Mappers convert the WP responses into the **same zod schemas** from task 03 and validate them with the same schemas, which keeps both providers equivalent. Media: map WP media to `MediaAsset` (`src`, `width`, `height`, `alt` per language). Add the WP host to `next.config.ts` `images.remotePatterns`.
- **Fallback**: if WP is unreachable at build time, fail the build loudly (don't silently ship stale or empty content), unless `CONTENT_FALLBACK=yaml` is set, in which case log a warning and use YAML.
- `log.ts`: implement `logSubmission(input)` to POST to the WP submissions endpoint when `WORDPRESS_SUBMISSIONS_URL` + `WORDPRESS_SUBMISSIONS_TOKEN` are set. Fire-and-forget with a 3 s timeout.
- Optional `scripts/content-export-wp.ts`: reads the YAML and creates or updates WP entries through the REST API, so the owner can migrate without retyping.

### CMS user guide

`docs/cms-user-guide.md`: a non-technical guide with screenshots-to-be. It explains how to edit the bio, add or reorder jobs and projects, upload photos with alt text in both languages, translate with Polylang, see contact submissions, and trigger a rebuild.

## Acceptance criteria

- [ ] With `CONTENT_SOURCE=wordpress` against the local Docker WP seeded via the export script, the site renders identically to the YAML build (Playwright text snapshot comparison of both builds).
- [ ] Both providers pass the same contract test suite (`src/content/__tests__/provider.contract.test.ts`, parameterized by provider, with WP mocked via MSW).
- [ ] Reordering projects in WP changes the site order after revalidation.
- [ ] Contact submissions appear as private `contact_submission` entries in WP. WP downtime doesn't affect the contact response.
- [ ] No component files changed.

## Out of scope

Rendering blog posts (the schema is ready; a blog page would be a new task).

## Definition of done

Foundations §9.
