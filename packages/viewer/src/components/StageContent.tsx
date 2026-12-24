"use client";

import type { ReactElement } from "react";
import { useEffect, useMemo } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Plane, Vector3 } from "three";
import type { PerspectiveCamera } from "three";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useStageModel } from "../hooks/useStageModel";
import { boundsOf } from "../lib/box";
import { cameraPoses } from "../lib/cameraMath";
import { planeConstantFor } from "../lib/cutMath";
import { collectStoreys } from "../lib/storeyNodes";
import { attachStageScene, prepareModelForStage } from "../render/sceneConfig";
import type { StageControlsHandle } from "../types";
import type { StageContentProps } from "./stageContent.types";

// The live scene inside <Canvas>: loads the GLB, attaches the shared lighting rig,
// drives the clipping plane and the camera presets, and turns the compass plate.
export const StageContent = ({
  model,
  cut,
  preset,
  viewEpoch,
  interactive,
  compassRef,
  planeRef,
  controlsRef,
  storeyInfoRef,
  onReady,
  onError,
}: StageContentProps): ReactElement | null => {
  const { gl, scene, camera } = useThree();
  const reducedMotion = useReducedMotion();
  const loaded = useStageModel(model.glbUrl, gl);
  // Normal (0, -1, 0): everything above y = plane.constant is discarded.
  const plane = useMemo(() => new Plane(new Vector3(0, -1, 0)), []);

  const bounds = useMemo(() => (loaded.scene ? boundsOf(loaded.scene) : null), [loaded.scene]);
  const storeys = useMemo(() => (loaded.scene ? collectStoreys(loaded.scene) : []), [loaded.scene]);

  useEffect(() => {
    if (loaded.status !== "error") return;
    onError();
  }, [loaded.status, onError]);

  useEffect(() => {
    if (!loaded.scene || !bounds) return;
    planeRef.current = plane;
    storeyInfoRef.current = { tops: storeys.map((storey) => storey.top), levels: storeys.map((storey) => storey.levelIndex), maxY: bounds.maxY };
    prepareModelForStage(loaded.scene, plane);
    const detach = attachStageScene(scene, gl, bounds);
    return () => {
      detach();
    };
  }, [loaded.scene, bounds, storeys, plane, scene, gl, planeRef, storeyInfoRef]);

  useEffect(() => {
    if (!loaded.scene) return;
    plane.constant = planeConstantFor(storeys, cut, bounds?.maxY ?? 0);
  }, [cut, loaded.scene, plane, storeys, bounds]);

  useEffect(() => {
    if (!loaded.scene || !bounds) return;
    const pose = cameraPoses({ center: bounds.center, size: bounds.size })[preset];
    camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
    const perspective = camera as PerspectiveCamera;
    perspective.fov = pose.fov;
    perspective.updateProjectionMatrix();
    camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.set(pose.target[0], pose.target[1], pose.target[2]);
      controls.update();
    }
    let frame = 0;
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => onReady());
    });
    return () => cancelAnimationFrame(frame);
    // viewEpoch re-applies the same preset on Reset even when the name did not change.
  }, [preset, viewEpoch, loaded.scene, bounds, camera, controlsRef, onReady]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls || !compassRef.current) return;
    compassRef.current.style.transform = `rotate(${controls.getAzimuthalAngle()}rad)`;
  });

  const radius = bounds ? Math.hypot(bounds.size[0], bounds.size[1], bounds.size[2]) : 22;

  return (
    <>
      {loaded.scene ? <primitive object={loaded.scene} /> : null}
      <OrbitControls
        ref={(instance) => {
          controlsRef.current = instance as unknown as StageControlsHandle | null;
        }}
        enabled={interactive}
        enablePan={false}
        enableDamping={interactive && !reducedMotion}
        dampingFactor={0.08}
        minDistance={radius * 0.35}
        maxDistance={radius * 4}
        minPolarAngle={0.02}
        maxPolarAngle={Math.PI / 2 - 0.02}
        makeDefault
      />
    </>
  );
};
