"use client";

import type { ReactElement } from "react";
import { Canvas } from "@react-three/fiber";
import { StageContent } from "./StageContent";
import type { StageCanvasProps } from "./stageCanvas.types";

export const StageCanvas = (props: StageCanvasProps): ReactElement => (
  <Canvas
    className="datum-stage-canvas"
    style={{ position: "absolute", inset: 0 }}
    dpr={[1, 2]}
    gl={{ antialias: true, localClippingEnabled: true, powerPreference: "high-performance" }}
    camera={{ fov: 30, near: 0.1, far: 400, position: [14, 10, 14] }}
  >
    <StageContent {...props} />
  </Canvas>
);
