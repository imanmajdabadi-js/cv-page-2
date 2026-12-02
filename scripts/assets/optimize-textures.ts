/**
 * assets-src/textures/*.{png,jpg,jpeg}  ->  public/textures/
 *   <name>.avif  <name>.webp   (sharp; DOM fallbacks and the non-KTX2 GPU fallback)
 *   <name>.ktx2                (toktx, if installed)
 *
 * KTX2 mode by file name: `photo-*` / `photo_*` -> ETC1S (small, lossy; photos),
 * everything else (UI screenshots, panels) -> UASTC (high quality) with Zstd supercompression.
 * Mip-maps are generated; colour textures are marked sRGB.
 *
 * toktx comes from KhronosGroup/KTX-Software (https://github.com/KhronosGroup/KTX-Software/releases,
 * or `brew install ktx-software`). Without it the script still writes AVIF/WebP and says so.
 *
 *   pnpm assets:textures
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const SRC = join(process.cwd(), 'assets-src/textures');
const OUT = join(process.cwd(), 'public/textures');
const MAX_SIDE = 2048;

const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
const hasToktx = spawnSync('toktx', ['--version'], { stdio: 'ignore' }).status === 0;

async function main() {
  if (!existsSync(SRC)) {
    console.log(`optimize-textures: ${SRC} does not exist, nothing to do.`);
    return;
  }
  const files = readdirSync(SRC).filter((f) => /\.(png|jpe?g)$/i.test(f));
  if (files.length === 0) {
    console.log('optimize-textures: no images in assets-src/textures.');
    return;
  }
  mkdirSync(OUT, { recursive: true });
  if (!hasToktx) {
    console.warn('  toktx not found on PATH: skipping KTX2 (AVIF/WebP only). See README.');
  }

  for (const f of files) {
    const { name } = parse(f);
    const input = join(SRC, f);
    const resized = sharp(input).resize({
      width: MAX_SIDE,
      height: MAX_SIDE,
      fit: 'inside',
      withoutEnlargement: true,
    });
    await resized
      .clone()
      .avif({ quality: 55, effort: 6 })
      .toFile(join(OUT, `${name}.avif`));
    await resized
      .clone()
      .webp({ quality: 80 })
      .toFile(join(OUT, `${name}.webp`));
    const sizes = [`avif ${kb(statSync(join(OUT, `${name}.avif`)).size)}`];
    sizes.push(`webp ${kb(statSync(join(OUT, `${name}.webp`)).size)}`);

    if (hasToktx) {
      // toktx wants PNG/JPEG without ICC surprises; re-encode the resized image to a temp PNG.
      const tmp = join(OUT, `.${name}.tmp.png`);
      await resized.clone().png().toFile(tmp);
      const photo = /^photo[-_]/i.test(name);
      const codec = photo
        ? ['--encode', 'etc1s', '--clevel', '4', '--qlevel', '160']
        : ['--encode', 'uastc', '--uastc_quality', '2', '--zcmp', '19'];
      try {
        execFileSync(
          'toktx',
          [
            '--t2',
            ...codec,
            '--genmipmap',
            '--assign_oetf',
            'srgb',
            join(OUT, `${name}.ktx2`),
            tmp,
          ],
          { stdio: 'inherit' },
        );
        sizes.push(
          `ktx2(${photo ? 'etc1s' : 'uastc'}) ${kb(statSync(join(OUT, `${name}.ktx2`)).size)}`,
        );
      } finally {
        spawnSync('rm', ['-f', tmp]);
      }
    }
    console.log(`  ${f}: ${sizes.join(', ')}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
