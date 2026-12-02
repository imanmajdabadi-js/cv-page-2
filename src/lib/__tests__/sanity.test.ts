import { describe, expect, it } from 'vitest';
import { defaultLocale, localeDir } from '@/i18n/config';

describe('sanity', () => {
  it('runs tests with the @ alias', () => {
    expect(localeDir[defaultLocale]).toBe('ltr');
  });
});
