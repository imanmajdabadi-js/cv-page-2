# 3D / texture asset pipeline

Real `.glb` models and textures are not shipped yet (the motif is procedural). This pipeline makes
adding them safe: everything is compressed, self-hosted and cache-immutable.

```
assets-src/models/*.glb          ->  public/models/*.glb     Draco + quantize (pnpm assets:models)
assets-src/textures/*.png|jpg    ->  public/textures/*       .avif .webp .ktx2 (pnpm assets:textures)
node_modules (three, detect-gpu) ->  public/draco, /basis, /detect-gpu   (pnpm assets:decoders)
```

`pnpm assets:build` runs all three. `pnpm assets:samples` writes a sample `.glb` and a UI-like PNG
into `assets-src/` so the pipeline can be tried without authored files. `public/draco`,
`public/basis` and `public/detect-gpu` are git-ignored: they are copied by `postinstall` and by
`pnpm build`.

## Models (`optimize-models.ts`)

`@gltf-transform/functions`: dedup, prune, weld, quantize, Draco (edgebreaker). Output keeps the
same file name. Embedded textures are not touched; reference external `.ktx2` textures instead.

## Textures (`optimize-textures.ts`)

- `sharp` writes `<name>.avif` and `<name>.webp` (max side 2048). Use them for DOM images and as the
  fallback for GPU textures.
- `toktx` writes `<name>.ktx2` with mip-maps and sRGB: UASTC + Zstd for UI screenshots and panels,
  ETC1S for files named `photo-*`. **`toktx` is an external binary** (KTX-Software):
  - macOS: `brew install ktx-software`
  - Linux / Windows: download the installer from
    https://github.com/KhronosGroup/KTX-Software/releases and make sure `toktx` is on `PATH`.
    Without it the script still produces AVIF/WebP and prints a warning.

## Using assets at runtime (`src/scene/loaders.ts`, canvas code only)

- `getGLTFLoader(gl)`: singleton `GLTFLoader` with `DRACOLoader` (`/draco/`) and `KTX2Loader`
  (`/basis/`, `detectSupport(gl)`).
- `loadCompressedTexture(gl, '/textures/x.ktx2', '/textures/x.webp')` and the hook
  `useCompressedTexture(url, fallbackUrl)`: KTX2 through the Basis transcoder, falling back to the
  plain image when KTX2 cannot load. The chapter 07 panels already use it for any `.ktx2` source.
- Only chapters within +-1 of the active one are mounted (`ActiveExtras`), so their textures are
  requested on demand and the next chapter's assets are fetched while the current one is on screen.

## Caching

`next.config.ts` sets `Cache-Control: public, max-age=31536000, immutable` for `/_next/static`,
`/models`, `/textures`, `/draco`, `/basis` and `/detect-gpu`. Never overwrite a file under
`/models` or `/textures` in place: give a changed asset a new name.
