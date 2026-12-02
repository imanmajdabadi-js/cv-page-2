'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import { DoubleSide, type Group, type Mesh, type MeshBasicMaterial } from 'three';
import { useTier } from '@/experience/hooks';
import { experienceStore } from '@/experience/store';
import { orbitPoint } from '@/scene/motif/states/ring';
import { keyframesFor, mirrorPose, registerFocusPose, sampleKeyframes } from '@/scene/timeline';
import { useSceneTheme } from '@/theme/useSceneTheme';
import { definition } from './definition';
import {
  emphasis,
  frontness,
  nodeAngle,
  nodeProgress,
  projectToScreen,
  stageOpacity,
} from './math';
import { orbitDom, setOrbitRendered3d, useOrbitBridge, type OrbitNodeData } from './orbitStore';
import { BUTTON_PX, placeElement } from './place';

/*
 * Why textured planes (not drei <Html>): the logos are depth-sorted and fogged together with
 * the ring, and cost one draw call each. The DOM buttons (OrbitStage) remain the accessible,
 * crisp interaction layer; they are positioned over these nodes every frame from the same
 * projection, so nothing depends on WebGL for access.
 */

const NODE_RADIUS = 0.4;
const scratch: [number, number, number] = [0, 0, 0];
const screen: [number, number, number] = [0, 0, 0];
const ORIGIN: readonly [number, number, number] = [0, 0, 0];

/** Registers one camera focus pose per node: the base pose at that node's scroll position, nudged toward it. */
function useFocusPoses(nodes: readonly OrbitNodeData[]) {
  useEffect(() => {
    const { tier, dir } = experienceStore.getState();
    const n = nodes.length;
    const keyframes = keyframesFor(definition, tier);
    const off: Array<() => void> = [];
    nodes.forEach((node, i) => {
      let base = sampleKeyframes(keyframes, nodeProgress(i, n)).camera;
      if (dir === 'rtl') base = mirrorPose(base);
      const front = orbitPoint(Math.PI / 2, [0, 0, 0]);
      const lateral = (n > 1 ? i / (n - 1) - 0.5 : 0) * 0.6 * (dir === 'rtl' ? -1 : 1);
      off.push(
        registerFocusPose('orbit', node.id, {
          position: [
            base.position[0] + lateral,
            base.position[1] - 0.15,
            base.position[2] + (front[2] - base.position[2]) * 0.1,
          ],
          target: [
            base.target[0] + lateral * 0.5,
            base.target[1] + front[1] * 0.3,
            base.target[2] + front[2] * 0.25,
          ],
          fov: base.fov,
        }),
      );
    });
    return () => off.forEach((fn) => fn());
  }, [nodes]);
}

interface NodesProps {
  nodes: readonly OrbitNodeData[];
}

function OrbitNodes({ nodes }: NodesProps) {
  const n = nodes.length;
  const urls = useMemo(() => nodes.map((x) => x.logoSrc), [nodes]);
  const textures = useTexture(urls);
  const theme = useSceneTheme();
  const { size } = useThree();
  const groups = useRef<Array<Group | null>>([]);
  const discs = useRef<Array<Mesh | null>>([]);
  const logos = useRef<Array<Mesh | null>>([]);
  const rims = useRef<Array<Mesh | null>>([]);
  const core = useRef<Group>(null);
  const coreMat = useRef<MeshBasicMaterial>(null);
  const haloMat = useRef<MeshBasicMaterial>(null);

  useFocusPoses(nodes);

  useFrame(({ camera }) => {
    const state = experienceStore.getState();
    const p = state.chapterProgress.orbit;
    const dir = state.dir;
    const t = theme.current;
    const vis = stageOpacity(p);
    const alphaDom = vis;
    const box = orbitDom.stage?.getBoundingClientRect();
    camera.updateMatrixWorld();
    const view = camera.matrixWorldInverse.elements;
    const proj = camera.projectionMatrix.elements;

    for (let i = 0; i < n; i++) {
      const g = groups.current[i];
      if (!g) continue;
      const u = nodeAngle(i, p, n, dir);
      orbitPoint(u, scratch);
      g.position.set(scratch[0], scratch[1], scratch[2]);
      g.quaternion.copy(camera.quaternion); // billboard
      const e = emphasis(i, p, n);
      const near = frontness(u);
      const sc = (0.78 + 0.22 * near) * (1 + 0.25 * e); // active node reaches 1.25x
      g.scale.setScalar(sc);
      const alpha = vis * (0.45 + 0.55 * near);
      const disc = discs.current[i]?.material as MeshBasicMaterial | undefined;
      const logo = logos.current[i]?.material as MeshBasicMaterial | undefined;
      const rim = rims.current[i]?.material as MeshBasicMaterial | undefined;
      if (disc) {
        disc.color.setRGB(t.clear[0], t.clear[1], t.clear[2]);
        disc.opacity = alpha;
      }
      if (logo) logo.opacity = alpha;
      if (rim) {
        rim.color.setRGB(t.rimColor[0], t.rimColor[1], t.rimColor[2]);
        rim.opacity = vis * (0.18 + 0.82 * e);
      }

      const el = orbitDom.buttons.get(nodes[i]!.id);
      if (el && box) {
        if (projectToScreen(scratch, view, proj, size.width, size.height, screen)) {
          // screen diameter of the node disc / the button's CSS size
          const px = (2 * NODE_RADIUS * sc * proj[5]! * (size.height / 2)) / screen[2];
          placeElement(
            el,
            screen[0] - box.left,
            screen[1] - box.top,
            px / BUTTON_PX,
            alphaDom,
            near,
          );
        } else placeElement(el, 0, 0, 1, 0, 0);
      }
    }

    if (coreMat.current) {
      coreMat.current.color.setRGB(t.rimColor[0], t.rimColor[1], t.rimColor[2]);
      coreMat.current.opacity = vis * 0.9;
    }
    if (haloMat.current) {
      haloMat.current.color.setRGB(t.keyColor[0], t.keyColor[1], t.keyColor[2]);
      haloMat.current.opacity = vis * 0.07;
    }
    if (core.current) core.current.visible = vis > 0.01;
    if (orbitDom.core && box) {
      if (projectToScreen(ORIGIN, view, proj, size.width, size.height, screen)) {
        placeElement(orbitDom.core, screen[0] - box.left, screen[1] - box.top, 1, vis, 0);
      }
    }
  });

  return (
    <group>
      <group ref={core}>
        <mesh>
          <sphereGeometry args={[0.34, 24, 24]} />
          <meshBasicMaterial ref={coreMat} transparent depthWrite={false} fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.8, 24, 24]} />
          <meshBasicMaterial ref={haloMat} transparent depthWrite={false} fog={false} />
        </mesh>
      </group>
      {nodes.map((node, i) => (
        <group
          key={node.id}
          ref={(g) => {
            groups.current[i] = g;
          }}
        >
          <mesh
            ref={(m) => {
              discs.current[i] = m;
            }}
          >
            <circleGeometry args={[NODE_RADIUS, 40]} />
            <meshBasicMaterial transparent depthWrite={false} fog={false} />
          </mesh>
          <mesh
            position={[0, 0, 0.005]}
            ref={(m) => {
              logos.current[i] = m;
            }}
          >
            <circleGeometry args={[NODE_RADIUS * 0.86, 40]} />
            <meshBasicMaterial
              map={textures[i]}
              transparent
              depthWrite={false}
              fog={false}
              toneMapped={false}
            />
          </mesh>
          <mesh
            position={[0, 0, 0.01]}
            ref={(m) => {
              rims.current[i] = m;
            }}
          >
            <ringGeometry args={[NODE_RADIUS, NODE_RADIUS + 0.06, 48]} />
            <meshBasicMaterial transparent depthWrite={false} fog={false} side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** In-canvas extras for chapter 06 (lazy, mounted within ±1 of the active chapter). */
export default function SceneExtras() {
  const tier = useTier();
  const { nodes } = useOrbitBridge();
  const draw = tier !== 'low' && nodes.length > 0;

  useEffect(() => {
    setOrbitRendered3d(draw);
    return () => setOrbitRendered3d(false);
  }, [draw]);

  if (!draw) return null;
  return <OrbitNodes key={nodes.map((x) => x.id).join('|')} nodes={nodes} />;
}
