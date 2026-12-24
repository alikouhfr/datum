// One scene configuration used by both the R3F viewer and the offline still renderer, so
// the poster and the live stage are the same lighting, background and shadow setup.
import {
  ACESFilmicToneMapping,
  AmbientLight,
  Color,
  DirectionalLight,
  PCFSoftShadowMap,
} from "three";
import type { Mesh, Object3D, Plane, Scene, WebGLRenderer } from "three";
import type { StageBounds } from "../lib/box";

export const STAGE_BACKGROUND = "#0F120F";

export const configureStageRenderer = (gl: WebGLRenderer): void => {
  gl.toneMapping = ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.0;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFSoftShadowMap;
  gl.localClippingEnabled = true;
};

export type StageLights = {
  ambient: AmbientLight;
  key: DirectionalLight;
  fill: DirectionalLight;
  rim: DirectionalLight;
};

export const createStageLights = (bounds: StageBounds): StageLights => {
  const [cx, cy, cz] = bounds.center;
  const span = Math.max(40, Math.hypot(...bounds.size) * 1.4);

  const ambient = new AmbientLight(new Color("#ffffff"), 0.22);

  // Key from the front-left of the default exterior camera so the lit facade faces the
  // viewer and the cast shadow falls to the right/back where the camera can see it.
  const key = new DirectionalLight(new Color("#fff1e0"), 2.7);
  key.position.set(cx - 24, cy + 42, cz + 30);
  key.target.position.set(cx, cy, cz);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -span;
  key.shadow.camera.right = span;
  key.shadow.camera.top = span;
  key.shadow.camera.bottom = -span;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = span * 4;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  key.shadow.camera.updateProjectionMatrix();

  const fill = new DirectionalLight(new Color("#cfe0ea"), 0.85);
  fill.position.set(cx + 28, cy + 16, cz + 24);

  const rim = new DirectionalLight(new Color("#ffffff"), 0.35);
  rim.position.set(cx + 10, cy + 22, cz - 34);

  return { ambient, key, fill, rim };
};

// Adds the background and the three-point rig to a scene and returns the detach function.
export const attachStageScene = (scene: Scene, gl: WebGLRenderer, bounds: StageBounds): (() => void) => {
  configureStageRenderer(gl);
  scene.background = new Color(STAGE_BACKGROUND);
  const lights = createStageLights(bounds);
  scene.add(lights.ambient, lights.key, lights.key.target, lights.fill, lights.rim);
  return () => {
    scene.remove(lights.ambient, lights.key, lights.key.target, lights.fill, lights.rim);
    lights.ambient.dispose();
    lights.key.dispose();
    lights.fill.dispose();
    lights.rim.dispose();
  };
};

// Every mesh shares the one clipping plane; clipping also applies to the shadow pass.
export const prepareModelForStage = (root: Object3D, plane: Plane): void => {
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      material.clippingPlanes = [plane];
      material.clipShadows = true;
      material.needsUpdate = true;
    }
  });
};
