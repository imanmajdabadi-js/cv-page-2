import { describe, expect, it } from 'vitest';
import { generateState } from '../buffers.core';
import { MOTIF_STATE_IDS, motifStates } from '../states';
import { mulberry32 } from '../random';

/** Generous per-state bounds: [halfX, yMin, yMax, zMin, zMax] boxes (radius ~3 for most). */
const BOX: Record<string, [number, number, number, number, number]> = {
  seed: [2.1, -2.1, 2.1, -2.1, 2.1],
  structure: [2.9, -2.9, 2.9, -2.9, 2.9],
  unfold: [3.7, -3.7, 3.7, -3.7, 3.7],
  grid: [2.25, -2.25, 2.25, -2.25, 2.25],
  network: [3.4, -3.4, 3.4, -3.4, 3.4],
  converge: [3.1, -3.1, 3.1, -0.5, 0.5],
  ring: [3.6, -3.6, 3.6, -3.6, 3.6],
  constellation: [7, -4, 4, -10, 2],
  stack: [2.8, -2.71, 2.71, -2, 2],
  calm: [3.05, -3.05, 3.05, -3.05, 3.05],
  resolved: [3, -3, 3, -3, 3],
};

describe.each([1500, 4000, 997])('motif state generators (count=%i)', (count) => {
  it.each(MOTIF_STATE_IDS)('%s is deterministic, finite and in bounds', (id) => {
    const gen = motifStates[id];
    expect(gen.id).toBe(id);
    const a = new Float32Array(count * 3);
    const b = new Float32Array(count * 3);
    gen.positions(count, 1337, a);
    gen.positions(count, 1337, b);
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(a.every(Number.isFinite)).toBe(true);
    const [hx, y0, y1, z0, z1] = BOX[id]!;
    for (let i = 0; i < count; i++) {
      expect(Math.abs(a[i * 3]!)).toBeLessThanOrEqual(hx);
      expect(a[i * 3 + 1]).toBeGreaterThanOrEqual(y0);
      expect(a[i * 3 + 1]).toBeLessThanOrEqual(y1);
      expect(a[i * 3 + 2]).toBeGreaterThanOrEqual(z0);
      expect(a[i * 3 + 2]).toBeLessThanOrEqual(z1);
    }
    // a different seed gives a different layout (except the seedless grid lattice)
    if (id !== 'grid') {
      const c = new Float32Array(count * 3);
      gen.positions(count, 99, c);
      expect(Array.from(c)).not.toEqual(Array.from(a));
    }
  });

  it.each(MOTIF_STATE_IDS)('%s aux and edges are valid', (id) => {
    const { positions, aux, edges } = generateState(id, count, 1337);
    expect(positions.length).toBe(count * 3);
    expect(aux.length).toBe(count);
    for (const v of aux) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(edges.length % 2).toBe(0);
    expect(edges.length / 2).toBeLessThanOrEqual(count * 2);
    for (const e of edges) expect(e).toBeLessThan(count);
    const again = generateState(id, count, 1337).edges;
    expect(Array.from(again)).toEqual(Array.from(edges));
    if (motifStates[id].edges) {
      expect(edges.length).toBeGreaterThan(0);
      for (let i = 0; i < edges.length; i += 2) expect(edges[i]).not.toBe(edges[i + 1]);
    }
  });

  it('stack has exactly 7 distinct y levels', () => {
    const out = new Float32Array(count * 3);
    motifStates.stack.positions(count, 1337, out);
    const ys = new Set<number>();
    for (let i = 0; i < count; i++) ys.add(Math.round(out[i * 3 + 1]! * 1000));
    expect(ys.size).toBe(7);
  });
});

describe('prng', () => {
  it('mulberry32 is deterministic and in [0, 1)', () => {
    const a = mulberry32(5);
    const b = mulberry32(5);
    for (let i = 0; i < 100; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
