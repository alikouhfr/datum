"use client";

import dynamic from "next/dynamic";

// Client-only viewer chunk: three/R3F never enter the server module graph, and the chunk
// is not requested until StageActivate mounts this leaf as the stage nears the viewport.
export const StagedViewer = dynamic(() => import("@datum/viewer").then((mod) => mod.PropertyViewer), {
  ssr: false,
  loading: () => null,
});
