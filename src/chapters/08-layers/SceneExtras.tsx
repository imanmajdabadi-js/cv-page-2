'use client';

import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  BufferGeometry,
  Float32BufferAttribute,
  type Group,
  type LineBasicMaterial,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
} from 'three';
import { useTier } from '@/experience/hooks';
import { experienceStore } from '@/experience/store';
import { useSceneTheme } from '@/theme/useSceneTheme';
import { GLYPH_COUNT, SLAB_D, SLAB_R, SLAB_T, SLAB_W, glyphSegments, slabOutline } from './glyphs';
import { explodeSpacing, layerDim, layerLift, layerY, slabPresence } from './math';

const SLAB_OPACITY = { high: 0.55, medium: 0.28 } as const;
const GLYPH_OPACITY = 0.55;
const EDGE_OPACITY = 0.9;
/** Sideways nudge of the active slab, mirrored in RTL. */
const ACTIVE_SHIFT_X = 0.25;

function lineGeometry(positions: Float32Array): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  return g;
}

/**
 * Seven translucent slabs aligned with the motif's `stack` planes. `high` tier: frosted glass
 * (MeshPhysicalMaterial transmission); `medium`: plain alpha. `low` renders nothing (the DOM
 * card stack replaces it). All animation is a pure function of chapter progress.
 */
export default function SceneExtras() {
  const tier = useTier();
  if (tier === 'low') return null;
  return <Slabs glass={tier === 'high'} />;
}

function Slabs({ glass }: { glass: boolean }) {
  const theme = useSceneTheme();
  const groups = useRef<Array<Group | null>>([]);
  const slabMats = useRef<Array<MeshPhysicalMaterial | MeshStandardMaterial | null>>([]);
  const edgeMats = useRef<Array<LineBasicMaterial | null>>([]);
  const glyphMats = useRef<Array<LineBasicMaterial | null>>([]);

  const edge = useMemo(() => lineGeometry(slabOutline()), []);
  const glyphs = useMemo(
    () => Array.from({ length: GLYPH_COUNT }, (_, i) => lineGeometry(glyphSegments(i))),
    [],
  );

  useFrame(() => {
    const s = experienceStore.getState();
    const p = s.chapterProgress.layers;
    const presence = slabPresence(p);
    const spacing = explodeSpacing(p);
    const shift = s.dir === 'rtl' ? -ACTIVE_SHIFT_X : ACTIVE_SHIFT_X;
    const t = theme.current;
    const base = glass ? SLAB_OPACITY.high : SLAB_OPACITY.medium;
    for (let i = 0; i < GLYPH_COUNT; i++) {
      const g = groups.current[i];
      if (!g) continue;
      g.visible = presence > 0.002;
      if (!g.visible) continue;
      const lift = layerLift(p, i);
      g.position.set((lift / 0.15) * shift, layerY(i, spacing) + lift, 0);
      const k = presence * layerDim(p, i);
      const m = slabMats.current[i];
      if (m) {
        m.color.setRGB(t.pointColor[0], t.pointColor[1], t.pointColor[2]);
        m.opacity = base * k;
      }
      const e = edgeMats.current[i];
      if (e) {
        e.color.setRGB(t.lineColor[0], t.lineColor[1], t.lineColor[2]);
        e.opacity = EDGE_OPACITY * k;
      }
      const gm = glyphMats.current[i];
      if (gm) {
        gm.color.setRGB(t.rimColor[0], t.rimColor[1], t.rimColor[2]);
        gm.opacity = GLYPH_OPACITY * k;
      }
    }
  });

  const top = SLAB_T / 2 + 0.003;
  return (
    <>
      {glyphs.map((glyph, i) => (
        <group
          key={i}
          ref={(el) => {
            groups.current[i] = el;
          }}
          visible={false}
        >
          <RoundedBox args={[SLAB_W, SLAB_T, SLAB_D]} radius={SLAB_R * 0.25} smoothness={2}>
            {glass ? (
              <meshPhysicalMaterial
                ref={(m) => {
                  slabMats.current[i] = m;
                }}
                transparent
                transmission={0.9}
                thickness={0.4}
                roughness={0.25}
                ior={1.2}
                depthWrite={false}
              />
            ) : (
              <meshStandardMaterial
                ref={(m) => {
                  slabMats.current[i] = m;
                }}
                transparent
                roughness={0.5}
                depthWrite={false}
              />
            )}
          </RoundedBox>
          <lineLoop geometry={edge} position={[0, top, 0]}>
            <lineBasicMaterial
              ref={(m) => {
                edgeMats.current[i] = m;
              }}
              transparent
              depthWrite={false}
            />
          </lineLoop>
          <lineSegments geometry={glyph} position={[0, top, 0]}>
            <lineBasicMaterial
              ref={(m) => {
                glyphMats.current[i] = m;
              }}
              transparent
              depthWrite={false}
            />
          </lineSegments>
        </group>
      ))}
    </>
  );
}
