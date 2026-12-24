import type { ReactElement } from "react";
import { RecordList } from "@datum/ui";
import type { ModelRecordProps } from "./modelRecord.types";

export const ModelRecord = ({ card }: ModelRecordProps): ReactElement => {
  const sizeMb = card.modelSizeBytes != null ? `${(card.modelSizeBytes / 1_048_576).toFixed(1)} MB` : "—";
  const tris = card.modelTriangles != null ? card.modelTriangles.toLocaleString("en-US") : "—";
  const levels = card.modelLevelsCount != null ? String(card.modelLevelsCount) : "—";

  return (
    <div>
      <p className="label mb-3">Model record</p>
      {card.modelStatus ? (
        <RecordList
          items={[
            { label: "Status", value: card.modelStatus, mono: true },
            { label: "File", value: card.modelFileName ?? "—", mono: true },
            { label: "Size", value: sizeMb, mono: true },
            { label: "Revision", value: card.modelRevision != null ? `r${card.modelRevision}` : "—", mono: true },
            { label: "Triangles", value: tris, mono: true },
            { label: "Levels", value: levels, mono: true },
            ...(card.modelFailureReason ? [{ label: "Failure", value: card.modelFailureReason }] : []),
          ]}
        />
      ) : (
        <RecordList items={[{ label: "Status", value: "Not uploaded", mono: true }]} />
      )}
    </div>
  );
};
