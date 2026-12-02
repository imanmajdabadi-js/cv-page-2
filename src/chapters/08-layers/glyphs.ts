/**
 * Procedural, text-free glyph patterns drawn on top of each slab (task 13). Pure; each returns
 * 3D line-segment endpoints (x, 0, z) with the slab centred on the origin.
 */
export const SLAB_W = 6.2;
export const SLAB_D = 4.6;
export const SLAB_T = 0.06;
export const SLAB_R = 0.2;

type Seg = [number, number, number, number]; // x1 z1 x2 z2

const rect = (x0: number, z0: number, x1: number, z1: number): Seg[] => [
  [x0, z0, x1, z0],
  [x1, z0, x1, z1],
  [x1, z1, x0, z1],
  [x0, z1, x0, z0],
];

function circle(cx: number, cz: number, r: number, n = 40): Seg[] {
  const out: Seg[] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const b = ((k + 1) / n) * Math.PI * 2;
    out.push([
      cx + Math.cos(a) * r,
      cz + Math.sin(a) * r,
      cx + Math.cos(b) * r,
      cz + Math.sin(b) * r,
    ]);
  }
  return out;
}

const GLYPHS: Array<() => Seg[]> = [
  // UI: window made of rectangles
  () => [
    ...rect(-2.3, -1.4, 2.3, 1.4),
    ...rect(-2.3, -1.4, 2.3, -0.9),
    ...rect(-2.3, -0.9, -1.2, 1.4),
    ...rect(-0.9, -0.5, 0.7, 0.3),
    ...rect(1.0, -0.5, 2.0, 0.3),
    ...rect(-0.9, 0.6, 2.0, 1.1),
  ],
  // State: nodes joined by edges
  () => {
    const n: Array<[number, number]> = [
      [-1.8, -0.8],
      [-0.4, 0.9],
      [0.6, -0.6],
      [1.9, 0.6],
      [0.2, 0.1],
    ];
    const edges = [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [4, 3],
      [0, 4],
    ] as const;
    return [
      ...edges.map(([a, b]): Seg => [n[a]![0], n[a]![1], n[b]![0], n[b]![1]]),
      ...n.flatMap(([x, z]) => rect(x - 0.12, z - 0.12, x + 0.12, z + 0.12)),
    ];
  },
  // Data: rows
  () => {
    const out: Seg[] = [];
    for (let k = 0; k < 6; k++) {
      const z = -1.25 + k * 0.5;
      out.push(
        [-2.3, z, 2.3, z],
        [-2.3, z - 0.12, -2.3, z + 0.12],
        [-0.9, z - 0.12, -0.9, z + 0.12],
      );
    }
    return out;
  },
  // API: arrows
  () => {
    const out: Seg[] = [];
    for (let k = 0; k < 3; k++) {
      const z = -0.9 + k * 0.9;
      const dir = k % 2 === 0 ? 1 : -1;
      const tip = 2.2 * dir;
      out.push(
        [-2.2 * dir, z, tip, z],
        [tip, z, tip - 0.4 * dir, z - 0.25],
        [tip, z, tip - 0.4 * dir, z + 0.25],
      );
    }
    return out;
  },
  // Architecture: grid
  () => {
    const out: Seg[] = [];
    for (let k = 0; k <= 5; k++) {
      const x = -2.4 + k * 0.96;
      out.push([x, -1.5, x, 1.5]);
    }
    for (let k = 0; k <= 4; k++) {
      const z = -1.5 + k * 0.75;
      out.push([-2.4, z, 2.4, z]);
    }
    return out;
  },
  // Performance: speed lines
  () => {
    const out: Seg[] = [];
    const lens = [3.6, 2.4, 4.2, 1.8, 3.0, 2.2, 3.8];
    for (let k = 0; k < lens.length; k++) {
      const z = -1.35 + k * 0.45;
      const end = 2.3;
      out.push([end - lens[k]!, z, end, z]);
    }
    return out;
  },
  // Accessibility: concentric rings
  () => [...circle(0, 0, 0.5), ...circle(0, 0, 1.0), ...circle(0, 0, 1.5)],
];

export const GLYPH_COUNT = GLYPHS.length;

/** Line-segment vertex positions (x,y=0,z pairs) for the glyph of layer `index`. */
export function glyphSegments(index: number): Float32Array {
  const segs = GLYPHS[Math.min(GLYPHS.length - 1, Math.max(0, index))]!();
  const out = new Float32Array(segs.length * 6);
  segs.forEach(([x1, z1, x2, z2], k) => out.set([x1, 0, z1, x2, 0, z2], k * 6));
  return out;
}

/** Closed rounded-rectangle outline (x,0,z triples) used as the slab's accent edge. */
export function slabOutline(w = SLAB_W, d = SLAB_D, r = SLAB_R, seg = 6): Float32Array {
  const pts: number[] = [];
  const corners: Array<[number, number, number]> = [
    [w / 2 - r, d / 2 - r, 0],
    [-w / 2 + r, d / 2 - r, 0.5],
    [-w / 2 + r, -d / 2 + r, 1],
    [w / 2 - r, -d / 2 + r, 1.5],
  ];
  for (const [cx, cz, q] of corners) {
    for (let k = 0; k <= seg; k++) {
      const a = (q + k / seg / 2) * Math.PI;
      pts.push(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r);
    }
  }
  return Float32Array.from(pts);
}
