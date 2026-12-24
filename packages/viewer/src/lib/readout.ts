import type { StageLevel, StageModel } from "../types";

const areaFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const integerFormat = new Intl.NumberFormat("en-US");

const areaText = (area: number): string => areaFormat.format(area);

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1_048_576) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
};

// Every HUD string derives from the same levels array the geometry uses; nothing is typed
// into markup separately (see web-3d-model-viewer skill).

export const allLevelsReadout = (levels: StageLevel[]): string => {
  const storeys = levels.length;
  const units = levels.reduce((sum, level) => sum + (level.unitsCount ?? 0), 0);
  const area = levels.reduce((sum, level) => sum + (level.areaM2 ?? 0), 0);
  const parts = ["ALL LEVELS", `${storeys} ${storeys === 1 ? "STOREY" : "STOREYS"}`];
  if (units > 0) parts.push(`${integerFormat.format(units)} ${units === 1 ? "UNIT" : "UNITS"}`);
  if (area > 0) parts.push(`${areaText(area)} m²`);
  return parts.join(" · ");
};

export const levelReadout = (level: StageLevel): string => {
  const label = (level.storeyLabel || `LEVEL ${String(level.levelIndex).padStart(2, "0")}`).toUpperCase();
  const parts = [label];
  if (level.unitsCount != null && level.unitsCount > 0) {
    parts.push(`${integerFormat.format(level.unitsCount)} ${level.unitsCount === 1 ? "UNIT" : "UNITS"}`);
  }
  if (level.areaM2 != null && level.areaM2 > 0) parts.push(`${areaText(level.areaM2)} m²`);
  return parts.join(" · ");
};

export const formatStageChip = (
  model: Pick<StageModel, "fileName" | "format" | "sizeBytes" | "triangles">,
): string => {
  const fileSize = formatFileSize(model.sizeBytes);
  let tris = "—";
  if (model.triangles != null) {
    tris =
      model.triangles >= 1000
        ? `${(model.triangles / 1000).toFixed(1).replace(/\.0$/, "")}k tris`
        : `${model.triangles} tris`;
  }
  return `${model.fileName} · ${model.format.toUpperCase()} 2.0 · Draco · ${fileSize} · ${tris}`;
};
