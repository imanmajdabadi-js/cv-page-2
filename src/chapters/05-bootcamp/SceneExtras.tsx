'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { useTier } from '@/experience/hooks';
import { experienceStore } from '@/experience/store';
import { useSceneTheme } from '@/theme/useSceneTheme';
import { FORM_COUNT, LINE_COUNT, spiralPath, travel } from './paths';

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// Procedural dashed strip: dashes run along the strip's length (uv.x).
const fragmentShader = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float dash = step(0.35, fract(vUv.x * 7.0));
  float edge = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
  gl_FragColor = vec4(uColor, dash * edge * uOpacity);
}`;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const FORM_SHAPES = ['octahedron', 'tetrahedron', 'box', 'icosahedron', 'octahedron'] as const;

/** Chapter 05 in-canvas elements: code-line strips and small forms converging into the emblem. */
export default function BootcampSceneExtras() {
  const tier = useTier();
  const lines = LINE_COUNT[tier];
  const forms = FORM_COUNT[tier];
  // Tier `low` uses the DOM/SVG strips in the chapter section instead.
  if (lines + forms === 0) return null;
  return <Converging lines={lines} forms={forms} />;
}

function Converging({ lines, forms }: { lines: number; forms: number }) {
  const theme = useSceneTheme();
  const group = useRef<Group>(null);
  const lineMeshes = useRef<Array<Mesh | null>>([]);
  const formMeshes = useRef<Array<Mesh | null>>([]);

  const lineCurves = useMemo(
    () =>
      Array.from(
        { length: lines },
        (_, i) => new CatmullRomCurve3(spiralPath(i, lines, 5, 0).map((p) => new Vector3(...p))),
      ),
    [lines],
  );
  const formCurves = useMemo(
    () =>
      Array.from(
        { length: forms },
        (_, i) => new CatmullRomCurve3(spiralPath(i, forms, 11, 1).map((p) => new Vector3(...p))),
      ),
    [forms],
  );
  const lineMats = useMemo(
    () =>
      Array.from(
        { length: lines },
        () =>
          new ShaderMaterial({
            uniforms: { uColor: { value: new Color() }, uOpacity: { value: 0 } },
            vertexShader,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            blending: AdditiveBlending,
            side: DoubleSide,
          }),
      ),
    [lines],
  );
  const formMats = useMemo(
    () =>
      Array.from(
        { length: forms },
        () => new MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0 }),
      ),
    [forms],
  );
  useEffect(
    () => () => {
      lineMats.forEach((m) => m.dispose());
      formMats.forEach((m) => m.dispose());
    },
    [lineMats, formMats],
  );

  const tmp = useMemo(() => ({ p: new Vector3(), tan: new Vector3(), c: new Color() }), []);

  useFrame(() => {
    const s = experienceStore.getState();
    const reduced = s.reducedMotion;
    const sign = s.dir === 'rtl' ? -1 : 1;
    const cp = Number.isFinite(s.chapterProgress.bootcamp) ? s.chapterProgress.bootcamp : 0;
    const th = theme.current;
    if (group.current) group.current.visible = !reduced;
    if (reduced) return;
    tmp.c.setRGB(th.lineColor[0], th.lineColor[1], th.lineColor[2], SRGBColorSpace);

    for (let i = 0; i < lines; i++) {
      const mesh = lineMeshes.current[i];
      if (!mesh) continue;
      const t = travel(cp, i);
      const curve = lineCurves[i]!;
      curve.getPoint(t, tmp.p);
      curve.getTangent(t, tmp.tan);
      mesh.position.set(tmp.p.x * sign, tmp.p.y, tmp.p.z);
      mesh.rotation.z = Math.atan2(tmp.tan.y, tmp.tan.x * sign);
      mesh.scale.set(1.1 * (1 - 0.65 * t), 1, 1);
      const mat = mesh.material as ShaderMaterial;
      mat.uniforms.uColor!.value.copy(tmp.c);
      mat.uniforms.uOpacity!.value = smooth(0, 0.12, t) * (1 - smooth(0.82, 1, t)) * 0.9;
    }
    for (let i = 0; i < forms; i++) {
      const mesh = formMeshes.current[i];
      if (!mesh) continue;
      const t = travel(cp, i + 3);
      formCurves[i]!.getPoint(t, tmp.p);
      mesh.position.set(tmp.p.x * sign, tmp.p.y, tmp.p.z);
      mesh.rotation.set(t * 5 + i, t * 7, 0);
      mesh.scale.setScalar(0.22 * (1 - 0.7 * t));
      const mat = mesh.material as MeshBasicMaterial;
      mat.color.copy(tmp.c);
      mat.opacity = smooth(0, 0.1, t) * (1 - smooth(0.85, 1, t)) * 0.9;
    }
  });

  return (
    <group ref={group}>
      {lineMats.map((m, i) => (
        <mesh
          key={`l${i}`}
          ref={(el) => {
            lineMeshes.current[i] = el;
          }}
          material={m}
        >
          <planeGeometry args={[1, 0.03]} />
        </mesh>
      ))}
      {formMats.map((m, i) => (
        <mesh
          key={`f${i}`}
          ref={(el) => {
            formMeshes.current[i] = el;
          }}
          material={m}
        >
          <Shape kind={FORM_SHAPES[i % FORM_SHAPES.length]!} />
        </mesh>
      ))}
    </group>
  );
}

function Shape({ kind }: { kind: (typeof FORM_SHAPES)[number] }) {
  switch (kind) {
    case 'tetrahedron':
      return <tetrahedronGeometry args={[1]} />;
    case 'box':
      return <boxGeometry args={[1.3, 1.3, 1.3]} />;
    case 'icosahedron':
      return <icosahedronGeometry args={[1]} />;
    default:
      return <octahedronGeometry args={[1]} />;
  }
}
