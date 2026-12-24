// Authors the sample GLBs used by Phase 4: one massing per seeded READY model (storey
// count from the seed) and a deliberately over-budget file for the failure path.
//
// Usage:
//   bun scripts/make-fixture.ts                  # all fixtures into fixtures/
//   bun scripts/make-fixture.ts --levels 6 --out fixtures/models/sarvgharbi-v3.glb
//
// Geometry follows the authoring contract: metres, Y-up, north at -Z, origin at the
// building entrance on the ground plane, one node per storey named L01_*, L02_*…
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Document, NodeIO } from "@gltf-transform/core";
import type { Buffer as GltfBuffer, Material, Primitive } from "@gltf-transform/core";
// Note: the repo-root scripts/ folder is executed by bun and is outside the turbo
// typecheck graph (only apps and packages carry tsconfigs); keep imports runtime-valid.

const root = fileURLToPath(new URL("..", import.meta.url));
const fixturesDir = resolve(root, "fixtures");

const PLINTH = 0.44;
const LEVEL_H = 3.0;
const HALF_WIDTH = 8; // x: -8..8
const DEPTH = 11; // z: -11..0, entrance on the z = 0 face

type MaterialKey = "facade" | "interior" | "slab" | "glass" | "rail" | "paving" | "asphalt" | "metal";

// baseColorFactor values are linear (glTF), tuned against the ACES stage render.
const MATERIAL_PALETTE: Record<MaterialKey, { color: [number, number, number]; roughness: number; metallic: number }> = {
  facade: { color: [0.68, 0.64, 0.56], roughness: 0.88, metallic: 0 },
  interior: { color: [0.8, 0.77, 0.71], roughness: 0.92, metallic: 0 },
  slab: { color: [0.34, 0.33, 0.3], roughness: 0.95, metallic: 0 },
  glass: { color: [0.05, 0.09, 0.09], roughness: 0.16, metallic: 0.4 },
  rail: { color: [0.72, 0.18, 0.05], roughness: 0.55, metallic: 0.1 },
  paving: { color: [0.42, 0.41, 0.37], roughness: 0.95, metallic: 0 },
  asphalt: { color: [0.09, 0.1, 0.09], roughness: 0.98, metallic: 0 },
  metal: { color: [0.2, 0.22, 0.2], roughness: 0.4, metallic: 0.7 },
};

type Vec3 = [number, number, number];

type GeometryBucket = {
  positions: number[];
  normals: number[];
  indices: number[];
};

type Box = { min: Vec3; max: Vec3 };

type StoreyGeometry = Record<MaterialKey, GeometryBucket>;

const emptyBuckets = (): StoreyGeometry => ({
  facade: { positions: [], normals: [], indices: [] },
  interior: { positions: [], normals: [], indices: [] },
  slab: { positions: [], normals: [], indices: [] },
  glass: { positions: [], normals: [], indices: [] },
  rail: { positions: [], normals: [], indices: [] },
  paving: { positions: [], normals: [], indices: [] },
  asphalt: { positions: [], normals: [], indices: [] },
  metal: { positions: [], normals: [], indices: [] },
});

// Six faces, each four corners in counter-clockwise order seen from outside so the
// default back-face culling keeps the solids closed.
const addBox = (bucket: GeometryBucket, box: Box): void => {
  const { min, max } = box;
  const [x0, y0, z0] = min;
  const [x1, y1, z1] = max;
  const faces: Array<{ normal: Vec3; corners: [Vec3, Vec3, Vec3, Vec3] }> = [
    { normal: [0, 0, 1], corners: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] },
    { normal: [0, 0, -1], corners: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]] },
    { normal: [1, 0, 0], corners: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]] },
    { normal: [-1, 0, 0], corners: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]] },
    { normal: [0, 1, 0], corners: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]] },
    { normal: [0, -1, 0], corners: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]] },
  ];
  for (const face of faces) {
    const base = bucket.positions.length / 3;
    for (const corner of face.corners) {
      bucket.positions.push(corner[0], corner[1], corner[2]);
      bucket.normals.push(face.normal[0], face.normal[1], face.normal[2]);
    }
    bucket.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
};

const addStorey = (buckets: StoreyGeometry, base: number, storeyNumber: number): void => {
  const top = base + LEVEL_H;
  const t = 0.25;

  // Slab sits at the storey base, walls rise the full storey height; cutting 0.22 m
  // under `top` keeps the rooms visible (see packages/viewer cutMath).
  addBox(buckets.slab, { min: [-HALF_WIDTH, base, -DEPTH], max: [HALF_WIDTH, base + 0.3, 0] });

  addBox(buckets.facade, { min: [-HALF_WIDTH, base, -t], max: [HALF_WIDTH, top, 0] });
  addBox(buckets.facade, { min: [-HALF_WIDTH, base, -DEPTH], max: [HALF_WIDTH, top, -DEPTH + t] });
  addBox(buckets.facade, { min: [-HALF_WIDTH, base, -DEPTH], max: [-HALF_WIDTH + t, top, 0] });
  addBox(buckets.facade, { min: [HALF_WIDTH - t, base, -DEPTH], max: [HALF_WIDTH, top, 0] });

  // Two partitions so the plan view reads as rooms, not an empty box.
  addBox(buckets.interior, { min: [-0.08, base + 0.3, -DEPTH + t], max: [0.08, top - 0.15, -t] });
  addBox(buckets.interior, { min: [-HALF_WIDTH + t, base + 0.3, -DEPTH / 2 - 0.08], max: [HALF_WIDTH - t, top - 0.15, -DEPTH / 2 + 0.08] });

  // Glazing strips on the front and both sides.
  addBox(buckets.glass, { min: [-6.8, base + 0.95, -0.06], max: [-2.4, base + 2.45, 0.04] });
  addBox(buckets.glass, { min: [2.4, base + 0.95, -0.06], max: [6.8, base + 2.45, 0.04] });
  addBox(buckets.glass, { min: [-HALF_WIDTH - 0.04, base + 0.95, -8.6], max: [-HALF_WIDTH + 0.06, base + 2.45, -2.4] });
  addBox(buckets.glass, { min: [HALF_WIDTH - 0.06, base + 0.95, -8.6], max: [HALF_WIDTH + 0.04, base + 2.45, -2.4] });

  // Entrance canopy at the origin on the ground storey; balconies on the upper floors.
  if (storeyNumber === 1) {
    addBox(buckets.metal, { min: [-1.6, base + 2.55, -0.02], max: [1.6, base + 2.7, 1.5] });
    addBox(buckets.metal, { min: [-0.08, base, 1.3], max: [0.08, base + 2.55, 1.46] });
    addBox(buckets.glass, { min: [-1.1, base + 0.1, -0.05], max: [1.1, base + 2.4, 0.03] });
  } else if (storeyNumber % 2 === 0) {
    addBox(buckets.slab, { min: [-4.2, base, 0], max: [4.2, base + 0.14, 1.5] });
    addBox(buckets.rail, { min: [-4.2, base + 1.05, 1.4], max: [4.2, base + 1.15, 1.5] });
    addBox(buckets.rail, { min: [-4.2, base + 0.14, 1.4], max: [-4.1, base + 1.05, 1.5] });
    addBox(buckets.rail, { min: [4.1, base + 0.14, 1.4], max: [4.2, base + 1.05, 1.5] });
  }
};

type FixtureOptions = {
  levels: number;
  denseGridTriangles: number;
};

const buildDocument = ({ levels, denseGridTriangles }: FixtureOptions): Document => {
  const doc = new Document();
  const buffer: GltfBuffer = doc.createBuffer();

  const material = (key: MaterialKey): Material => {
    const palette = MATERIAL_PALETTE[key];
    return doc
      .createMaterial(key)
      .setBaseColorFactor([palette.color[0], palette.color[1], palette.color[2], 1])
      .setRoughnessFactor(palette.roughness)
      .setMetallicFactor(palette.metallic);
  };
  const materials = new Map<MaterialKey, Material>();
  const materialFor = (key: MaterialKey): Material => {
    const existing = materials.get(key);
    if (existing) return existing;
    const created = material(key);
    materials.set(key, created);
    return created;
  };

  const primitiveFor = (bucket: GeometryBucket, materialKey: MaterialKey): Primitive | null => {
    if (bucket.indices.length === 0) return null;
    // gltf-transform computes POSITION min/max on write.
    const position = doc
      .createAccessor()
      .setType("VEC3")
      .setArray(new Float32Array(bucket.positions))
      .setBuffer(buffer);
    const normal = doc
      .createAccessor()
      .setType("VEC3")
      .setArray(new Float32Array(bucket.normals))
      .setBuffer(buffer);
    const index = doc
      .createAccessor()
      .setType("SCALAR")
      .setArray(new Uint32Array(bucket.indices))
      .setBuffer(buffer);
    return doc
      .createPrimitive()
      .setAttribute("POSITION", position)
      .setAttribute("NORMAL", normal)
      .setIndices(index)
      .setMaterial(materialFor(materialKey));
  };

  const meshFor = (buckets: StoreyGeometry, name: string) => {
    const mesh = doc.createMesh(name);
    for (const key of Object.keys(buckets) as MaterialKey[]) {
      const primitive = primitiveFor(buckets[key], key);
      if (primitive) mesh.addPrimitive(primitive);
    }
    return mesh;
  };

  const scene = doc.createScene("Datum stage fixture");
  const building = doc.createNode("Building");

  for (let storey = 1; storey <= levels; storey += 1) {
    const buckets = emptyBuckets();
    addStorey(buckets, PLINTH + (storey - 1) * LEVEL_H, storey);
    const name = `L${String(storey).padStart(2, "0")}_Storey`;
    const node = doc.createNode(name).setMesh(meshFor(buckets, `${name}_mesh`));
    building.addChild(node);
  }

  const topY = PLINTH + levels * LEVEL_H;

  // Roof slab and parapet sit above the top storey's walls; the all-levels view shows them.
  const roofBuckets = emptyBuckets();
  addBox(roofBuckets.slab, { min: [-HALF_WIDTH, topY, -DEPTH], max: [HALF_WIDTH, topY + 0.16, 0] });
  addBox(roofBuckets.facade, { min: [-HALF_WIDTH, topY, -0.2], max: [HALF_WIDTH, topY + 0.6, 0] });
  addBox(roofBuckets.facade, { min: [-HALF_WIDTH, topY, -DEPTH], max: [HALF_WIDTH, topY + 0.6, -DEPTH + 0.2] });
  addBox(roofBuckets.facade, { min: [-HALF_WIDTH, topY, -DEPTH], max: [-HALF_WIDTH + 0.2, topY + 0.6, 0] });
  addBox(roofBuckets.facade, { min: [HALF_WIDTH - 0.2, topY, -DEPTH], max: [HALF_WIDTH, topY + 0.6, 0] });
  building.addChild(doc.createNode("Roof_Parapet").setMesh(meshFor(roofBuckets, "Roof_Parapet_mesh")));

  scene.addChild(building);

  // Site: the plinth top is the ground plane (y = 0), so |minY| stays inside the 0.5 m origin rule.
  const siteBuckets = emptyBuckets();
  // The paving apron is wide enough to catch the building's cast shadow (it falls back-right).
  addBox(siteBuckets.paving, { min: [-32, -0.44, -30], max: [32, 0, 2.2] });
  addBox(siteBuckets.asphalt, { min: [-45, -0.44, 2.2], max: [45, -0.06, 9] });
  // Lane markings on the street.
  for (let lane = -40; lane <= 40; lane += 6) {
    addBox(siteBuckets.interior, { min: [lane, -0.08, 5.5], max: [lane + 2.4, -0.04, 5.7] });
  }
  const siteGround = doc.createNode("Site_Ground").setMesh(meshFor({ ...emptyBuckets(), paving: siteBuckets.paving, asphalt: siteBuckets.asphalt, interior: siteBuckets.interior }, "Site_Ground_mesh"));
  scene.addChild(siteGround);

  if (denseGridTriangles > 0) {
    // Failure fixture: a dense indexed canopy grid node tripping only the triangle budget
    // (indexed so the file stays well under the 8 MB size limit).
    const side = Math.ceil(Math.sqrt(denseGridTriangles / 2));
    const verticesPerRow = side + 1;
    const dense = emptyBuckets();
    const bucket = dense.metal;
    const y = topY + 2.4;
    for (let iz = 0; iz <= side; iz += 1) {
      for (let ix = 0; ix <= side; ix += 1) {
        bucket.positions.push(-8 + (ix * 16) / side, y, -11 + (iz * 11) / side);
        bucket.normals.push(0, 1, 0);
      }
    }
    for (let iz = 0; iz < side; iz += 1) {
      for (let ix = 0; ix < side; ix += 1) {
        const a = (iz + 1) * verticesPerRow + ix;
        const b = a + 1;
        const c = iz * verticesPerRow + ix + 1;
        const d = iz * verticesPerRow + ix;
        bucket.indices.push(a, b, c, a, c, d);
      }
    }
    building.addChild(doc.createNode("Dense_Canopy").setMesh(meshFor(dense, "Dense_Canopy_mesh")));
  }

  return doc;
};

const writeFixture = async (outPath: string, options: FixtureOptions): Promise<{ outPath: string; bytes: number }> => {
  const doc = buildDocument(options);
  const binary = await new NodeIO().writeBinary(doc);
  const target = resolve(root, outPath);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, binary);
  return { outPath: target, bytes: binary.byteLength };
};

// One fixture per seeded READY model row (storey count from packages/db/src/seed.ts).
const SEEDED_MODELS: Array<{ fileName: string; levels: number }> = [
  { fileName: "sarvgharbi-v3.glb", levels: 6 },
  { fileName: "golestan-dovvom-v2.glb", levels: 5 },
  { fileName: "jordan-30-v2.glb", levels: 5 },
  { fileName: "gisha-3-v1.glb", levels: 4 },
  { fileName: "tehranpars-4-v1.glb", levels: 4 },
  { fileName: "vanak-park-v4.glb", levels: 18 },
  { fileName: "shahrak-golestan-v1.glb", levels: 6 },
];

const argValue = (args: string[], flag: string): string | undefined => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
};

const main = async (): Promise<void> => {
  const args = process.argv.slice(2);
  const levelsArg = argValue(args, "--levels");
  const outArg = argValue(args, "--out");

  if (levelsArg && outArg) {
    const result = await writeFixture(outArg, { levels: Number(levelsArg), denseGridTriangles: 0 });
    console.log(JSON.stringify({ ...result, levels: Number(levelsArg) }));
    return;
  }

  const written: Array<{ file: string; bytes: number; levels: number }> = [];
  for (const model of SEEDED_MODELS) {
    const result = await writeFixture(`fixtures/models/${model.fileName}`, {
      levels: model.levels,
      denseGridTriangles: 0,
    });
    written.push({ file: `fixtures/models/${model.fileName}`, bytes: result.bytes, levels: model.levels });
  }
  const broken = await writeFixture("fixtures/broken-over-budget.glb", { levels: 6, denseGridTriangles: 124_000 });
  written.push({ file: "fixtures/broken-over-budget.glb", bytes: broken.bytes, levels: 6, });
  console.log(JSON.stringify({ fixtures: written, fixturesDir }, null, 1));
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
