import {
  AddEquation,
  CustomBlending,
  DoubleSide,
  IcosahedronGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { MotifStateId } from '@/chapters/types';
import type { RGB } from '@/theme/sceneTheme';

/** Shell opacity/scale per state: visible in seed/structure/resolved, hidden elsewhere. */
export const SHELL_STATE: Record<MotifStateId, { opacity: number; scale: number }> = {
  seed: { opacity: 1, scale: 1.05 },
  structure: { opacity: 0.8, scale: 1.35 },
  unfold: { opacity: 0, scale: 1.5 },
  grid: { opacity: 0, scale: 1.5 },
  network: { opacity: 0, scale: 1.5 },
  converge: { opacity: 0, scale: 1.5 },
  ring: { opacity: 0, scale: 1.5 },
  constellation: { opacity: 0, scale: 1.5 },
  stack: { opacity: 0, scale: 1.5 },
  calm: { opacity: 0, scale: 1.5 },
  resolved: { opacity: 1, scale: 1.45 },
};

/** Per-frame values written by Motif.tsx and read here (no React state, no allocation). */
export interface ShellFrame {
  opacity: number;
  scale: number;
  lightX: number; // pointer-driven key-light direction (-1..1)
  lightY: number;
  color: RGB;
  rim: RGB;
  additive: number;
}

const vertex = /* glsl */ `
varying vec3 vView;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const fragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uRim;
uniform float uOpacity;
uniform float uAdditive;
uniform vec3 uLightDir;
varying vec3 vView;
void main() {
  // Flat facet normal from screen-space derivatives: reads as a crystal.
  vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
  vec3 v = normalize(-vView);
  float fres = pow(1.0 - abs(dot(n, v)), 2.2);
  float lit = 0.65 + 0.35 * max(dot(n, normalize(uLightDir)), 0.0);
  float a = (0.03 + 0.34 * fres) * lit * uOpacity;
  vec3 col = mix(uColor, uRim, fres);
  gl_FragColor = vec4(col * a, a * (1.0 - uAdditive));
}`;

export interface Shell {
  mesh: Mesh;
  /** Applies a frame's values to the uniforms/transform. Allocation-free. */
  update(f: ShellFrame): void;
  dispose(): void;
}

/** Translucent fresnel icosahedron around the lattice. Create only on tiers high/medium. */
export function createShell(): Shell {
  const material = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      uColor: { value: new Vector3() },
      uRim: { value: new Vector3() },
      uOpacity: { value: 0 },
      uAdditive: { value: 1 },
      uLightDir: { value: new Vector3(0.4, 0.6, 0.7) },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const geometry = new IcosahedronGeometry(2, 0);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 0;
  const u = material.uniforms as Record<string, { value: number | Vector3 }>;
  return {
    mesh,
    update(f) {
      u.uOpacity!.value = f.opacity;
      u.uAdditive!.value = f.additive;
      (u.uColor!.value as Vector3).set(f.color[0], f.color[1], f.color[2]);
      (u.uRim!.value as Vector3).set(f.rim[0], f.rim[1], f.rim[2]);
      (u.uLightDir!.value as Vector3).set(0.4 + f.lightX * 0.8, 0.6 - f.lightY * 0.8, 0.7);
      mesh.visible = f.opacity > 0.004;
      mesh.scale.setScalar(f.scale);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
