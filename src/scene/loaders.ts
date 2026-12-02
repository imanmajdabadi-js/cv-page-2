'use client';

import { useThree } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import { SRGBColorSpace, type Texture, type WebGLRenderer } from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

/**
 * Singleton compressed-asset loaders. Decoders are self-hosted (copied into `public/` by
 * `scripts/assets/copy-decoders.ts`): Draco from `/draco/`, Basis transcoder from `/basis/`.
 * Import this module only from lazy (canvas) code, never from the initial bundle.
 */
export const DRACO_PATH = '/draco/';
export const BASIS_PATH = '/basis/';

let dracoLoader: DRACOLoader | null = null;
let ktx2Loader: KTX2Loader | null = null;
let gltfLoader: GLTFLoader | null = null;
let ktx2Renderer: WebGLRenderer | null = null;

function getDraco(): DRACOLoader {
  dracoLoader ??= new DRACOLoader().setDecoderPath(DRACO_PATH);
  return dracoLoader;
}

/** KTX2 loader bound to the renderer's capabilities (re-detected if the renderer changes). */
export function getKTX2Loader(gl: WebGLRenderer): KTX2Loader {
  ktx2Loader ??= new KTX2Loader().setTranscoderPath(BASIS_PATH);
  if (ktx2Renderer !== gl) {
    ktx2Loader.detectSupport(gl);
    ktx2Renderer = gl;
  }
  return ktx2Loader;
}

/** GLTFLoader with Draco (and KTX2 when a renderer is given) wired in. Singleton. */
export function getGLTFLoader(gl?: WebGLRenderer): GLTFLoader {
  gltfLoader ??= new GLTFLoader().setDRACOLoader(getDraco());
  if (gl) gltfLoader.setKTX2Loader(getKTX2Loader(gl));
  return gltfLoader;
}

/** Releases workers and decoder memory (tests, or when the canvas unmounts for good). */
export function disposeLoaders() {
  dracoLoader?.dispose();
  ktx2Loader?.dispose();
  dracoLoader = ktx2Loader = gltfLoader = ktx2Renderer = null;
}

const isKtx2 = (url: string) => /\.ktx2(\?|$)/i.test(url);

/**
 * Loads `url` as a texture. `.ktx2` goes through the Basis transcoder; if that fails (no worker or
 * WASM support, missing file) it falls back to `fallbackUrl` (a regular image: webp/png/svg).
 * Colour textures are tagged sRGB.
 */
export async function loadCompressedTexture(
  gl: WebGLRenderer,
  url: string,
  fallbackUrl?: string,
): Promise<Texture> {
  if (isKtx2(url)) {
    try {
      const tex = await getKTX2Loader(gl).loadAsync(url);
      tex.colorSpace = SRGBColorSpace;
      return tex;
    } catch (err) {
      if (!fallbackUrl) throw err;
    }
  }
  const { TextureLoader } = await import('three');
  const tex = await new TextureLoader().loadAsync(isKtx2(url) ? fallbackUrl! : url);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * `useCompressedTexture(url, fallbackUrl?)`: the texture once loaded (null before, and when
 * `url` is null or loading failed). Disposes it on change/unmount. Use inside the canvas.
 */
export function useCompressedTexture(url: string | null, fallbackUrl?: string): Texture | null {
  const gl = useThree((s) => s.gl);
  const [state, setState] = useState<{ url: string; tex: Texture } | null>(null);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    let loaded: Texture | null = null;
    loadCompressedTexture(gl, url, fallbackUrl)
      .then((tex) => {
        if (cancelled) return tex.dispose();
        loaded = tex;
        setState({ url, tex });
      })
      .catch(() => {
        /* caller keeps its flat colour */
      });
    return () => {
      cancelled = true;
      loaded?.dispose();
    };
  }, [gl, url, fallbackUrl]);

  return state && state.url === url ? state.tex : null;
}

export { isKtx2 };
