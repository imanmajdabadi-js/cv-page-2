// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { formatMonthYear, formatNumber, formatRange } from '../format';

describe('format', () => {
  it('formats month/year in en as "Mon YYYY"', () => {
    expect(formatMonthYear('2021-03', 'en')).toBe('Mar 2021');
    expect(formatMonthYear('2020-01', 'en')).toBe('Jan 2020');
  });
  it('formats month/year in fa as Solar Hijri with Persian digits', () => {
    // 2021-03 (Gregorian, 1st of March) = 11 Esfand 1399
    const out = formatMonthYear('2021-03', 'fa');
    expect(out).toContain('۱۳۹۹');
    expect(out).not.toMatch(/[0-9]/);
    expect(out).toContain('اسفند');
  });
  it('passes TODO and unparseable values through unchanged', () => {
    expect(formatMonthYear('TODO: YYYY-MM', 'en')).toBe('TODO: YYYY-MM');
    expect(formatMonthYear('TODO: YYYY-MM', 'fa')).toBe('TODO: YYYY-MM');
    expect(formatMonthYear('soon', 'en')).toBe('soon');
  });
  it('formats ranges, using the present label for a null end', () => {
    expect(formatRange('2018-01', '2021-02', 'en', 'Present')).toBe('Jan 2018 – Feb 2021');
    expect(formatRange('2021-03', null, 'en', 'Present')).toBe('Mar 2021 – Present');
    const fa = formatRange('2021-03', null, 'fa', 'اکنون');
    expect(fa.endsWith('– اکنون')).toBe(true);
    expect(fa).not.toMatch(/[0-9]/);
    expect(formatRange('TODO: a', 'TODO: b', 'en', 'Present')).toBe('TODO: a – TODO: b');
  });
  it('formats numbers per locale', () => {
    expect(formatNumber(1234567, 'en')).toBe('1,234,567');
    const fa = formatNumber(1234, 'fa');
    expect(fa).not.toMatch(/[0-9]/);
    expect(fa).toMatch(/[۰-۹]/);
    expect(formatNumber('TODO: count', 'fa')).toBe('TODO: count');
  });
});
