// The upload gate: budgets from docs/proposal/00-proposal.md §8, enforced before a model
// may become READY. Every failure message carries the reason and a recovery hint; the
// CLI stores it verbatim in property_models.failure_reason.

export type ModelLimits = {
  triangles: number;
  sizeBytes: number;
  textureMaxEdge: number;
  textureAtlases: number;
  originToleranceM: number;
};

export const MODEL_LIMITS: ModelLimits = {
  triangles: 120_000,
  sizeBytes: 8 * 1024 * 1024,
  textureMaxEdge: 2048,
  textureAtlases: 6,
  originToleranceM: 0.5,
};

export const STOREY_NODE_PATTERN = /^L(\d{2})_/;

export type ModelStorey = {
  levelIndex: number;
  nodeName: string;
};

export type ModelBounds = {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
};

export type ModelMetrics = {
  triangles: number;
  sizeBytes: number;
  textureAtlases: number;
  textureMaxEdge: number | null;
  nodeNames: string[];
  bounds: ModelBounds | null;
};

export type ModelCheckCode = "EMPTY" | "TRIANGLES" | "SIZE" | "TEXTURE_EDGE" | "TEXTURE_ATLASES" | "LEVELS" | "ORIGIN";

export type ModelCheckFailure = {
  code: ModelCheckCode;
  message: string;
};

export type ModelCheckResult =
  | { ok: true; storeys: ModelStorey[] }
  | { ok: false; failures: ModelCheckFailure[] };

export const storeyIndex = (nodeName: string): number | null => {
  const match = STOREY_NODE_PATTERN.exec(nodeName);
  if (!match?.[1]) return null;
  const index = Number(match[1]);
  return index >= 1 ? index : null;
};

// Sorted storey nodes (L01_*, L02_*…) plus any duplicated level index so the gate can
// explain the clash instead of silently dropping a storey.
export const detectStoreys = (nodeNames: string[]): { storeys: ModelStorey[]; duplicates: number[] } => {
  const storeys: ModelStorey[] = [];
  const seen = new Set<number>();
  const duplicates = new Set<number>();
  for (const nodeName of nodeNames) {
    const levelIndex = storeyIndex(nodeName);
    if (levelIndex === null) continue;
    if (seen.has(levelIndex)) {
      duplicates.add(levelIndex);
      continue;
    }
    seen.add(levelIndex);
    storeys.push({ levelIndex, nodeName });
  }
  storeys.sort((a, b) => a.levelIndex - b.levelIndex);
  return { storeys, duplicates: [...duplicates].sort((a, b) => a - b) };
};

export const footprintDistance = (bounds: ModelBounds): number => {
  const dx = Math.max(0, bounds.minX, -bounds.maxX);
  const dz = Math.max(0, bounds.minZ, -bounds.maxZ);
  return Math.hypot(dx, dz);
};

const formatNumber = (value: number): string => new Intl.NumberFormat("en-US").format(value);
const formatMb = (bytes: number): string => (bytes / 1_048_576).toFixed(1);

export const evaluateModelCheck = (
  metrics: ModelMetrics,
  limits: ModelLimits = MODEL_LIMITS,
): ModelCheckResult => {
  const failures: ModelCheckFailure[] = [];

  if (metrics.triangles <= 0) {
    failures.push({
      code: "EMPTY",
      message: "The file has no triangles. Export the building geometry (at least the storey volumes) and process it again.",
    });
  }

  const { storeys, duplicates } = detectStoreys(metrics.nodeNames);
  if (storeys.length === 0) {
    failures.push({
      code: "LEVELS",
      message: "No storey nodes named L01_…, L02_… were found. Name one root node per storey with the Lnn_ prefix starting at L01_ and export again.",
    });
  }
  for (const level of duplicates) {
    failures.push({
      code: "LEVELS",
      message: `Two storey nodes share level index ${String(level).padStart(2, "0")}. Rename them so every storey has a unique Lnn_ prefix.`,
    });
  }

  if (metrics.triangles > limits.triangles) {
    failures.push({
      code: "TRIANGLES",
      message: `Triangles ${formatNumber(metrics.triangles)} exceed the ${formatNumber(limits.triangles)} limit. Decimate to ${formatNumber(limits.triangles)} triangles or fewer and export again.`,
    });
  }

  if (metrics.sizeBytes > limits.sizeBytes) {
    failures.push({
      code: "SIZE",
      message: `File size ${formatMb(metrics.sizeBytes)} MB exceeds the ${formatMb(limits.sizeBytes)} MB limit. Lower texture resolution or triangle count and export again.`,
    });
  }

  if (metrics.textureMaxEdge != null && metrics.textureMaxEdge > limits.textureMaxEdge) {
    failures.push({
      code: "TEXTURE_EDGE",
      message: `A texture is ${metrics.textureMaxEdge} px on its longest edge; the limit is ${limits.textureMaxEdge} px. Downscale textures to ${limits.textureMaxEdge} px or less and export again.`,
    });
  }

  if (metrics.textureAtlases > limits.textureAtlases) {
    failures.push({
      code: "TEXTURE_ATLASES",
      message: `The model packs ${metrics.textureAtlases} texture atlases; the limit is ${limits.textureAtlases}. Merge materials into ${limits.textureAtlases} atlas textures or fewer.`,
    });
  }

  if (metrics.bounds) {
    const distance = footprintDistance(metrics.bounds);
    if (distance > limits.originToleranceM) {
      failures.push({
        code: "ORIGIN",
        message: `The origin sits ${distance.toFixed(2)} m outside the building footprint horizontally (limit ${limits.originToleranceM} m). Move the scene origin to the building entrance and export again.`,
      });
    }
    if (Math.abs(metrics.bounds.minY) > limits.originToleranceM) {
      failures.push({
        code: "ORIGIN",
        message: `The lowest geometry sits ${metrics.bounds.minY.toFixed(2)} m off the ground plane (limit ±${limits.originToleranceM} m). Put the ground at y = 0 and export again.`,
      });
    }
  } else {
    failures.push({
      code: "EMPTY",
      message: "The file has no positioned geometry. Export the building with positions and process it again.",
    });
  }

  if (failures.length > 0) return { ok: false, failures };
  return { ok: true, storeys };
};
