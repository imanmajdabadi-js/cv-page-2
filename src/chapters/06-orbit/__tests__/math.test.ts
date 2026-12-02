import { describe, expect, it } from 'vitest';
import { timeDateTime } from '../dates';
import {
  activeIndexFromProgress,
  ellipsePoint,
  emphasis,
  frontness,
  keyToRovingAction,
  nodeAngle,
  nodeProgress,
  projectToScreen,
  rovingReducer,
  stageOpacity,
} from '../math';

describe('nodeProgress / activeIndexFromProgress', () => {
  it.each([1, 4, 8])('maps each node to its own progress and back (n=%i)', (n) => {
    for (let i = 0; i < n; i++) {
      const p = nodeProgress(i, n);
      expect(p).toBeCloseTo(0.1 + (0.8 * (i + 0.5)) / n, 10);
      expect(activeIndexFromProgress(p, n)).toBe(i);
    }
  });
  it('clamps outside 0.1..0.9', () => {
    expect(activeIndexFromProgress(0, 4)).toBe(0);
    expect(activeIndexFromProgress(1, 4)).toBe(3);
  });
  it('is monotonic (reversible)', () => {
    let prev = 0;
    for (let p = 0; p <= 1; p += 0.01) {
      const a = activeIndexFromProgress(p, 4);
      expect(a).toBeGreaterThanOrEqual(prev);
      prev = a;
    }
  });
});

describe('nodeAngle', () => {
  it('puts the active node at the front (pi/2)', () => {
    for (const dir of ['ltr', 'rtl'] as const) {
      expect(nodeAngle(2, nodeProgress(2, 4), 4, dir)).toBeCloseTo(Math.PI / 2, 10);
    }
  });
  it('mirrors the rotation direction in rtl', () => {
    const p = nodeProgress(0, 4);
    const ltr = nodeAngle(1, p, 4, 'ltr') - Math.PI / 2;
    const rtl = nodeAngle(1, p, 4, 'rtl') - Math.PI / 2;
    expect(ltr).toBeCloseTo(-rtl, 10);
    expect(ltr).toBeGreaterThan(0);
  });
  it('spaces nodes evenly', () => {
    const a = nodeAngle(0, 0.5, 4, 'ltr');
    const b = nodeAngle(1, 0.5, 4, 'ltr');
    expect(b - a).toBeCloseTo(Math.PI / 2, 10);
  });
});

describe('emphasis / frontness / stageOpacity', () => {
  it('peaks at the front', () => {
    expect(emphasis(1, nodeProgress(1, 4), 4)).toBeCloseTo(1, 10);
    expect(emphasis(0, nodeProgress(1, 4), 4)).toBeCloseTo(0, 10);
    expect(frontness(Math.PI / 2)).toBeCloseTo(1, 10);
    expect(frontness(-Math.PI / 2)).toBeCloseTo(0, 10);
  });
  it('fades at both edges', () => {
    expect(stageOpacity(0)).toBe(0);
    expect(stageOpacity(0.5)).toBe(1);
    expect(stageOpacity(1)).toBe(0);
  });
});

describe('roving tabindex', () => {
  const s = { index: 1, count: 4 };
  it('moves and clamps', () => {
    expect(rovingReducer(s, { type: 'move', delta: 1 }).index).toBe(2);
    expect(rovingReducer(s, { type: 'move', delta: -5 }).index).toBe(0);
    expect(rovingReducer(s, { type: 'move', delta: 9 }).index).toBe(3);
    expect(rovingReducer(s, { type: 'first' }).index).toBe(0);
    expect(rovingReducer(s, { type: 'last' }).index).toBe(3);
    expect(rovingReducer({ index: 0, count: 1 }, { type: 'last' }).index).toBe(0);
  });
  it('maps keys, mirroring Left/Right in rtl', () => {
    expect(keyToRovingAction('ArrowRight', 'ltr')).toEqual({ type: 'move', delta: 1 });
    expect(keyToRovingAction('ArrowRight', 'rtl')).toEqual({ type: 'move', delta: -1 });
    expect(keyToRovingAction('ArrowLeft', 'rtl')).toEqual({ type: 'move', delta: 1 });
    expect(keyToRovingAction('ArrowDown', 'rtl')).toEqual({ type: 'move', delta: 1 });
    expect(keyToRovingAction('ArrowUp', 'ltr')).toEqual({ type: 'move', delta: -1 });
    expect(keyToRovingAction('Home', 'ltr')).toEqual({ type: 'first' });
    expect(keyToRovingAction('End', 'rtl')).toEqual({ type: 'last' });
    expect(keyToRovingAction('Tab', 'ltr')).toBeNull();
  });
});

describe('projectToScreen', () => {
  // identity view; symmetric perspective-like projection: x' = x, y' = y, w = -z
  const view = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const proj = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, 0, 0];
  const out: [number, number, number] = [0, 0, 0];
  it('maps the view axis to the screen centre', () => {
    expect(projectToScreen([0, 0, -5], view, proj, 800, 600, out)).toBe(true);
    expect(out[0]).toBeCloseTo(400);
    expect(out[1]).toBeCloseTo(300);
    expect(out[2]).toBeCloseTo(5);
  });
  it('maps +x right and +y up', () => {
    projectToScreen([1, 1, -2], view, proj, 800, 600, out);
    expect(out[0]).toBeCloseTo(600);
    expect(out[1]).toBeCloseTo(150);
  });
  it('reports points behind the camera', () => {
    expect(projectToScreen([0, 0, 3], view, proj, 800, 600, out)).toBe(false);
  });
});

describe('ellipsePoint / timeDateTime', () => {
  it('front of the ellipse is depth 1', () => {
    expect(ellipsePoint(Math.PI / 2).depth).toBeCloseTo(1, 10);
    expect(ellipsePoint(-Math.PI / 2).depth).toBeCloseTo(0, 10);
  });
  it('builds valid time values only for ISO months', () => {
    expect(timeDateTime('2021-03', null)).toBe('2021-03');
    expect(timeDateTime('2021-03', '2023-01')).toBe('2021-03/2023-01');
    expect(timeDateTime('TODO: YYYY-MM', 'TODO: YYYY-MM')).toBeNull();
  });
});
