// Plain-three still renderer used by scripts/model-process.ts inside headless Chrome.
// It builds the same scene as the viewer (shared sceneConfig + camera/cut math) and
// draws one frame at 1280x720; no React involved.
import { PerspectiveCamera, Plane, Scene, Vector3, WebGLRenderer } from "three";
import type { Mesh } from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { boundsOf } from "../lib/box";
import { cameraPoses } from "../lib/cameraMath";
import type { StagePresetName } from "../lib/cameraMath";
import { planeConstantFor } from "../lib/cutMath";
import { collectStoreys } from "../lib/storeyNodes";
import { DRACO_DECODER_PATH } from "../lib/assetPaths";
import { attachStageScene, prepareModelForStage } from "./sceneConfig";

export type RenderStillOptions = {
  glbUrl: string;
  container: HTMLElement;
  width: number;
  height: number;
  preset: StagePresetName;
  cutLevel: number | null;
};

export type RenderStillResult = {
  storeys: number;
  triangles: number;
};

export const renderStill = async ({
  glbUrl,
  container,
  width,
  height,
  preset,
  cutLevel,
}: RenderStillOptions): Promise<RenderStillResult> => {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.domElement.style.display = "block";
  container.replaceChildren(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, width / height, 0.1, 400);

  const draco = new DRACOLoader();
  draco.setDecoderPath(DRACO_DECODER_PATH);
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  const gltf = await loader.loadAsync(glbUrl);
  const root = gltf.scene;
  scene.add(root);

  const bounds = boundsOf(root);
  const storeys = collectStoreys(root);
  const plane = new Plane(new Vector3(0, -1, 0));
  plane.constant = planeConstantFor(storeys, cutLevel, bounds.maxY);
  prepareModelForStage(root, plane);
  const detach = attachStageScene(scene, renderer, bounds);

  const pose = cameraPoses({ center: bounds.center, size: bounds.size })[preset];
  camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
  camera.fov = pose.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);

  let triangles = 0;
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    const index = mesh.geometry.getIndex();
    const position = mesh.geometry.getAttribute("position");
    triangles += index ? index.count / 3 : (position ? position.count / 3 : 0);
  });

  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
  renderer.render(scene, camera);
  renderer.render(scene, camera);

  detach();
  draco.dispose();

  return { storeys: storeys.length, triangles: Math.round(triangles) };
};
