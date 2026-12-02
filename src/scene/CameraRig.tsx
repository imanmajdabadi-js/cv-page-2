'use client';

import { useFrame } from '@react-three/fiber';
import { damp, damp3 } from 'maath/easing';
import { useRef } from 'react';
import { PerspectiveCamera, Vector3 } from 'three';
import { experienceStore } from '@/experience/store';
import { debugStats } from './debug/stats';
import { dampSmoothTime, sampleScene, tiltEnabled, tiltTarget } from './timeline';

/** Damps camera position, look-at target and FOV toward the sampled pose (λ ≈ 4). */
export function CameraRig() {
  const look = useRef(new Vector3(0, 0, 0));
  const goalPos = useRef(new Vector3());
  const goalLook = useRef(new Vector3());
  const pointer = useRef({ x: 0, y: 0 });
  const initialized = useRef(false);

  useFrame(({ camera }, delta) => {
    const state = experienceStore.getState();
    const { camera: pose } = sampleScene(state);
    const smooth = dampSmoothTime(state);
    const cam = camera as PerspectiveCamera;

    goalPos.current.set(...pose.position);
    goalLook.current.set(...pose.target);

    if (smooth === 0 || !initialized.current) {
      cam.position.copy(goalPos.current);
      look.current.copy(goalLook.current);
      cam.fov = pose.fov;
      cam.updateProjectionMatrix();
      initialized.current = true;
      pointer.current.x = pointer.current.y = 0;
    } else {
      damp3(cam.position, goalPos.current, smooth, delta);
      damp3(look.current, goalLook.current, smooth, delta);
      if (Math.abs(cam.fov - pose.fov) > 1e-3) {
        damp(cam, 'fov', pose.fov, smooth, delta);
        cam.updateProjectionMatrix();
      }
      const wantX = tiltEnabled(state) ? state.pointer.x : 0;
      const wantY = tiltEnabled(state) ? state.pointer.y : 0;
      damp(pointer.current, 'x', wantX, 0.3, delta);
      damp(pointer.current, 'y', wantY, 0.3, delta);
    }

    const p = cam.position;
    const t = tiltTarget(
      [p.x, p.y, p.z],
      [look.current.x, look.current.y, look.current.z],
      pointer.current,
    );
    cam.lookAt(t[0], t[1], t[2]);

    debugStats.position = [p.x, p.y, p.z];
    debugStats.target = [look.current.x, look.current.y, look.current.z];
    debugStats.fov = cam.fov;
  });
  return null;
}
