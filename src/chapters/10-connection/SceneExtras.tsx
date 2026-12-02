'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Object3D,
} from 'three';
import { experienceStore } from '@/experience/store';
import { useTier } from '@/experience/hooks';
import { useSceneTheme } from '@/theme/useSceneTheme';

/** Fraction of chapter progress over which the echoes travel inward and dissolve. */
const CONVERGE_END = 0.6;
const FADE_IN = 0.08;

interface Echo {
  obj: Object3D;
  mat: LineBasicMaterial | MeshBasicMaterial;
  dir: [number, number, number]; // unit-ish start direction
  dist: number;
  base: number; // base opacity
  spin: number; // radians over the whole convergence
  rotZ: number;
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function lineMat(): LineBasicMaterial {
  return new LineBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 });
}
function meshMat(): MeshBasicMaterial {
  return new MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    opacity: 0,
    side: DoubleSide,
  });
}

function polyline(points: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(points, 3));
  return g;
}

/** Cheap echoes of earlier chapters (lines and planes only): orbit ring, bootcamp strips, layer slivers. */
function build(): { group: Group; echoes: Echo[] } {
  const group = new Group();
  const echoes: Echo[] = [];
  const add = (e: Echo) => {
    group.add(e.obj);
    echoes.push(e);
  };

  // Orbit: a thin ring fragment.
  const arc: number[] = [];
  for (let i = 0; i <= 64; i++) {
    const a = -0.7 + (i / 64) * 1.9;
    arc.push(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 0);
  }
  const ringMat = lineMat();
  add({
    obj: new Line(polyline(arc), ringMat),
    mat: ringMat,
    dir: [0.8, 0.45, -0.2],
    dist: 7,
    base: 0.45,
    spin: 1.4,
    rotZ: 0.3,
  });

  // Bootcamp: three stepped line strips.
  const strips: Array<[number, number, number]> = [
    [-0.85, 0.35, 0.15],
    [-0.6, -0.55, -0.3],
    [0.15, -0.9, 0.35],
  ];
  strips.forEach(([x, y, z], i) => {
    const m = lineMat();
    add({
      obj: new Line(
        polyline([-1, 0, 0, -0.35, 0, 0, -0.35, 0.5, 0, 0.35, 0.5, 0, 0.35, 1, 0, 1, 1, 0]),
        m,
      ),
      mat: m,
      dir: [x, y, z],
      dist: 6.5 + i * 0.6,
      base: 0.35,
      spin: -0.9 + i * 0.5,
      rotZ: i * 0.9,
    });
  });

  // Layers: planar slivers.
  const slivers: Array<[number, number, number]> = [
    [0.9, -0.5, -0.4],
    [-0.2, 0.95, 0.3],
    [0.5, 0.75, -0.6],
  ];
  slivers.forEach(([x, y, z], i) => {
    const m = meshMat();
    add({
      obj: new Mesh(new PlaneGeometry(2.6, 0.16), m),
      mat: m,
      dir: [x, y, z],
      dist: 6 + i * 0.5,
      base: 0.16,
      spin: 0.8 - i * 0.6,
      rotZ: -0.4 + i * 0.5,
    });
  });
  return { group, echoes };
}

/** Per-frame update (module level: no allocation, mutates three objects only). */
function animate(group: Group, echoes: Echo[], c: readonly number[]): void {
  const s = experienceStore.getState();
  const p = s.chapterProgress.connection;
  const show = !s.reducedMotion && p > 0;
  group.visible = show;
  if (!show) return;
  const k = 1 - easeInOut(clamp01(p / CONVERGE_END));
  const fadeIn = clamp01(p / FADE_IN);
  const fadeOut = clamp01(k / 0.3);
  const sign = s.dir === 'rtl' ? -1 : 1;
  for (const e of echoes) {
    e.obj.position.set(e.dir[0] * sign * e.dist * k, e.dir[1] * e.dist * k, e.dir[2] * e.dist * k);
    e.obj.rotation.z = (e.rotZ + e.spin * (1 - k)) * sign;
    e.obj.scale.setScalar(0.4 + 0.6 * k);
    e.mat.opacity = e.base * fadeIn * fadeOut;
    e.mat.color.setRGB(c[0]!, c[1]!, c[2]!, SRGBColorSpace);
  }
}

/**
 * Chapter 10 convergence (progress 0..0.6): echoes of the orbit ring, bootcamp strips and layer
 * slivers travel inward and dissolve into the resolved motif. Pure function of chapter progress,
 * so it scrubs back exactly. High/medium tiers only; off under reduced motion.
 */
export default function SceneExtras() {
  const tier = useTier();
  if (tier === 'low') return null;
  return <Echoes />;
}

function Echoes() {
  const theme = useSceneTheme();
  const [{ group, echoes }] = useState(build);

  useEffect(
    () => () => {
      for (const e of echoes) {
        (e.obj as Mesh | Line).geometry.dispose();
        e.mat.dispose();
      }
    },
    [echoes],
  );

  useFrame(() => animate(group, echoes, theme.current.lineColor));

  return <primitive object={group} />;
}
