import type { ReactElement } from "react";
import { Tag } from "@datum/ui";
import type { StageSlotProps } from "./stageSlot.types";

// The placeholder drawn at the stage's 16/10 ratio for every listing whose model is not
// READY with stage assets on disk (processing, failed, none, or a READY row the stage
// could not be prepared for). READY listings with assets use PropertyStage instead.
export const StageSlot = ({ card }: StageSlotProps): ReactElement => {
  const isReady = card.modelStatus === "READY";

  return (
    <div className="flex aspect-[16/10] flex-col justify-between rounded-field border border-ink bg-stage p-5 text-stage-text">
      <div className="flex items-start justify-between gap-4">
        <p className="label m-0 text-stage-muted">Stage placeholder</p>
        <Tag tone={isReady ? "ok" : card.modelStatus === "FAILED" ? "danger" : card.modelStatus === "PROCESSING" ? "warn" : "muted"}>
          {isReady
            ? "Model ready"
            : card.modelStatus === "FAILED"
              ? "Model failed"
              : card.modelStatus === "PROCESSING"
                ? "Model processing"
                : "Not uploaded"}
        </Tag>
      </div>

      {isReady ? (
        <>
          <div>
            <p className="data-xl m-0">{card.modelLevelsCount ?? "—"} levels</p>
            <p className="small m-0 mt-1 text-stage-muted">
              The file, size and triangle count are in the model record.
            </p>
          </div>
          <p className="small m-0 text-stage-muted">
            The stage files for this model are not on disk yet — process the model again to
            restore the viewer.
          </p>
        </>
      ) : card.modelStatus === "PROCESSING" ? (
        <>
          <div>
            <p className="data m-0">Model processing</p>
            <p className="small m-0 mt-1 text-stage-muted">
              {card.modelFileName ? `${card.modelFileName} is` : "The upload is"} being validated. The stage
              opens when the model is ready.
            </p>
          </div>
          <p className="small m-0 text-stage-muted">The viewer mounts when validation passes.</p>
        </>
      ) : card.modelStatus === "FAILED" ? (
        <>
          <div>
            <p className="data m-0">Model failed validation</p>
            <p className="small m-0 mt-1 text-stage-muted">
              {card.modelFailureReason ?? "The uploaded model did not pass the validation gate."}
            </p>
          </div>
          <p className="small m-0 text-stage-muted">The agency has to upload a corrected file.</p>
        </>
      ) : (
        <>
          <div>
            <p className="data m-0">No model on file</p>
            <p className="small m-0 mt-1 text-stage-muted">
              This listing has no 3D model yet. The measurements and the pin are still the full record.
            </p>
          </div>
          <p className="small m-0 text-stage-muted">The stage stays a placeholder until a model is uploaded.</p>
        </>
      )}
    </div>
  );
};
