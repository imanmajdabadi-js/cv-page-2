import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cloneSceneTheme, lerp, lerpRgb, lerpSceneThemeInto, sceneThemes } from '../sceneTheme';
import { contrastRatio, palette, resolveTheme, type Theme, type TokenName } from '../tokens';

const AA_BODY = 4.5;
const AA_LARGE = 3;

describe('contrast (WCAG AA)', () => {
  const pairs: [TokenName, TokenName, number][] = [
    ['text', 'bg', AA_BODY],
    ['muted', 'bg', AA_BODY],
    ['text', 'surface', AA_BODY],
    ['accent', 'bg', AA_LARGE],
    ['danger', 'surface', AA_BODY],
  ];
  for (const theme of ['dark', 'light'] as Theme[]) {
    for (const [fg, bg, min] of pairs) {
      it(`${theme}: ${fg} on ${bg} >= ${min}`, () => {
        expect(contrastRatio(palette[theme][fg], palette[theme][bg])).toBeGreaterThanOrEqual(min);
      });
    }
  }
});

describe('globals.css tokens match palette', () => {
  const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
  for (const theme of ['dark', 'light'] as Theme[]) {
    it(theme, () => {
      const block = css.match(new RegExp(`:root\\[data-theme='${theme}'\\]\\s*\\{([^}]*)\\}`))![1]!;
      for (const [name, hex] of Object.entries(palette[theme])) {
        expect(block.toLowerCase()).toContain(`--${name}: ${hex.toLowerCase()};`);
      }
    });
  }
});

describe('resolveTheme', () => {
  it('explicit choice wins over OS', () => {
    expect(resolveTheme('dark', true)).toBe('dark');
    expect(resolveTheme('light', false)).toBe('light');
  });
  it('falls back to OS preference', () => {
    expect(resolveTheme(null, true)).toBe('light');
    expect(resolveTheme(null, false)).toBe('dark');
  });
  it('defaults to dark; ignores invalid stored values', () => {
    expect(resolveTheme(null, undefined)).toBe('dark');
    expect(resolveTheme('purple', null)).toBe('dark');
  });
});

describe('scene theme lerp', () => {
  it('lerp midpoint', () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerpRgb([0, 0, 0], [1, 0.5, 0.2], 0.5)).toEqual([0.5, 0.25, 0.1]);
  });
  it('halfway between dark and light is the midpoint', () => {
    const d = sceneThemes.dark;
    const l = sceneThemes.light;
    const out = lerpSceneThemeInto(cloneSceneTheme(d), d, l, 0.5);
    expect(out.fogNear).toBe((d.fogNear + l.fogNear) / 2);
    expect(out.ambient).toBeCloseTo((d.ambient + l.ambient) / 2);
    expect(out.clear[0]).toBeCloseTo((d.clear[0] + l.clear[0]) / 2);
    expect(out.lineAlpha).toBeCloseTo(0.3);
  });
  it('endpoints and clamping', () => {
    const d = sceneThemes.dark;
    const l = sceneThemes.light;
    const hi = lerpSceneThemeInto(cloneSceneTheme(d), d, l, 5);
    const lo = lerpSceneThemeInto(cloneSceneTheme(l), d, l, -1);
    expect(hi.fogFar).toBeCloseTo(l.fogFar);
    expect(hi.pointColor[2]).toBeCloseTo(l.pointColor[2]);
    expect(lo.fogFar).toBeCloseTo(d.fogFar);
    expect(lo.pointColor[2]).toBeCloseTo(d.pointColor[2]);
  });
});
