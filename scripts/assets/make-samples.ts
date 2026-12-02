/**
 * Generates tiny sample inputs for the pipeline (a glb with a duplicated box mesh, and a UI-like
 * screenshot PNG) so `pnpm assets:build` can be exercised without authored assets:
 *   pnpm assets:samples && pnpm assets:build
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';

const models = join(process.cwd(), 'assets-src/models');
const textures = join(process.cwd(), 'assets-src/textures');
mkdirSync(models, { recursive: true });
mkdirSync(textures, { recursive: true });

// A subdivided grid (enough vertices for quantize/Draco to matter) with welded-able duplicates.
const N = 24;
const positions: number[] = [];
const indices: number[] = [];
for (let y = 0; y <= N; y++) {
  for (let x = 0; x <= N; x++) {
    positions.push(x / N - 0.5, y / N - 0.5, Math.sin(x / 3) * Math.cos(y / 3) * 0.1);
  }
}
for (let y = 0; y < N; y++) {
  for (let x = 0; x < N; x++) {
    const a = y * (N + 1) + x;
    indices.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
  }
}

const doc = new Document();
const buffer = doc.createBuffer();
const prim = doc
  .createPrimitive()
  .setAttribute(
    'POSITION',
    doc.createAccessor().setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer),
  )
  .setIndices(
    doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(indices)).setBuffer(buffer),
  )
  .setMaterial(doc.createMaterial('sample').setBaseColorFactor([0.2, 0.6, 1, 1]));
const mesh = doc.createMesh('grid').addPrimitive(prim);
const scene = doc.createScene('scene').addChild(doc.createNode('a').setMesh(mesh));
scene.addChild(doc.createNode('b').setMesh(mesh).setTranslation([1.2, 0, 0]));
await new NodeIO().write(join(models, 'sample.glb'), doc);

// 1280x800 "screenshot": flat UI blocks on a gradient.
const W = 1280;
const H = 800;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1020"/><stop offset="1" stop-color="#1c2a4a"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <rect x="48" y="48" width="${W - 96}" height="64" rx="12" fill="#25365e"/>
  <rect x="48" y="144" width="360" height="${H - 192}" rx="12" fill="#1a2748"/>
  <rect x="432" y="144" width="${W - 480}" height="220" rx="12" fill="#2f4a86"/>
  <rect x="432" y="388" width="${W - 480}" height="${H - 436}" rx="12" fill="#1a2748"/>
</svg>`;
writeFileSync(join(textures, 'sample-ui.png'), await sharp(Buffer.from(svg)).png().toBuffer());
console.log('Wrote assets-src/models/sample.glb and assets-src/textures/sample-ui.png');
