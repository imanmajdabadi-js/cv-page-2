import { describe, expect, it } from 'vitest';
import { dprForTier, parseOverrides, stepDownTier, tierFromSignals } from '../device';

const desktop = { width: 1440, finePointer: true, cores: 8, memoryGb: 8, gpuTier: 3 };

describe('tierFromSignals', () => {
  it('desktop with a good GPU is high', () => {
    expect(tierFromSignals(desktop)).toBe('high');
  });
  it('phones are low', () => {
    expect(tierFromSignals({ ...desktop, width: 390, finePointer: false })).toBe('low');
  });
  it('weak GPUs (tier <= 1) are low', () => {
    expect(tierFromSignals({ ...desktop, gpuTier: 1 })).toBe('low');
    expect(tierFromSignals({ ...desktop, gpuTier: 0 })).toBe('low');
  });
  it('GPU tier 2 is medium', () => {
    expect(tierFromSignals({ ...desktop, gpuTier: 2 })).toBe('medium');
  });
  it('tablets (narrow or coarse pointer) are medium', () => {
    expect(tierFromSignals({ ...desktop, width: 820, finePointer: false })).toBe('medium');
    expect(tierFromSignals({ ...desktop, finePointer: false })).toBe('medium');
  });
  it('few cores or little memory lowers the tier', () => {
    expect(tierFromSignals({ ...desktop, cores: 2 })).toBe('low');
    expect(tierFromSignals({ ...desktop, memoryGb: 4 })).toBe('medium');
  });
  it('unknown signals do not downgrade', () => {
    expect(tierFromSignals({ width: 1440, finePointer: true })).toBe('high');
  });
  it('override wins', () => {
    expect(tierFromSignals({ ...desktop, override: 'low' })).toBe('low');
    expect(tierFromSignals({ width: 390, finePointer: false, override: 'high' })).toBe('high');
  });
});

describe('helpers', () => {
  it('steps down once per call and stops at low', () => {
    expect(stepDownTier('high')).toBe('medium');
    expect(stepDownTier('medium')).toBe('low');
    expect(stepDownTier('low')).toBe('low');
  });
  it('lowers the DPR cap with the tier', () => {
    expect(dprForTier('high')[1]).toBeGreaterThan(dprForTier('medium')[1]);
    expect(dprForTier('low')[1]).toBeLessThanOrEqual(1.5);
  });
  it('parses overrides', () => {
    expect(parseOverrides('?tier=low&webgl=0')).toEqual({ tier: 'low', webgl: false });
    expect(parseOverrides('?tier=bogus')).toEqual({ tier: null, webgl: null });
    expect(parseOverrides('')).toEqual({ tier: null, webgl: null });
  });
});
