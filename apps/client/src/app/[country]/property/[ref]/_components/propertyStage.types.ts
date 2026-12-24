import type { PropertyCard } from "@datum/core";
import type { StageModel } from "@datum/viewer/poster";

export type PropertyStageProps = {
  card: PropertyCard;
  stage: StageModel | null;
};
