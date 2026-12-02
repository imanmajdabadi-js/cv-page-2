'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { damp } from 'maath/easing';
import { useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import { useStore } from 'zustand';
import {
  CanvasTexture,
  PlaneGeometry,
  Raycaster,
  Vector2,
  type Group,
  type Mesh,
  type Texture,
} from 'three';
import { useTier } from '@/experience/hooks';
import { isKtx2, loadCompressedTexture } from '@/scene/loaders';
import { experienceStore, useExperience } from '@/experience/store';
import type { SceneTheme } from '@/theme/sceneTheme';
import { useSceneTheme } from '@/theme/useSceneTheme';
import { HALO_PAD, createHaloMaterial, createPanelMaterial } from './panelMaterial';
import { MAX_HOVER_TILT_DEG, PANEL_H, PANEL_W, makePanelTransform, panelTransform } from './slots';
import { projectsBridge, type PanelItem } from './store';

const TEXTURE_MAX_W = 1024;
const RAD = Math.PI / 180;
/** Pointer events over these belong to the DOM, not to a panel behind them. */
const DOM_OWNED = 'a,button,input,summary,dialog,ol,header,nav,[data-no-3d]';

interface Hover {
  index: number;
  ux: number;
  uy: number;
}

/** Loads `src` and downscales it to <= 1024 px wide (full size only loads in the dialog). */
function loadPanelTexture(src: string): Promise<Texture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const nw = img.naturalWidth || TEXTURE_MAX_W;
      const nh = img.naturalHeight || (TEXTURE_MAX_W * PANEL_H) / PANEL_W;
      const w = Math.min(TEXTURE_MAX_W, nw);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = Math.max(1, Math.round((w * nh) / nw));
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('2d context unavailable'));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const tex = new CanvasTexture(canvas);
      tex.anisotropy = 4;
      resolve(tex);
    };
    img.onerror = () => reject(new Error(`panel texture failed: ${src}`));
    img.src = src;
  });
}

interface PanelProps {
  item: PanelItem;
  index: number;
  count: number;
  sign: 1 | -1;
  themeRef: RefObject<SceneTheme>;
  hover: MutableRefObject<Hover>;
  meshes: MutableRefObject<Set<Mesh>>;
  panelGeo: PlaneGeometry;
  haloGeo: PlaneGeometry;
}

function Panel({
  item,
  index,
  count,
  sign,
  themeRef,
  hover,
  meshes,
  panelGeo,
  haloGeo,
}: PanelProps) {
  const gl = useThree((st) => st.gl);
  const group = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const [panelMat] = useState(createPanelMaterial);
  const [haloMat] = useState(createHaloMaterial);
  // Per-frame uniform writes go through a ref (the materials are owned by this component).
  const mats = useRef({ panelMat, haloMat });
  useEffect(() => {
    mats.current = { panelMat, haloMat };
  }, [panelMat, haloMat]);
  const st = useRef({ focusMix: 0, yaw: 0, pitch: 0, hover: 0 });
  const tr = useRef(makePanelTransform());

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    m.userData = { index, hit: false };
    const set = meshes.current;
    set.add(m);
    return () => {
      set.delete(m);
    };
  }, [index, meshes]);

  useEffect(() => {
    let cancelled = false;
    let tex: Texture | null = null;
    if (item.src) {
      // `.ktx2` panel textures go through the Basis transcoder, with a `.webp` fallback; any other
      // source (the SVG/PNG placeholders) keeps the downscaling canvas path.
      (isKtx2(item.src)
        ? loadCompressedTexture(gl, item.src, item.src.replace(/\.ktx2(\?.*)?$/i, '.webp'))
        : loadPanelTexture(item.src)
      )
        .then((t) => {
          if (cancelled) return t.dispose();
          tex = t;
          panelMat.uniforms.uMap!.value = t;
          panelMat.uniforms.uHasMap!.value = 1;
        })
        .catch(() => {
          /* keep the flat surface colour */
        });
    }
    return () => {
      cancelled = true;
      panelMat.uniforms.uHasMap!.value = 0;
      panelMat.uniforms.uMap!.value = null;
      tex?.dispose();
    };
  }, [item.src, panelMat, gl]);

  useEffect(
    () => () => {
      panelMat.dispose();
      haloMat.dispose();
    },
    [panelMat, haloMat],
  );

  useFrame((_, dt) => {
    const g = group.current;
    const m = mesh.current;
    if (!g || !m) return;
    const s = experienceStore.getState();
    const reduced = s.reducedMotion;
    const state = st.current;
    const focused = s.focus?.chapter === 'projects' && s.focus.id === item.id;
    const h = hover.current;
    const hovered = h.index === index && !reduced && s.tier !== 'low' && !s.inspecting;
    const focusTarget = focused ? 1 : 0;
    const yawTarget = hovered ? h.ux * MAX_HOVER_TILT_DEG * RAD : 0;
    const pitchTarget = hovered ? -h.uy * MAX_HOVER_TILT_DEG * RAD : 0;
    const hoverTarget = hovered ? 1 : 0;
    if (reduced) {
      state.focusMix = focusTarget;
      state.yaw = state.pitch = 0;
      state.hover = hoverTarget;
    } else {
      damp(state, 'focusMix', focusTarget, 0.18, dt);
      damp(state, 'yaw', yawTarget, 0.12, dt);
      damp(state, 'pitch', pitchTarget, 0.12, dt);
      damp(state, 'hover', hoverTarget, 0.12, dt);
    }

    const t = panelTransform(
      tr.current,
      s.chapterProgress.projects,
      index,
      count,
      sign,
      state.focusMix,
    );
    g.visible = t.opacity > 0.01;
    m.userData.hit = t.opacity > 0.35;
    g.position.set(t.x, t.y, t.z);
    g.rotation.set(state.pitch, t.yaw + state.yaw, 0);
    g.scale.setScalar(t.scale);

    const theme = themeRef.current;
    const pu = mats.current.panelMat.uniforms;
    pu.uOpacity!.value = t.opacity;
    pu.uHover!.value = state.hover;
    pu.uAccent!.value.set(...theme.lineColor);
    pu.uSurface!.value.set(...theme.clear).addScalar(0.08);
    const hu = mats.current.haloMat.uniforms;
    const light = theme.shadows; // 0 dark, 1 light (lerped with the theme)
    hu.uOpacity!.value = t.opacity;
    hu.uAlpha!.value = (0.4 - 0.1 * light) * (0.7 + 0.3 * t.act + 0.3 * state.hover);
    hu.uColor!.value.set(
      theme.lineColor[0] * (1 - light) + 0.04 * light,
      theme.lineColor[1] * (1 - light) + 0.05 * light,
      theme.lineColor[2] * (1 - light) + 0.09 * light,
    );
    hu.uOffset!.value.set(0, -0.18 * light);
  });

  return (
    <group ref={group} visible={false}>
      <mesh geometry={haloGeo} material={haloMat} position={[0, 0, -0.04]} renderOrder={1} />
      <mesh ref={mesh} geometry={panelGeo} material={panelMat} renderOrder={2} />
    </group>
  );
}

/**
 * Project panels. Pointer interaction is done with our own raycast on window events: the DOM
 * layer (`main`) sits above the canvas, so R3F's canvas-bound pointer events never fire. The
 * click calls the same `openProject` handler as the "View project" buttons.
 */
export default function SceneExtras() {
  const tier = useTier();
  const items = useStore(projectsBridge, (s) => s.items);
  const dir = useExperience((s) => s.dir);
  const sign = dir === 'rtl' ? -1 : 1;
  const themeRef = useSceneTheme();
  const camera = useThree((s) => s.camera);
  const hover = useRef<Hover>({ index: -1, ux: 0, uy: 0 });
  const meshes = useRef(new Set<Mesh>());
  const panelGeo = useMemo(() => new PlaneGeometry(PANEL_W, PANEL_H), []);
  const haloGeo = useMemo(() => new PlaneGeometry(PANEL_W + HALO_PAD, PANEL_H + HALO_PAD), []);
  const enabled = tier !== 'low' && items.length > 0;

  useEffect(
    () => () => {
      panelGeo.dispose();
      haloGeo.dispose();
    },
    [panelGeo, haloGeo],
  );

  useEffect(() => {
    if (!enabled) return;
    const ray = new Raycaster();
    const ndc = new Vector2();
    let cursor = false;
    const setCursor = (on: boolean) => {
      if (on === cursor) return;
      cursor = on;
      document.body.style.cursor = on ? 'pointer' : '';
    };
    const pick = (e: MouseEvent) => {
      const s = experienceStore.getState();
      const target = e.target instanceof Element ? e.target : null;
      if (s.activeChapter !== 'projects' || s.inspecting || !target || target.closest(DOM_OWNED)) {
        return null;
      }
      ndc.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
      ray.setFromCamera(ndc, camera);
      const candidates = [...meshes.current].filter((m) => m.userData.hit === true);
      return ray.intersectObjects(candidates, false)[0] ?? null;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const hit = pick(e);
      const h = hover.current;
      if (hit?.uv) {
        h.index = hit.object.userData.index as number;
        h.ux = (hit.uv.x - 0.5) * 2;
        h.uy = (hit.uv.y - 0.5) * 2;
      } else {
        h.index = -1;
      }
      setCursor(h.index >= 0);
    };
    const onClick = (e: MouseEvent) => {
      const hit = pick(e);
      if (!hit) return;
      const index = hit.object.userData.index as number;
      const item = projectsBridge.getState().items[index];
      if (item) projectsBridge.getState().open(item.id);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('click', onClick);
    const h = hover.current;
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('click', onClick);
      h.index = -1;
      setCursor(false);
    };
  }, [enabled, camera]);

  if (!enabled) return null;
  return (
    <>
      {items.map((item, i) => (
        <Panel
          key={item.id}
          item={item}
          index={i}
          count={items.length}
          sign={sign}
          themeRef={themeRef}
          hover={hover}
          meshes={meshes}
          panelGeo={panelGeo}
          haloGeo={haloGeo}
        />
      ))}
    </>
  );
}
