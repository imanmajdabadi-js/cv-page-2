import { rngFor, type Rng } from '../random';

/** Helpers shared by the baseline state generators. Chapter tasks may stop using them. */

const PHI = (1 + Math.sqrt(5)) / 2;
const RAW: Array<[number, number, number]> = [
  [-1, PHI, 0],
  [1, PHI, 0],
  [-1, -PHI, 0],
  [1, -PHI, 0],
  [0, -1, PHI],
  [0, 1, PHI],
  [0, -1, -PHI],
  [0, 1, -PHI],
  [PHI, 0, -1],
  [PHI, 0, 1],
  [-PHI, 0, -1],
  [-PHI, 0, 1],
];
const NORM = Math.hypot(1, PHI);
/** Unit-radius icosahedron vertices. */
export const ICO_VERTS = RAW.map(([x, y, z]) => [x / NORM, y / NORM, z / NORM] as const);
export const ICO_FACES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
]; // prettier-ignore

export const SHELL_RADII = [0.9, 1.4, 1.9] as const;
export const SHELL_LAYERS = SHELL_RADII.length;

/**
 * Points on 3 nested flat-faced icosahedra (crystal facets). Point i belongs to layer
 * `i % 3`, so every layer is evenly populated for any count. Optionally writes the layer
 * (0..2) per point into `layerOut`.
 */
export function shellPoints(
  count: number,
  seed: number,
  salt: number,
  out: Float32Array,
  scale = 1,
  radialJitter = 0,
  layerOut?: Uint8Array,
): void {
  const rng = rngFor(seed, salt);
  for (let i = 0; i < count; i++) {
    const layer = i % SHELL_LAYERS;
    const face = ICO_FACES[Math.floor(rng() * 20)]!;
    const a = ICO_VERTS[face[0]]!;
    const b = ICO_VERTS[face[1]]!;
    const c = ICO_VERTS[face[2]]!;
    const r1 = Math.sqrt(rng());
    const r2 = rng();
    const wa = 1 - r1;
    const wb = r1 * (1 - r2);
    const wc = r1 * r2;
    // Each layer is twisted a little so the nested shells read as separate crystals.
    const twist = layer * 0.38;
    const x = a[0] * wa + b[0] * wb + c[0] * wc;
    const y = a[1] * wa + b[1] * wb + c[1] * wc;
    const z = a[2] * wa + b[2] * wb + c[2] * wc;
    const cs = Math.cos(twist);
    const sn = Math.sin(twist);
    const j = radialJitter ? 1 + (rng() - 0.5) * radialJitter : 1;
    const k = SHELL_RADII[layer]! * scale * j;
    out[i * 3] = (x * cs + z * sn) * k;
    out[i * 3 + 1] = y * k;
    out[i * 3 + 2] = (-x * sn + z * cs) * k;
    if (layerOut) layerOut[i] = layer;
  }
}

/**
 * k-nearest-neighbour edges (deduplicated, i < j order not guaranteed) using a uniform grid, so
 * 9000 points cost a few ms. Result length is always even and <= count*2 pairs.
 */
export function knnEdges(pos: Float32Array, count: number, k: number): Uint32Array {
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;
  for (let i = 0; i < count; i++) {
    const x = pos[i * 3]!, y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]!;
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  } // prettier-ignore
  const ex = Math.max(maxX - minX, 1e-3);
  const ey = Math.max(maxY - minY, 1e-3);
  const ez = Math.max(maxZ - minZ, 1e-3);
  const cell = Math.max(Math.cbrt((ex * ey * ez) / Math.max(1, count)) * 1.6, 1e-3);
  const nx = Math.min(64, Math.floor(ex / cell) + 1);
  const ny = Math.min(64, Math.floor(ey / cell) + 1);
  const nz = Math.min(64, Math.floor(ez / cell) + 1);
  const cx = ex / nx + 1e-6,
    cy = ey / ny + 1e-6,
    cz = ez / nz + 1e-6;
  const cellOf = (i: number) => {
    const gx = Math.min(nx - 1, Math.floor((pos[i * 3]! - minX) / cx));
    const gy = Math.min(ny - 1, Math.floor((pos[i * 3 + 1]! - minY) / cy));
    const gz = Math.min(nz - 1, Math.floor((pos[i * 3 + 2]! - minZ) / cz));
    return [gx, gy, gz] as const;
  };
  // Counting-sort the points into cells.
  const cells = nx * ny * nz;
  const start = new Uint32Array(cells + 1);
  const cellIdx = new Uint32Array(count);
  for (let i = 0; i < count; i++) {
    const [gx, gy, gz] = cellOf(i);
    const c = gx + nx * (gy + ny * gz);
    cellIdx[i] = c;
    start[c + 1]!++;
  }
  for (let c = 0; c < cells; c++) start[c + 1]! += start[c]!;
  const fill = start.slice(0, cells);
  const order = new Uint32Array(count);
  for (let i = 0; i < count; i++) order[fill[cellIdx[i]!]!++] = i;

  const maxPairs = count * 2;
  const seen = new Set<number>();
  const out: number[] = [];
  const bestD = new Float32Array(k);
  const bestI = new Int32Array(k);
  for (let i = 0; i < count && out.length < maxPairs * 2; i++) {
    const [gx, gy, gz] = cellOf(i);
    bestD.fill(Infinity);
    bestI.fill(-1);
    const px = pos[i * 3]!,
      py = pos[i * 3 + 1]!,
      pz = pos[i * 3 + 2]!;
    for (let dz = -1; dz <= 1; dz++) {
      const z = gz + dz;
      if (z < 0 || z >= nz) continue;
      for (let dy = -1; dy <= 1; dy++) {
        const y = gy + dy;
        if (y < 0 || y >= ny) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const x = gx + dx;
          if (x < 0 || x >= nx) continue;
          const c = x + nx * (y + ny * z);
          for (let s = start[c]!; s < start[c + 1]!; s++) {
            const j = order[s]!;
            if (j === i) continue;
            const ddx = pos[j * 3]! - px,
              ddy = pos[j * 3 + 1]! - py,
              ddz = pos[j * 3 + 2]! - pz;
            const d = ddx * ddx + ddy * ddy + ddz * ddz;
            if (d >= bestD[k - 1]!) continue;
            let m = k - 1;
            while (m > 0 && bestD[m - 1]! > d) {
              bestD[m] = bestD[m - 1]!;
              bestI[m] = bestI[m - 1]!;
              m--;
            }
            bestD[m] = d;
            bestI[m] = j;
          }
        }
      }
    }
    for (let m = 0; m < k; m++) {
      const j = bestI[m]!;
      if (j < 0) continue;
      const a = Math.min(i, j);
      const b = Math.max(i, j);
      const key = a * count + b;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(a, b);
      if (out.length >= maxPairs * 2) break;
    }
  }
  return Uint32Array.from(out);
}

/** Fills `out` with `value`. */
export function fillAux(out: Float32Array, count: number, value: number): void {
  out.fill(value, 0, count);
}

export type { Rng };
