/**
 * assets-src/models/*.glb  ->  public/models/*.glb
 * Pipeline: dedup -> prune -> weld -> quantize -> Draco (edgebreaker). Textures embedded in a glb are
 * left alone here: author them as KTX2 (see optimize-textures.ts) or run `gltf-transform` manually.
 *
 *   pnpm assets:models            # all files
 *   pnpm assets:models foo.glb    # one file
 */
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, draco, prune, quantize, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';

const SRC = join(process.cwd(), 'assets-src/models');
const OUT = join(process.cwd(), 'public/models');

const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;

async function main() {
  if (!existsSync(SRC)) {
    console.log(`optimize-models: ${SRC} does not exist, nothing to do.`);
    return;
  }
  const only = process.argv.slice(2).map((a) => basename(a));
  const files = readdirSync(SRC).filter(
    (f) => f.endsWith('.glb') && (only.length === 0 || only.includes(f)),
  );
  if (files.length === 0) {
    console.log('optimize-models: no .glb files in assets-src/models.');
    return;
  }
  mkdirSync(OUT, { recursive: true });

  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
    'draco3d.encoder': await draco3d.createEncoderModule(),
  });

  for (const f of files) {
    const doc = await io.read(join(SRC, f));
    await doc.transform(dedup(), prune(), weld(), quantize(), draco({ method: 'edgebreaker' }));
    await io.write(join(OUT, f), doc);
    console.log(
      `  ${f}: ${kb(statSync(join(SRC, f)).size)} -> ${kb(statSync(join(OUT, f)).size)} (Draco)`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
