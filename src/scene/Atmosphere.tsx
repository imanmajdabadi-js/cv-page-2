'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Fog,
  Group,
  PointsMaterial,
  SRGBColorSpace,
} from 'three';
import { useSceneTheme } from '@/theme/useSceneTheme';
import { useTier } from '@/experience/hooks';
import type { DeviceTier } from '@/experience/store';
import { experienceStore } from '@/experience/store';

interface Layer {
  z: number; // centre depth (world)
  depth: number; // thickness
  radius: number; // xy spread
  size: number;
  opacity: number;
  parallax: number; // fraction of camera movement the layer follows (0 = fixed to world)
}

const LAYERS: Layer[] = [
  { z: -6, depth: 8, radius: 14, size: 0.05, opacity: 0.55, parallax: 0.15 },
  { z: -16, depth: 12, radius: 24, size: 0.08, opacity: 0.4, parallax: 0.35 },
  { z: -30, depth: 16, radius: 40, size: 0.14, opacity: 0.3, parallax: 0.6 },
];

const COUNTS: Record<DeviceTier, number[]> = {
  high: [500, 400, 300],
  medium: [220, 180, 120],
  low: [90, 70, 50],
};

/** Deterministic PRNG so layers are stable across renders. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGeometry(layer: Layer, count: number, seed: number): BufferGeometry {
  const rand = mulberry32(seed);
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand()) * layer.radius;
    pos[i * 3] = Math.cos(a) * rr;
    pos[i * 3 + 1] = Math.sin(a) * rr * 0.7;
    pos[i * 3 + 2] = layer.z + (rand() - 0.5) * layer.depth;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  return g;
}

/** Theme clear color + fog (lerped by useSceneTheme) and sparse multi-depth dust. */
export function Atmosphere() {
  const theme = useSceneTheme();
  const tier = useTier();
  const bg = useRef<Color>(null);
  const fog = useRef<Fog>(null);
  const groups = useRef<(Group | null)[]>([]);
  const materials = useRef<(PointsMaterial | null)[]>([]);

  const geometries = useMemo(
    () => LAYERS.map((l, i) => buildGeometry(l, COUNTS[tier][i]!, 1337 + i * 97)),
    [tier],
  );

  useFrame(({ camera }) => {
    const t = theme.current;
    bg.current?.setRGB(t.clear[0], t.clear[1], t.clear[2], SRGBColorSpace);
    if (fog.current) {
      fog.current.color.setRGB(t.clear[0], t.clear[1], t.clear[2], SRGBColorSpace);
      fog.current.near = t.fogNear;
      fog.current.far = t.fogFar;
    }
    const reduced = experienceStore.getState().reducedMotion;
    LAYERS.forEach((layer, i) => {
      materials.current[i]?.color.setRGB(
        t.pointColor[0],
        t.pointColor[1],
        t.pointColor[2],
        SRGBColorSpace,
      );
      const g = groups.current[i];
      if (g) {
        // Parallax: deeper layers follow the camera more, so they appear to move less.
        const f = reduced ? 0 : layer.parallax;
        g.position.set(camera.position.x * f, camera.position.y * f, camera.position.z * f);
      }
    });
  });

  return (
    <>
      <color ref={bg} attach="background" args={['#07080C']} />
      <fog ref={fog} attach="fog" args={['#07080C', 8, 40]} />
      {LAYERS.map((layer, i) => (
        <group
          key={`${tier}-${i}`}
          ref={(el) => {
            groups.current[i] = el;
          }}
        >
          <points geometry={geometries[i]} frustumCulled={false}>
            <pointsMaterial
              ref={(el) => {
                materials.current[i] = el;
              }}
              size={layer.size}
              sizeAttenuation
              transparent
              opacity={layer.opacity}
              depthWrite={false}
              fog
            />
          </points>
        </group>
      ))}
    </>
  );
}
