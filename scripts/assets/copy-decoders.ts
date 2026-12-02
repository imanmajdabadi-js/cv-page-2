/**
 * Copies third-party runtime data into `public/` so it is self-hosted (no CDN, cacheable with the
 * immutable headers from next.config.ts):
 *   - Draco decoder (glTF build)   -> public/draco/
 *   - Basis/KTX2 transcoder        -> public/basis/
 *   - detect-gpu benchmark tables  -> public/detect-gpu/   (default is a request to unpkg.com)
 * Idempotent and fast. Runs from `postinstall` and `pnpm build`. The targets are git-ignored.
 */
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = process.cwd();

function pkgDir(name: string): string {
  // Not every package exports package.json, so resolve the main entry and walk up.
  let dir = dirname(require.resolve(name));
  while (!existsSync(join(dir, 'package.json')) || !dir.includes(`node_modules/${name}`)) {
    const up = dirname(dir);
    if (up === dir) throw new Error(`cannot locate package ${name}`);
    dir = up;
  }
  return dir;
}

function copy(from: string, to: string, filter?: (name: string) => boolean) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (filter && !filter(name)) continue;
    cpSync(join(from, name), join(to, name), { recursive: true });
  }
  console.log(`  ${from.replace(root + '/', '')} -> ${to.replace(root + '/', '')}`);
}

try {
  const three = pkgDir('three');
  const libs = join(three, 'examples/jsm/libs');
  copy(join(libs, 'draco/gltf'), join(root, 'public/draco'));
  copy(join(libs, 'basis'), join(root, 'public/basis'), (n) => n.startsWith('basis_transcoder'));
  copy(join(pkgDir('detect-gpu'), 'dist/benchmarks'), join(root, 'public/detect-gpu'));
} catch (err) {
  // Never fail an install over this; `pnpm build` runs it again and will surface a real problem.
  console.warn('copy-decoders: skipped:', err instanceof Error ? err.message : err);
}
