import type { ReactElement } from "react";
import { StagePoster } from "@datum/viewer/poster";
import { StageActivate } from "./StageActivate";
import { StageSlot } from "./StageSlot";
import type { PropertyStageProps } from "./propertyStage.types";

// The 16/10 stage box. READY models with stage assets get the server-rendered poster
// (LCP) plus the client leaf that mounts the R3F viewer when it scrolls close; every
// other model state keeps the honest placeholder slot.
export const PropertyStage = ({ card, stage }: PropertyStageProps): ReactElement => {
  if (!stage || card.modelStatus !== "READY") return <StageSlot card={card} />;
  return (
    <div
      className="relative aspect-[16/10] overflow-hidden rounded-field border border-ink bg-stage"
      data-stage-root
    >
      <StagePoster model={stage} />
      <StageActivate model={stage} />
    </div>
  );
};
