// Framework-free core of the YAML content layer: reads, validates and merges /content.
// Used by providers/yaml.ts (server-only wrapper) and scripts/content-check.ts.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { isTodo, LOCALES, metaSchema, type Locale, type LocaleMeta } from './schema/common';
import { siteShared, siteLocale, type Site } from './schema/site';
import { heroLocale, type Hero } from './schema/hero';
import { biographyShared, biographyLocale, type Biography } from './schema/biography';
import { experienceShared, experienceLocale, type ExperienceEntry } from './schema/experience';
import { projectsShared, projectsLocale, type Project } from './schema/projects';
import { engineeringShared, engineeringLocale, type Engineering } from './schema/engineering';
import { humanShared, humanLocale, type Human } from './schema/human';
import { contactLocale, type ContactContent } from './schema/contact';
import { mediaShared, mediaLocale, type MediaAsset } from './schema/media';
import { uiLocale, flattenKeys, type UiMessages } from './schema/ui';
import { postsShared, postsLocale, type Post } from './schema/posts';

export const DEFAULT_CONTENT_ROOT = path.join(process.cwd(), 'content');

export interface ContentBundle {
  locale: Locale;
  site: Site;
  hero: Hero;
  biography: Biography;
  experience: ExperienceEntry[];
  projects: Project[];
  engineering: Engineering;
  human: Human;
  contact: ContactContent;
  media: MediaAsset[];
  ui: UiMessages;
  posts: Post[];
}

export interface ContentIssue {
  /** `shared` issues affect every locale. */
  scope: 'shared' | Locale;
  message: string;
}
export interface TodoHit {
  /** e.g. `content/en/projects.yaml` */
  file: string;
  /** e.g. `idicorp.tagline` */
  keyPath: string;
  value: string;
}
export interface LoadResult {
  issues: ContentIssue[];
  todos: TodoHit[];
  /** Locale files that declare `_meta.status: draft`. */
  drafts: string[];
  bundles: Partial<Record<Locale, ContentBundle>>;
}

export class ContentError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Content validation failed:\n${issues.map((i) => `  - ${i}`).join('\n')}`);
    this.name = 'ContentError';
  }
}

type Scope = ContentIssue['scope'];

function fmtPath(p: readonly PropertyKey[]): string {
  return p.length ? p.map(String).join('.') : '(root)';
}

function walkTodos(file: string, value: unknown, keyPath: string[], out: TodoHit[]): void {
  if (isTodo(value)) out.push({ file, keyPath: keyPath.join('.') || '(root)', value });
  else if (Array.isArray(value))
    value.forEach((v, i) => walkTodos(file, v, [...keyPath, `[${i}]`], out));
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) walkTodos(file, v, [...keyPath, k], out);
}

/** Reads and validates everything under `root`. Never throws for content problems. */
export async function loadContent(root: string = DEFAULT_CONTENT_ROOT): Promise<LoadResult> {
  const issues: ContentIssue[] = [];
  const todos: TodoHit[] = [];
  const drafts: string[] = [];
  const rel = (dir: string, name: string) => `content/${dir}/${name}.yaml`;
  const report = (scope: Scope, message: string) => issues.push({ scope, message });

  async function read<S extends z.ZodType>(
    scope: Scope,
    name: string,
    schema: S,
  ): Promise<z.output<S> | undefined> {
    const dir = scope;
    const file = rel(dir, name);
    let raw: unknown;
    try {
      raw = parse(await readFile(path.join(root, dir, `${name}.yaml`), 'utf8'));
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      report(
        scope,
        code === 'ENOENT'
          ? `${file} is missing`
          : `${file} is not valid YAML: ${(err as Error).message}`,
      );
      return undefined;
    }
    if (scope === 'fa' || scope === 'en') {
      const obj =
        raw && typeof raw === 'object' && !Array.isArray(raw)
          ? { ...(raw as Record<string, unknown>) }
          : undefined;
      const metaRaw = obj?._meta;
      if (obj) delete obj._meta;
      if (scope === 'fa') {
        const meta = metaSchema.safeParse(metaRaw);
        if (!meta.success) {
          report(scope, `${file} › _meta: must be { status: draft } or { status: reviewed }`);
        } else if ((meta.data as LocaleMeta).status === 'draft') drafts.push(file);
      } else if (metaRaw !== undefined && !metaSchema.safeParse(metaRaw).success) {
        report(scope, `${file} › _meta: invalid`);
      }
      raw = obj ?? raw;
    }
    const result = schema.safeParse(raw);
    if (!result.success) {
      for (const issue of result.error.issues) {
        let at = fmtPath(issue.path);
        if (issue.code === 'unrecognized_keys') {
          at = [...issue.path.map(String), ...issue.keys].join('.');
        }
        report(scope, `${file} › ${at}: ${issue.message}`);
      }
      return undefined;
    }
    walkTodos(file, raw, [], todos);
    return result.data;
  }

  /** shared list ⇄ locale map parity + merge + sort by `order`. */
  function merge<S extends { id: string; order?: number }, L>(
    scope: Locale,
    name: string,
    shared: S[],
    local: Record<string, L>,
  ): (S & L)[] {
    const out: (S & L)[] = [];
    const seen = new Set<string>();
    for (const item of shared) {
      if (seen.has(item.id))
        report('shared', `${rel('shared', name)} has duplicate id "${item.id}"`);
      seen.add(item.id);
      const loc = local[item.id];
      if (!loc) {
        report(
          scope,
          `${rel(scope, name)} is missing id "${item.id}" (present in shared/${name}.yaml)`,
        );
        continue;
      }
      out.push({ ...item, ...loc });
    }
    for (const id of Object.keys(local)) {
      if (!seen.has(id))
        report(scope, `${rel(scope, name)} has id "${id}" that is not in shared/${name}.yaml`);
    }
    return out.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  // ---- shared ----
  const sSite = await read('shared', 'site', siteShared);
  const sBio = await read('shared', 'biography', biographyShared);
  const sExp = await read('shared', 'experience', experienceShared);
  const sProj = await read('shared', 'projects', projectsShared);
  const sEng = await read('shared', 'engineering', engineeringShared);
  const sHuman = await read('shared', 'human', humanShared);
  const sMedia = await read('shared', 'media', mediaShared);
  const sPosts = await read('shared', 'posts', postsShared);

  // media cross-references (shared files only; ids are locale independent)
  if (sMedia) {
    const ids = new Set(sMedia.map((m) => m.id));
    const check = (name: string, at: string, id: string | null | undefined) => {
      if (id && !ids.has(id))
        report(
          'shared',
          `${rel('shared', name)} › ${at}: unknown media id "${id}" (not in shared/media.yaml)`,
        );
    };
    if (sSite) {
      check('site', 'portraitId', sSite.portraitId);
      check('site', 'ogImageId', sSite.ogImageId);
    }
    if (sBio)
      sBio.bootcamps.forEach((bc, i) =>
        check('biography', `bootcamps[${i}].photoId`, bc.photoId),
      );
    sExp?.forEach((e) => check('experience', `${e.id}.logoId`, e.logoId));
    sProj?.forEach((p) =>
      p.screenshots.forEach((id, i) => check('projects', `${p.id}.screenshots[${i}]`, id)),
    );
    sHuman?.photos.forEach((id, i) => check('human', `photos[${i}]`, id));
    const dup = sMedia.map((m) => m.id).filter((id, i, a) => a.indexOf(id) !== i);
    for (const id of new Set(dup))
      report('shared', `${rel('shared', 'media')} has duplicate id "${id}"`);
  }

  // ---- per locale ----
  const bundles: Partial<Record<Locale, ContentBundle>> = {};
  const uiByLocale: Partial<Record<Locale, UiMessages>> = {};

  for (const locale of LOCALES) {
    const site = await read(locale, 'site', siteLocale);
    const hero = await read(locale, 'hero', heroLocale);
    const bio = await read(locale, 'biography', biographyLocale);
    const exp = await read(locale, 'experience', experienceLocale);
    const proj = await read(locale, 'projects', projectsLocale);
    const eng = await read(locale, 'engineering', engineeringLocale);
    const human = await read(locale, 'human', humanLocale);
    const contact = await read(locale, 'contact', contactLocale);
    const media = await read(locale, 'media', mediaLocale);
    const ui = await read(locale, 'ui', uiLocale);
    const posts = await read(locale, 'posts', postsLocale);
    if (ui) uiByLocale[locale] = ui;

    const experience = sExp && exp ? merge(locale, 'experience', sExp, exp) : undefined;
    const projects = sProj && proj ? merge(locale, 'projects', sProj, proj) : undefined;
    const layers = sEng && eng ? merge(locale, 'engineering', sEng, eng.layers) : undefined;
    const mediaList = sMedia && media ? merge(locale, 'media', sMedia, media) : undefined;
    const postList = sPosts && posts ? merge(locale, 'posts', sPosts, posts) : undefined;
    const bioLocalMap = bio ? Object.fromEntries(bio.bootcamps.map((b) => [b.id, b])) : {};
    const bootcamps = sBio && bio ? merge(locale, 'biography', sBio.bootcamps, bioLocalMap) : undefined;

    if (
      sSite &&
      site &&
      hero &&
      sBio &&
      bio &&
      experience &&
      projects &&
      sEng &&
      eng &&
      layers &&
      sHuman &&
      human &&
      contact &&
      mediaList &&
      ui &&
      postList &&
      bootcamps &&
      !issues.some((i) => i.scope === locale)
    ) {
      bundles[locale] = {
        locale,
        site: { ...sSite, ...site },
        hero,
        biography: {
          law: { ...sBio.law, ...bio.law },
          bootcamps,
        },
        experience,
        projects,
        engineering: { intro: eng.intro, layers },
        human: { ...sHuman, ...human },
        contact,
        media: mediaList,
        ui,
        posts: postList,
      };
    }
  }

  // ui.yaml key parity between locales
  const [a, b] = [uiByLocale.en, uiByLocale.fa];
  if (a && b) {
    const ka = new Set(flattenKeys(a));
    const kb = new Set(flattenKeys(b));
    for (const k of ka)
      if (!kb.has(k))
        report('fa', `content/fa/ui.yaml is missing key "${k}" (present in en/ui.yaml)`);
    for (const k of kb)
      if (!ka.has(k))
        report('en', `content/en/ui.yaml is missing key "${k}" (present in fa/ui.yaml)`);
  }
  // A key-parity failure invalidates the affected bundle.
  for (const locale of LOCALES) {
    if (issues.some((i) => i.scope === locale || i.scope === 'shared')) delete bundles[locale];
  }

  return { issues, todos, drafts, bundles };
}

/** Loads one locale or throws a readable `ContentError` naming file + key path. */
export async function loadLocale(
  locale: Locale,
  root: string = DEFAULT_CONTENT_ROOT,
): Promise<ContentBundle> {
  const result = await loadContent(root);
  const relevant = result.issues.filter((i) => i.scope === 'shared' || i.scope === locale);
  const bundle = result.bundles[locale];
  if (relevant.length || !bundle) {
    throw new ContentError(
      relevant.length ? relevant.map((i) => i.message) : [`could not load ${locale}`],
    );
  }
  return bundle;
}
