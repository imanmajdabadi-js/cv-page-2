import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';

const ktx2Load = vi.fn();
const textureLoad = vi.fn();

vi.mock('three/addons/loaders/KTX2Loader.js', () => ({
  KTX2Loader: class {
    setTranscoderPath() {
      return this;
    }
    detectSupport() {
      return this;
    }
    loadAsync = ktx2Load;
    dispose() {}
  },
}));
vi.mock('three', async (orig) => ({
  ...(await orig<typeof import('three')>()),
  TextureLoader: class {
    loadAsync = textureLoad;
  },
}));

import { disposeLoaders, isKtx2, loadCompressedTexture } from '../loaders';

const gl = {} as WebGLRenderer;

describe('loaders', () => {
  beforeEach(() => {
    ktx2Load.mockReset();
    textureLoad.mockReset();
    disposeLoaders();
  });

  it('recognises .ktx2 urls', () => {
    expect(isKtx2('/textures/a.ktx2')).toBe(true);
    expect(isKtx2('/textures/a.ktx2?v=1')).toBe(true);
    expect(isKtx2('/textures/a.webp')).toBe(false);
  });

  it('uses KTX2 when it loads', async () => {
    ktx2Load.mockResolvedValue({ id: 'ktx2' });
    const tex = await loadCompressedTexture(gl, '/textures/a.ktx2', '/textures/a.webp');
    expect(tex).toMatchObject({ id: 'ktx2' });
    expect(textureLoad).not.toHaveBeenCalled();
  });

  it('falls back to the plain image when KTX2 fails', async () => {
    ktx2Load.mockRejectedValue(new Error('no wasm'));
    textureLoad.mockResolvedValue({ id: 'webp' });
    const tex = await loadCompressedTexture(gl, '/textures/a.ktx2', '/textures/a.webp');
    expect(tex).toMatchObject({ id: 'webp' });
    expect(textureLoad).toHaveBeenCalledWith('/textures/a.webp');
  });

  it('rethrows when KTX2 fails and there is no fallback', async () => {
    ktx2Load.mockRejectedValue(new Error('boom'));
    await expect(loadCompressedTexture(gl, '/textures/a.ktx2')).rejects.toThrow('boom');
  });

  it('loads non-KTX2 urls with the regular loader', async () => {
    textureLoad.mockResolvedValue({ id: 'png' });
    await loadCompressedTexture(gl, '/textures/a.png');
    expect(ktx2Load).not.toHaveBeenCalled();
  });
});
