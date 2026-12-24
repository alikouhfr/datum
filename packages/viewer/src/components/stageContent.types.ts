import type { RefObject } from "react";
import type { Plane } from "three";
import type { StageControlsHandle, StageModel, StagePresetChoice, StageStoreyInfo } from "../types";

export type StageContentProps = {
  model: StageModel;
  cut: number | null;
  preset: StagePresetChoice;
  viewEpoch: number;
  interactive: boolean;
  compassRef: RefObject<HTMLDivElement | null>;
  planeRef: RefObject<Plane | null>;
  controlsRef: RefObject<StageControlsHandle | null>;
  storeyInfoRef: RefObject<StageStoreyInfo | null>;
  onReady: () => void;
  onError: () => void;
};
