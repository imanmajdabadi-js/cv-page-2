import { describe, expect, it } from 'vitest';
import {
  APPROACH,
  DEPTH,
  activeIndex,
  focusPoseFor,
  makePanelTransform,
  panelAct,
  panelTransform,
  parseProjectParam,
  slotHalfWidth,
  slotProgress,
  stackTransform,
  withProjectParam,
} from '../slots';

const at = (p: number, i: number, n: number, sign: 1 | -1 = 1, focus = 0) =>
  panelTransform(makePanelTransform(), p, i, n, sign, focus);

describe.each([1, 2, 5, 12])('panel slots (n=%i)', (n) => {
  it('depth is monotonic, within [-DEPTH, APPROACH] and varied', () => {
    const zs = Array.from({ length: n }, (_, i) => at(0.5, i, n).z);
    for (const z of zs) {
      expect(z).toBeGreaterThanOrEqual(-DEPTH - 1e-9);
      expect(z).toBeLessThanOrEqual(APPROACH + 1e-9);
    }
    if (n > 1) expect(new Set(zs.map((z) => z.toFixed(3))).size).toBe(n);
  });

  it('each panel is fully active (yaw 0, nearer, bigger) at its own slot', () => {
    for (let i = 0; i < n; i++) {
      const rest = at(slotProgress(i, n) + slotHalfWidth(n), i, n);
      const act = at(slotProgress(i, n), i, n);
      expect(act.act).toBeCloseTo(1);
      expect(act.yaw).toBeCloseTo(0);
      expect(act.z - rest.z).toBeCloseTo(APPROACH);
      expect(act.scale).toBeGreaterThan(rest.scale);
      expect(activeIndex(slotProgress(i, n), n)).toBe(i);
    }
  });
});

describe('panel transform', () => {
  it('is a pure function of progress (reversible)', () => {
    const a = { ...at(0.37, 2, 5) };
    at(0.9, 2, 5);
    at(0.1, 2, 5);
    expect({ ...at(0.37, 2, 5) }).toEqual(a);
  });

  it('alternates sides and mirrors x and yaw in RTL', () => {
    const l = at(1, 0, 5);
    const r = at(1, 1, 5);
    expect(l.x).toBeLessThan(r.x);
    const lr = at(1, 0, 5, -1);
    expect(lr.x).toBeCloseTo(-l.x);
    expect(lr.yaw).toBeCloseTo(-l.yaw);
    expect(Math.abs(l.yaw)).toBeCloseTo((20 * Math.PI) / 180);
  });

  it('fades in at the start and out at the end of the chapter, focus overrides', () => {
    expect(at(0, 0, 5).opacity).toBe(0);
    expect(at(1, 4, 5).opacity).toBe(0);
    expect(at(0.5, 2, 5).opacity).toBeGreaterThan(0.9);
    expect(at(0, 3, 5, 1, 1).opacity).toBeCloseTo(1);
    expect(at(0, 3, 5, 1, 1).act).toBe(1);
  });

  it('panelAct peaks at the slot and decays away from it', () => {
    expect(panelAct(slotProgress(2, 5), 2, 5)).toBeCloseTo(1);
    expect(panelAct(0, 2, 5)).toBe(0);
  });

  it('focus pose frames the active panel head-on', () => {
    const t = at(0, 3, 5, 1, 1);
    const pose = focusPoseFor(3, 5, 1);
    expect(pose.target).toEqual([t.x, t.y, t.z]);
    expect(pose.position[0]).toBeCloseTo(t.x);
    expect(pose.position[2]).toBeGreaterThan(t.z);
  });
});

describe('stack transform', () => {
  it('is flat when centred and receded when off-screen', () => {
    const c = stackTransform(0, 1, 1);
    expect(c.tx + 0).toBeCloseTo(0);
    expect(c.tz + 0).toBeCloseTo(0);
    expect(c.rotY + 0).toBeCloseTo(0);
    expect(c.scale).toBeCloseTo(1);
    const far = stackTransform(1, 1, 1);
    expect(far.tz).toBeLessThan(0);
    expect(far.rotY).not.toBe(0);
    expect(stackTransform(0.5, 1, -1).rotY).toBeCloseTo(-stackTransform(0.5, 1, 1).rotY);
  });
});

describe('deep link', () => {
  const ids = ['legal-office', 'idicorp'];
  it('parses known ids only', () => {
    expect(parseProjectParam('?project=idicorp', ids)).toBe('idicorp');
    expect(parseProjectParam('?a=1&project=legal-office', ids)).toBe('legal-office');
    expect(parseProjectParam('?project=nope', ids)).toBeNull();
    expect(parseProjectParam('?project=', ids)).toBeNull();
    expect(parseProjectParam('', ids)).toBeNull();
  });
  it('sets and removes the param, keeping the rest', () => {
    expect(withProjectParam('http://x.test/en?tier=low#projects', 'idicorp')).toBe(
      '/en?tier=low&project=idicorp#projects',
    );
    expect(withProjectParam('http://x.test/en?project=idicorp&tier=low', null)).toBe(
      '/en?tier=low',
    );
    expect(withProjectParam('http://x.test/en?project=idicorp', null)).toBe('/en');
  });
});
