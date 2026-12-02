import { DoubleSide, ShaderMaterial, Vector2, Vector3, type Texture } from 'three';
import { PANEL_H, PANEL_W } from './slots';

/** Extra world units around the panel (total, both sides) covered by the halo plane. */
export const HALO_PAD = 2;

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const sdf = /* glsl */ `
float sdRoundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
`;

// Colours are sRGB triples written straight to the framebuffer (textures are sampled raw), like
// the motif shaders: no colour-space conversion chunk.
const panelFragment = /* glsl */ `
uniform sampler2D uMap;
uniform float uHasMap;
uniform vec3 uAccent;
uniform vec3 uSurface;
uniform float uOpacity;
uniform float uHover;
uniform vec2 uSize;
varying vec2 vUv;
${sdf}
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float d = sdRoundRect(p, uSize * 0.5, 0.16);
  float aa = max(fwidth(d), 1e-4);
  float a = 1.0 - smoothstep(-aa, aa, d);
  vec3 col = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb : uSurface;
  float edge = smoothstep(-0.05 - aa, -0.05 + aa, d);
  col = mix(col, uAccent, edge * (0.85 + 0.15 * uHover));
  gl_FragColor = vec4(col, a * uOpacity);
}
`;

// Soft halo behind the panel: accent glow in dark theme, a dark offset shadow in light theme.
const haloFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uAlpha;
uniform float uOpacity;
uniform vec2 uSize;
uniform vec2 uOffset;
varying vec2 vUv;
${sdf}
void main() {
  vec2 p = (vUv - 0.5) * uSize - uOffset;
  float d = sdRoundRect(p, uSize * 0.5 - vec2(${(HALO_PAD / 2).toFixed(2)}), 0.16);
  float glow = exp(-max(d, 0.0) * 4.5);
  gl_FragColor = vec4(uColor, glow * uAlpha * uOpacity);
}
`;

const blend = { transparent: true, depthWrite: false, side: DoubleSide } as const;

export function createPanelMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    ...blend,
    vertexShader,
    fragmentShader: panelFragment,
    uniforms: {
      uMap: { value: null as Texture | null },
      uHasMap: { value: 0 },
      uAccent: { value: new Vector3(0.4, 0.5, 1) },
      uSurface: { value: new Vector3(0.1, 0.12, 0.16) },
      uOpacity: { value: 0 },
      uHover: { value: 0 },
      uSize: { value: new Vector2(PANEL_W, PANEL_H) },
    },
  });
}

export function createHaloMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    ...blend,
    vertexShader,
    fragmentShader: haloFragment,
    uniforms: {
      uColor: { value: new Vector3(0.4, 0.5, 1) },
      uAlpha: { value: 0.4 },
      uOpacity: { value: 0 },
      uSize: { value: new Vector2(PANEL_W + HALO_PAD, PANEL_H + HALO_PAD) },
      uOffset: { value: new Vector2(0, 0) },
    },
  });
}
