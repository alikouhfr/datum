import { describe, expect, it } from "vitest";
import { cameraPoses, STAGE_FOV } from "./cameraMath";

const fixtureBox = { center: [0, 5.22, -5.5] as [number, number, number], size: [16, 10.44, 11] as [number, number, number] };
const distance = (position: [number, number, number], target: [number, number, number]): number =>
  Math.hypot(position[0] - target[0], position[1] - target[1], position[2] - target[2]);

describe("camera presets", () => {
  const poses = cameraPoses(fixtureBox);
  const diagonal = Math.hypot(16, 10.44, 11);

  it("frames the exterior preset at 1.6x the diagonal, elevated, with a 30 degree lens", () => {
    expect(poses.exterior.fov).toBe(STAGE_FOV.exterior);
    expect(distance(poses.exterior.position, poses.exterior.target)).toBeCloseTo(diagonal * 1.6, 5);
    expect(poses.exterior.position[1]).toBeGreaterThan(poses.exterior.target[1]);
    expect(poses.exterior.target).toEqual(fixtureBox.center);
  });

  it("puts the street camera at eye level near the facade with a wider lens", () => {
    expect(poses.street.fov).toBe(STAGE_FOV.street);
    expect(poses.street.position[1]).toBeCloseTo(fixtureBox.center[1] - fixtureBox.size[1] / 2 + 1.7, 5);
    expect(poses.street.fov).toBeGreaterThan(poses.exterior.fov);
    expect(distance(poses.street.position, poses.street.target)).toBeLessThan(distance(poses.exterior.position, poses.exterior.target));
  });

  it("places the plan camera straight above the centre, close to top-down", () => {
    expect(poses.plan.position[0]).toBeCloseTo(fixtureBox.center[0], 6);
    expect(poses.plan.position[2]).toBeCloseTo(fixtureBox.center[2], 2);
    expect(poses.plan.position[1]).toBeGreaterThan(fixtureBox.center[1] + fixtureBox.size[1]);
    expect(poses.plan.fov).toBe(STAGE_FOV.plan);
  });

  it("scales with the building, so an 18-storey tower still frames", () => {
    const tower = cameraPoses({ center: [0, 27, -5.5], size: [16, 54.4, 11] });
    expect(distance(tower.exterior.position, tower.exterior.target)).toBeCloseTo(Math.hypot(16, 54.4, 11) * 1.6, 5);
    expect(tower.plan.position[1]).toBeGreaterThan(tower.exterior.position[1]);
  });
});
