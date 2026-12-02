// Validates /content (both locales + shared) and lists every `TODO:` placeholder.
//   pnpm content:check                 warn about TODOs, fail on validation errors
//   CONTENT_STRICT=1 pnpm content:check  also fail on any TODO or draft fa file
//   pnpm content:check --emit-schemas  regenerate content/.schema/*.json for editor autocomplete
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { DEFAULT_CONTENT_ROOT, loadContent } from '../src/content/loader';
import * as s from '../src/content/schema';

const root = process.env.CONTENT_ROOT ?? DEFAULT_CONTENT_ROOT;

const SCHEMAS: Record<string, z.ZodType> = {
  'shared-site': s.siteShared,
  'shared-biography': s.biographyShared,
  'shared-experience': s.experienceShared,
  'shared-projects': s.projectsShared,
  'shared-engineering': s.engineeringShared,
  'shared-human': s.humanShared,
  'shared-media': s.mediaShared,
  'shared-posts': s.postsShared,
  'locale-site': s.siteLocale,
  'locale-hero': s.heroLocale,
  'locale-biography': s.biographyLocale,
  'locale-experience': s.experienceLocale,
  'locale-projects': s.projectsLocale,
  'locale-engineering': s.engineeringLocale,
  'locale-human': s.humanLocale,
  'locale-contact': s.contactLocale,
  'locale-media': s.mediaLocale,
  'locale-ui': s.uiLocale,
  'locale-posts': s.postsLocale,
};

type Json = Record<string, unknown>;

/** Locale files may carry `_meta`; allow it in the editor schema too. */
function allowMeta(schema: Json): Json {
  const meta = { type: 'object', properties: { status: { enum: ['draft', 'reviewed'] } } };
  if (schema.properties) {
    return { ...schema, properties: { _meta: meta, ...(schema.properties as Json) } };
  }
  if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
    const { propertyNames: _drop, ...rest } = schema;
    void _drop;
    return { ...rest, properties: { _meta: meta } };
  }
  return schema;
}

async function emitSchemas() {
  const dir = path.join(root, '.schema');
  await mkdir(dir, { recursive: true });
  for (const [name, schema] of Object.entries(SCHEMAS)) {
    let json = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }) as Json;
    if (name.startsWith('locale-') && name !== 'locale-ui') json = allowMeta(json);
    await writeFile(path.join(dir, `${name}.json`), `${JSON.stringify(json, null, 2)}\n`);
  }
  console.log(
    `Wrote ${Object.keys(SCHEMAS).length} JSON schemas to ${path.relative(process.cwd(), dir)}`,
  );
}

async function main() {
  if (process.argv.includes('--emit-schemas')) {
    await emitSchemas();
    return;
  }
  const strict = process.env.CONTENT_STRICT === '1';
  const { issues, todos, drafts } = await loadContent(root);

  if (issues.length) {
    console.error(
      `\nContent validation failed (${issues.length} problem${issues.length === 1 ? '' : 's'}):`,
    );
    for (const i of [...new Set(issues.map((x) => x.message))]) console.error(`  ✗ ${i}`);
    process.exit(1);
  }

  if (todos.length) {
    console.warn(`\n${todos.length} TODO placeholder${todos.length === 1 ? '' : 's'}:\n`);
    const w1 = Math.max(...todos.map((t) => t.file.length));
    const w2 = Math.max(...todos.map((t) => t.keyPath.length));
    for (const t of todos)
      console.warn(`  ${t.file.padEnd(w1)} › ${t.keyPath.padEnd(w2)} › ${t.value}`);
  }
  if (drafts.length) {
    console.warn(
      `\n${drafts.length} Persian file${drafts.length === 1 ? '' : 's'} still marked "_meta: { status: draft }":`,
    );
    for (const d of drafts) console.warn(`  ${d}`);
  }
  console.log(`\nContent OK (${todos.length} TODOs, ${drafts.length} draft fa files).`);

  if (strict && (todos.length || drafts.length)) {
    console.error('CONTENT_STRICT=1: TODO placeholders or draft translations remain.');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
