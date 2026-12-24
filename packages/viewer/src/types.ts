export type StageLevel = {
  levelIndex: number;
  nodeName: string;
  storeyLabel: string;
  unitsCount: number | null;
  areaM2: number | null;
};

export type StageStill = {
  key: string;
  label: string;
  url: string;
};

// Everything the stage needs for one listing, already signed by the server. The viewer
// never queries the database and never builds its own URLs.
export type StageModel = {
  ref: string;
  fileName: string;
  format: string;
  revision: number;
  sizeBytes: number;
  triangles: number | null;
  authorName: string | null;
  processedAt: string | null;
  glbUrl: string;
  posterUrl: string | null;
  stills: StageStill[];
  levels: StageLevel[];
};

export type StagePresetChoice = "exterior" | "street" | "plan";
export type StagePreset = StagePresetChoice | "reset";

export type StageStoreyInfo = {
  tops: number[];
  levels: number[];
  maxY: number;
};

// Structural contract with drei's OrbitControls instance; keeps the package free of
// three-stdlib type imports.
export type StageControlsHandle = {
  getPolarAngle: () => number;
  getAzimuthalAngle: () => number;
  target: { set: (x: number, y: number, z: number) => void };
  update: () => void;
};

export type StageDebugHandle = {
  ready: boolean;
  levelsCount: number;
  storeyTops: number[];
  setCut: (level: number | null) => void;
  planeConstant: () => number;
  preset: (name: StagePreset) => void;
  polarAngle: () => number;
  reset: () => void;
};
