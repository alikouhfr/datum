import type { ReactElement } from "react";
import { formatStageChip } from "../lib/readout";
import type { StagePosterProps } from "./stagePoster.types";

// Server-rendered stage frame: the poster (LCP) and the file chip, nothing interactive.
// The R3F canvas mounts over this box later, so the frame never shifts.
export const StagePoster = ({ model }: StagePosterProps): ReactElement => (
  <div className="datum-stage-poster" data-stage-poster>
    {model.posterUrl ? (
      <img
        className="datum-stage-poster-image"
        src={model.posterUrl}
        alt={`${model.ref} exterior render of the building model`}
        width={1280}
        height={720}
      />
    ) : null}
    <div className="datum-stage-poster-top">
      <p className="datum-stage-chip" title={formatStageChip(model)}>
        {formatStageChip(model)}
      </p>
    </div>
  </div>
);
