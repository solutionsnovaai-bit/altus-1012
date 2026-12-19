import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { CAMERA_PRESETS } from '../data/catalog';
import { useStudioStore } from '../store/useStudioStore';

export const CameraRig: React.FC = () => {
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();

  const activeCameraId = useStudioStore((s) => s.activeCameraId);
  const cameraTrigger = useStudioStore((s) => s.cameraTrigger);
  const draggingId = useStudioStore((s) => s.draggingId);
  const tourActive = useStudioStore((s) => s.tourActive);
  const setTourActive = useStudioStore((s) => s.setTourActive);

  const isLerpingRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(8.4, 7.6, 8.8));
  const desiredTargetRef = useRef(new THREE.Vector3(0, 0.5, 0));
  const tourTimeRef = useRef(0);

  // Cinematic guided walkthrough spline around the 45 m² apartment
  const tourPosCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(8.4, 7.4, 8.6),
          new THREE.Vector3(5.6, 3.6, 4.6),
          new THREE.Vector3(6.2, 3.3, -4.2),
          new THREE.Vector3(1.4, 4.2, -5.8),
          new THREE.Vector3(-4.8, 3.9, -4.8),
          new THREE.Vector3(-6.2, 4.2, 4.8),
          new THREE.Vector3(0.0, 7.8, 8.2),
        ],
        true
      ),
    []
  );

  const tourLookCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0.0, 0.5, 0.0),
          new THREE.Vector3(1.8, 0.85, -0.3),
          new THREE.Vector3(3.2, 0.85, -1.1),
          new THREE.Vector3(2.2, 0.75, -2.0),
          new THREE.Vector3(-0.9, 0.85, -1.6),
          new THREE.Vector3(-2.9, 0.8, 1.4),
          new THREE.Vector3(0.0, 0.5, 0.2),
        ],
        true
      ),
    []
  );

  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === activeCameraId) ?? CAMERA_PRESETS[0];
    desiredPosRef.current.set(...preset.position);
    desiredTargetRef.current.set(...preset.target);
    isLerpingRef.current = true;
  }, [activeCameraId, cameraTrigger]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (tourActive) {
      isLerpingRef.current = false;
      tourTimeRef.current = (tourTimeRef.current + delta * 0.032) % 1;
      const p = tourPosCurve.getPointAt(tourTimeRef.current);
      const l = tourLookCurve.getPointAt(tourTimeRef.current);
      camera.position.lerp(p, Math.min(1, delta * 3.5));
      controls.target.lerp(l, Math.min(1, delta * 3.5));
      controls.update();
      return;
    }

    if (isLerpingRef.current) {
      const alpha = Math.min(1, delta * 5.2);
      camera.position.lerp(desiredPosRef.current, alpha);
      controls.target.lerp(desiredTargetRef.current, alpha);
      controls.update();

      if (
        camera.position.distanceTo(desiredPosRef.current) < 0.04 &&
        controls.target.distanceTo(desiredTargetRef.current) < 0.04
      ) {
        isLerpingRef.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={draggingId === null}
      enableDamping
      dampingFactor={0.07}
      minDistance={2.4}
      maxDistance={22}
      maxPolarAngle={Math.PI / 2.06}
      onStart={() => {
        isLerpingRef.current = false;
        if (tourActive) setTourActive(false);
      }}
    />
  );
};
