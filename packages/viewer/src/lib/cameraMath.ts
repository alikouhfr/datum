// Camera presets derived from the model's bounding box, never hardcoded coordinates,
// so any uploaded building still frames. Shared by the R3F stage and the headless still
// renderer (both read these poses).

export type Vec3 = [number, number, number];

export type StageBox = {
  center: Vec3;
  size: Vec3;
};

export type StagePresetName = "exterior" | "street" | "plan";

export type CameraPose = {
  position: Vec3;
  target: Vec3;
  fov: number;
};

export const STAGE_FOV = { exterior: 30, street: 46, plan: 35 } as const;

export const cameraPoses = (box: StageBox): Record<StagePresetName, CameraPose> => {
  const [cx, cy, cz] = box.center;
  const [sx, sy, sz] = box.size;
  const diagonal = Math.hypot(sx, sy, sz) || 1;
  const minY = cy - sy / 2;

  const exteriorAzimuth = 0.62;
  const exteriorElevation = 0.42;
  const exteriorDistance = diagonal * 1.6;
  const exterior: CameraPose = {
    target: [cx, cy, cz],
    position: [
      cx + Math.cos(exteriorElevation) * Math.sin(exteriorAzimuth) * exteriorDistance,
      cy + Math.sin(exteriorElevation) * exteriorDistance,
      cz + Math.cos(exteriorElevation) * Math.cos(exteriorAzimuth) * exteriorDistance,
    ],
    fov: STAGE_FOV.exterior,
  };

  const streetDistance = diagonal * 0.9;
  const streetAzimuth = 0.18;
  const eyeHeight = minY + 1.7;
  const street: CameraPose = {
    target: [cx, Math.max(minY + sy * 0.42, eyeHeight), cz],
    position: [
      cx + Math.sin(streetAzimuth) * streetDistance,
      eyeHeight,
      cz + Math.cos(streetAzimuth) * streetDistance,
    ],
    fov: STAGE_FOV.street,
  };

  const halfFov = Math.tan((STAGE_FOV.plan * Math.PI) / 360);
  const planDistance = (Math.max(sx, sz) * 0.62) / halfFov + sy * 0.5;
  const plan: CameraPose = {
    target: [cx, cy, cz],
    position: [cx, cy + planDistance, cz + 0.001],
    fov: STAGE_FOV.plan,
  };

  return { exterior, street, plan };
};
