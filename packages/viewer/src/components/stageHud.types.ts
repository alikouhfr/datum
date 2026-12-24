import type { RefObject } from "react";
import type { StageModel, StagePreset, StagePresetChoice } from "../types";

export type StageHudProps = {
  model: StageModel;
  cut: number | null;
  preset: StagePresetChoice;
  interactive: boolean;
  compassRef: RefObject<HTMLDivElement | null>;
  onCut: (level: number | null) => void;
  onPreset: (preset: StagePreset) => void;
};
