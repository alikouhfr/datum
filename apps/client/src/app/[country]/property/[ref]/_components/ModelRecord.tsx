import type { ReactElement } from "react";
import { RecordList } from "@datum/ui";
import { formatFileSize } from "@datum/viewer/poster";
import type { ModelRecordProps } from "./modelRecord.types";

export const ModelRecord = ({ card, authorName, processedAt }: ModelRecordProps): ReactElement => {
  const fileSize = card.modelSizeBytes != null ? formatFileSize(card.modelSizeBytes) : "—";
  const tris = card.modelTriangles != null ? card.modelTriangles.toLocaleString("en-US") : "—";
  const levels = card.modelLevelsCount != null ? String(card.modelLevelsCount) : "—";
  const processedLabel = processedAt
    ? new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(processedAt))
    : null;

  return (
    <div>
      <p className="label mb-3">Model record</p>
      {card.modelStatus ? (
        <RecordList
          items={[
            { label: "Status", value: card.modelStatus, mono: true },
            { label: "File", value: card.modelFileName ?? "—", mono: true },
            { label: "Size", value: fileSize, mono: true },
            { label: "Revision", value: card.modelRevision != null ? `r${card.modelRevision}` : "—", mono: true },
            { label: "Triangles", value: tris, mono: true },
            { label: "Levels", value: levels, mono: true },
            ...(authorName ? [{ label: "Credit", value: authorName }] : []),
            ...(processedLabel ? [{ label: "Processed", value: processedLabel, mono: true }] : []),
            ...(card.modelFailureReason ? [{ label: "Failure", value: card.modelFailureReason }] : []),
          ]}
        />
      ) : (
        <RecordList items={[{ label: "Status", value: "Not uploaded", mono: true }]} />
      )}
    </div>
  );
};
