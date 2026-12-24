import { describe, expect, it } from "vitest";
import { BoxGeometry, Group, Mesh } from "three";
import { boundsOf } from "./box";

const mesh = (name: string, min: [number, number, number], size: [number, number, number]): Mesh => {
  const geometry = new BoxGeometry(size[0], size[1], size[2]);
  const node = new Mesh(geometry);
  node.name = name;
  node.position.set(min[0] + size[0] / 2, min[1] + size[1] / 2, min[2] + size[2] / 2);
  return node;
};

describe("stage bounds", () => {
  it("measures the building nodes and ignores the site nodes around them", () => {
    const root = new Group();
    const building = new Group();
    building.name = "Building";
    building.add(mesh("L01_Storey", [-8, 0.44, -11], [16, 3, 11]));
    building.add(mesh("L02_Storey", [-8, 3.44, -11], [16, 3, 11]));
    root.add(building);
    const site = new Group();
    site.name = "Site_Ground";
    site.add(mesh("Street", [-45, -0.44, 2.2], [90, 0.4, 7]));
    root.add(site);

    const bounds = boundsOf(root);
    expect(bounds.center[0]).toBeCloseTo(0, 5);
    expect(bounds.center[1]).toBeCloseTo(3.44, 5);
    expect(bounds.center[2]).toBeCloseTo(-5.5, 5);
    expect(bounds.size[0]).toBeCloseTo(16, 5);
    expect(bounds.size[1]).toBeCloseTo(6, 5);
    expect(bounds.size[2]).toBeCloseTo(11, 5);
    expect(bounds.minY).toBeCloseTo(0.44, 5);
    expect(bounds.maxY).toBeCloseTo(6.44, 5);
  });
});
