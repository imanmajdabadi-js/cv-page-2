import type { Theme } from './tokens';

/** Colors are sRGB 0..1 triples so they can be lerped without allocation and fed to THREE.Color#setRGB. */
export type RGB = [number, number, number];

export interface SceneTheme {
  clear: RGB; // clear + fog color
  fogNear: number;
  fogFar: number;
  ambient: number;
  keyColor: RGB;
  keyIntensity: number;
  rimColor: RGB;
  rimIntensity: number;
  shadows: number; // 0 | 1, lerped so soft shadows can fade
  pointColor: RGB;
  lineColor: RGB;
  lineAlpha: number;
}

export const SCENE_THEME_DURATION_MS = 600;

export function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
}

export const sceneThemes: Record<Theme, SceneTheme> = {
  dark: {
    clear: hexToRgb('#07080C'),
    fogNear: 8,
    fogFar: 40,
    ambient: 0.25,
    keyColor: hexToRgb('#9DB4FF'),
    keyIntensity: 1.2,
    rimColor: hexToRgb('#3EE6C4'),
    rimIntensity: 2.0,
    shadows: 0,
    pointColor: hexToRgb('#C8D4FF'),
    lineColor: hexToRgb('#6C8CFF'),
    lineAlpha: 0.35,
  },
  light: {
    clear: hexToRgb('#F4F3EF'),
    fogNear: 12,
    fogFar: 60,
    ambient: 0.9,
    keyColor: hexToRgb('#FFFFFF'),
    keyIntensity: 1.6,
    rimColor: hexToRgb('#3A55E0'),
    rimIntensity: 0.6,
    shadows: 1,
    pointColor: hexToRgb('#2B3A8F'),
    lineColor: hexToRgb('#3A55E0'),
    lineAlpha: 0.25,
  },
};

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function cloneSceneTheme(s: SceneTheme): SceneTheme {
  return {
    ...s,
    clear: [...s.clear],
    keyColor: [...s.keyColor],
    rimColor: [...s.rimColor],
    pointColor: [...s.pointColor],
    lineColor: [...s.lineColor],
  };
}

const COLOR_KEYS = ['clear', 'keyColor', 'rimColor', 'pointColor', 'lineColor'] as const;
const NUMBER_KEYS = [
  'fogNear',
  'fogFar',
  'ambient',
  'keyIntensity',
  'rimIntensity',
  'shadows',
  'lineAlpha',
] as const;

/** Mutates `out` in place (no allocation) to lerp(from, to, t). t is clamped to 0..1. */
export function lerpSceneThemeInto(
  out: SceneTheme,
  from: SceneTheme,
  to: SceneTheme,
  t: number,
): SceneTheme {
  const k = Math.min(1, Math.max(0, t));
  for (const key of NUMBER_KEYS) out[key] = lerp(from[key], to[key], k);
  for (const key of COLOR_KEYS) {
    for (let i = 0; i < 3; i++) out[key][i] = lerp(from[key][i]!, to[key][i]!, k);
  }
  return out;
}
