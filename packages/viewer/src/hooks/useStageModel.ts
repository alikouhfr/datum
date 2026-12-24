"use client";

import { useEffect, useState } from "react";
import type { Group, WebGLRenderer } from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { DRACO_DECODER_PATH, KTX2_TRANSCODER_PATH } from "../lib/assetPaths";
import { disposeModel } from "../lib/dispose";

export type StageLoadState = {
  scene: Group | null;
  status: "loading" | "ready" | "error";
  error: string | null;
};

// Parses the GLB with Draco and KTX2 decoders served from our own origin (no CDN), and
// tears the scene down on unmount.
export const useStageModel = (url: string, renderer: WebGLRenderer): StageLoadState => {
  const [state, setState] = useState<StageLoadState>({ scene: null, status: "loading", error: null });

  useEffect(() => {
    let cancelled = false;
    let loadedScene: Group | null = null;

    const draco = new DRACOLoader();
    draco.setDecoderPath(DRACO_DECODER_PATH);
    const ktx2 = new KTX2Loader();
    ktx2.setTranscoderPath(KTX2_TRANSCODER_PATH);
    ktx2.detectSupport(renderer);
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    loader.setKTX2Loader(ktx2);

    loader
      .loadAsync(url)
      .then((gltf) => {
        loadedScene = gltf.scene;
        if (cancelled) {
          disposeModel(gltf.scene);
          return;
        }
        setState({ scene: gltf.scene, status: "ready", error: null });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({
          scene: null,
          status: "error",
          error: error instanceof Error ? error.message : "The model could not be loaded.",
        });
      });

    return () => {
      cancelled = true;
      draco.dispose();
      ktx2.dispose();
      if (loadedScene) disposeModel(loadedScene);
    };
  }, [url, renderer]);

  return state;
};
