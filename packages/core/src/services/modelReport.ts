import { MODEL_LIMITS } from "./modelChecks";

// The checks list on the editor's 3D model step. It reports what the stored row proves
// (measured numbers and rendered outputs), never claims a check that left no trace.
export type ModelReportItem = {
  key: "geometry" | "size" | "textures" | "levels" | "preview";
  label: string;
  ok: boolean;
  detail: string;
};

export type ModelReportInput = {
  status: "MISSING" | "PROCESSING" | "READY" | "FAILED";
  triangles: number | null;
  textureAtlases: number | null;
  textureMaxEdge: number | null;
  levelsCount: number | null;
  posterKey: string | null;
  captureKeys: string[];
  fileSizeBytes: number;
};

const sizeLabel = (bytes: number): string =>
  bytes < 1_048_576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1_048_576).toFixed(1)} MB`;

export const evaluateModelReport = (input: ModelReportInput): ModelReportItem[] => {
  const triangles = input.triangles;
  const geometryOk = triangles != null && triangles > 0 && triangles <= MODEL_LIMITS.triangles;
  const sizeOk = input.fileSizeBytes > 0 && input.fileSizeBytes <= MODEL_LIMITS.sizeBytes;
  const atlases = input.textureAtlases ?? 0;
  const edge = input.textureMaxEdge ?? 0;
  const texturesOk = atlases <= MODEL_LIMITS.textureAtlases && edge <= MODEL_LIMITS.textureMaxEdge;
  const levelsOk = (input.levelsCount ?? 0) >= 1 && input.captureKeys !== undefined;
  const previewOk = input.posterKey != null && input.captureKeys.length === 3;

  return [
    {
      key: "geometry",
      label: "Geometry inside the triangle budget",
      ok: geometryOk,
      detail:
        triangles != null
          ? `${triangles.toLocaleString("en-US")} triangles · limit ${MODEL_LIMITS.triangles.toLocaleString("en-US")}`
          : "No measured triangle count was recorded.",
    },
    {
      key: "size",
      label: "File size after Draco",
      ok: sizeOk,
      detail: `${sizeLabel(input.fileSizeBytes)} · limit ${sizeLabel(MODEL_LIMITS.sizeBytes)}`,
    },
    {
      key: "textures",
      label: "Textures",
      ok: texturesOk,
      detail:
        atlases === 0
          ? "Untextured, nothing to transcode"
          : `${atlases} atlases · largest edge ${edge}px · limits ${MODEL_LIMITS.textureAtlases} / ${MODEL_LIMITS.textureMaxEdge}px`,
    },
    {
      key: "levels",
      label: "Levels detected",
      ok: levelsOk,
      detail:
        (input.levelsCount ?? 0) > 0
          ? `${input.levelsCount} ${input.levelsCount === 1 ? "storey" : "storeys"} from the Lnn_ node names`
          : "No storey nodes were found in the GLB.",
    },
    {
      key: "preview",
      label: "Preview and three stills rendered",
      ok: previewOk,
      detail: previewOk
        ? "Poster and Exterior / Street / Plan at 1280 × 720"
        : `${input.captureKeys.length} of 3 stills recorded${input.posterKey ? ", poster ready" : ", no poster"}`,
    },
  ];
};
