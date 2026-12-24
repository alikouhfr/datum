// Model pipeline CLI (Phase 4): GLB in → checks → Draco → stills → READY/FAILED row.
//
//   bun run model:process fixtures/models/sarvgharbi-v3.glb --ref D-1042
//   bun run model:process --all
//
// Steps, in order: parse with @gltf-transform/core, measure triangles/textures/storeys/
// bounds, run evaluateModelCheck (@datum/core), Draco-compress, run the full check again
// on the compressed size, store the GLB + source copy, render the poster and three stills
// in headless Chrome through the same plain-three scene the viewer uses, replace
// model_levels with the detected storey nodes, and write the READY row (or FAILED with the
// reason + recovery hint). Untextured models only in v1: KTX2 transcoding needs
// KTX-Software (toktx), which is not installed here (see docs/specs/phase-4-model.md).
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import type { Browser } from "@playwright/test";
import { NodeIO } from "@gltf-transform/core";
import type { Document } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { draco } from "@gltf-transform/functions";
import draco3d from "draco3d";
import { config as loadEnv } from "dotenv";
import sharp from "sharp";
import { createDb } from "../packages/db/src/index";
import {
  createInlineJobQueue,
  createLocalFileStorage,
  detectStoreys,
  evaluateModelCheck,
} from "../packages/core/src/index";
import type { ModelBounds } from "../packages/core/src/index";
import { cameraPoses } from "../packages/viewer/src/lib/cameraMath";
import { syncViewerAssets } from "./sync-viewer-assets.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
loadEnv({ path: resolve(root, ".env") });

const databaseUrl = process.env["DATABASE_URL"];
const authSecret = process.env["AUTH_SECRET"];
if (!databaseUrl) throw new Error("DATABASE_URL is missing from the repo-root .env");
if (!authSecret) throw new Error("AUTH_SECRET is missing from the repo-root .env");

const db = createDb(databaseUrl);
const storage = createLocalFileStorage({ root: resolve(root, ".storage"), secret: authSecret });

type ProcessResult = {
  ref: string;
  status: "READY" | "FAILED";
  reason?: string;
  triangles?: number | null;
  levels?: number;
  bytes?: number;
  images?: number;
};

type Measured = {
  triangles: number;
  textureAtlases: number;
  textureMaxEdge: number | null;
  nodeNames: string[];
  bounds: ModelBounds | null;
  subjectBounds: ModelBounds | null;
};

type DracoModules = {
  encoder: unknown;
  decoder: unknown;
};

const loadDraco = async (): Promise<DracoModules> => {
  const [encoder, decoder] = await Promise.all([
    draco3d.createEncoderModule(),
    draco3d.createDecoderModule(),
  ]);
  return { encoder, decoder };
};

const makeIo = (dracoModules: DracoModules): NodeIO =>
  new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({
      "draco3d.encoder": dracoModules.encoder as never,
      "draco3d.decoder": dracoModules.decoder as never,
    });

const measureDocument = async (doc: Document): Promise<Measured> => {
  const gltfRoot = doc.getRoot();
  let triangles = 0;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let sMinX = Infinity;
  let sMinY = Infinity;
  let sMinZ = Infinity;
  let sMaxX = -Infinity;
  let sMaxY = -Infinity;
  let sMaxZ = -Infinity;

  for (const node of gltfRoot.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const isSite = /^Site_/i.test(node.getName());
    const [tx, ty, tz] = node.getTranslation();
    for (const primitive of mesh.listPrimitives()) {
      const indices = primitive.getIndices();
      const position = primitive.getAttribute("POSITION");
      if (!position) continue;
      triangles += Math.floor((indices ? indices.getCount() : position.getCount()) / 3);
      const array = position.getArray();
      if (!array) continue;
      for (let index = 0; index + 2 < array.length; index += 3) {
        const x = (array[index] ?? 0) + tx;
        const y = (array[index + 1] ?? 0) + ty;
        const z = (array[index + 2] ?? 0) + tz;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (z < minZ) minZ = z;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        if (z > maxZ) maxZ = z;
        if (!isSite) {
          if (x < sMinX) sMinX = x;
          if (y < sMinY) sMinY = y;
          if (z < sMinZ) sMinZ = z;
          if (x > sMaxX) sMaxX = x;
          if (y > sMaxY) sMaxY = y;
          if (z > sMaxZ) sMaxZ = z;
        }
      }
    }
  }

  const textures = gltfRoot.listTextures();
  let textureMaxEdge: number | null = null;
  for (const texture of textures) {
    const image = texture.getImage();
    if (!image) continue;
    try {
      const meta = await sharp(Buffer.from(image)).metadata();
      const edge = Math.max(meta.width ?? 0, meta.height ?? 0);
      textureMaxEdge = Math.max(textureMaxEdge ?? 0, edge);
    } catch {
      // unreadable embedded image: leave the edge at what we have; the texture count still gates
    }
  }

  const hasBounds = Number.isFinite(minX) && Number.isFinite(minY) && Number.isFinite(minZ);
  const hasSubject = Number.isFinite(sMinX) && Number.isFinite(sMinY) && Number.isFinite(sMinZ);
  return {
    triangles,
    textureAtlases: textures.length,
    textureMaxEdge,
    nodeNames: gltfRoot.listNodes().map((node) => node.getName()),
    bounds: hasBounds ? { minX, minY, minZ, maxX, maxY, maxZ } : null,
    subjectBounds: hasSubject ? { minX: sMinX, minY: sMinY, minZ: sMinZ, maxX: sMaxX, maxY: sMaxY, maxZ: sMaxZ } : null,
  };
};

const renderHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      html, body { margin: 0; padding: 0; background: #0f120f; overflow: hidden; }
      #stage { width: 100vw; height: 100vh; }
      canvas { display: block; }
    </style>
  </head>
  <body>
    <div id="stage"></div>
    <script type="module">
      import "/entry.js";
      const params = new URLSearchParams(location.search);
      const cut = params.get("cut");
      window.__datumRenderStill({
        glbUrl: "/model.glb",
        container: document.getElementById("stage"),
        width: 1280,
        height: 720,
        preset: params.get("preset") ?? "exterior",
        cutLevel: cut === null || cut === "" || cut === "all" ? null : Number(cut),
      })
        .then(() => {
          document.documentElement.dataset.renderReady = "1";
        })
        .catch((error) => {
          document.documentElement.dataset.renderError = String((error && error.message) || error);
        });
    </script>
  </body>
</html>`;

type RenderedStills = {
  exterior: Uint8Array;
  street: Uint8Array;
  plan: Uint8Array;
};

const renderStills = async (
  browser: Browser,
  glbBytes: Uint8Array,
  planCut: number | null,
): Promise<RenderedStills> => {
  const workDir = await mkdtemp(join(tmpdir(), "datum-render-"));
  const bundleDir = join(workDir, "bundle");
  await mkdir(bundleDir, { recursive: true });
  const bundle = await Bun.build({
    entrypoints: [resolve(root, "scripts/render/browserEntry.ts")],
    outdir: bundleDir,
    target: "browser",
    format: "esm",
    minify: false,
  });
  if (!bundle.success) {
    throw new Error(`Still renderer bundle failed: ${bundle.logs.map((log) => log.message).join("; ")}`);
  }
  const bundleJs = await readFile(join(bundleDir, "browserEntry.js"));
  const decoderDir = resolve(root, "apps/client/public/viewer-assets/draco");

  const server = Bun.serve({
    port: 0,
    fetch: (request: Request): Response | Promise<Response> => {
      const url = new URL(request.url);
      if (url.pathname === "/") return new Response(renderHtml, { headers: { "content-type": "text/html" } });
      if (url.pathname === "/entry.js") return new Response(bundleJs, { headers: { "content-type": "text/javascript" } });
      if (url.pathname === "/model.glb") return new Response(glbBytes, { headers: { "content-type": "model/gltf-binary" } });
      if (url.pathname.startsWith("/viewer-assets/draco/")) {
        const file = url.pathname.split("/").pop() ?? "";
        const filePath = join(decoderDir, file);
        if (!/^[a-z0-9_.-]+$/i.test(file) || !existsSync(filePath)) return new Response("not found", { status: 404 });
        return new Response(Bun.file(filePath));
      }
      return new Response("not found", { status: 404 });
    },
  });

  const shots: Array<{ key: "exterior" | "street" | "plan"; preset: "exterior" | "street" | "plan"; cut: number | null }> = [
    { key: "exterior", preset: "exterior", cut: null },
    { key: "street", preset: "street", cut: null },
    { key: "plan", preset: "plan", cut: planCut },
  ];

  const captured = new Map<string, Uint8Array>();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  try {
    for (const shot of shots) {
      await page.goto(`http://127.0.0.1:${server.port}/?preset=${shot.preset}&cut=${shot.cut ?? "all"}`, {
        waitUntil: "load",
      });
      await page.waitForFunction(
        () =>
          document.documentElement.dataset["renderReady"] === "1" ||
          Boolean(document.documentElement.dataset["renderError"]),
        null,
        { timeout: 45_000 },
      );
      const error = await page.evaluate(() => document.documentElement.dataset["renderError"] ?? "");
      if (error) throw new Error(`Still render failed for ${shot.preset}: ${error}`);
      const jpeg = await page.screenshot({ type: "jpeg", quality: 82 });
      captured.set(shot.key, new Uint8Array(jpeg));
    }
  } finally {
    await page.close();
    server.stop(true);
    await rm(workDir, { recursive: true, force: true });
  }

  const exterior = captured.get("exterior");
  const street = captured.get("street");
  const plan = captured.get("plan");
  if (!exterior || !street || !plan) throw new Error("Still renderer returned fewer than three images");
  return { exterior, street, plan };
};

const processModel = async (ref: string, glbPath: string, browser: Browser, replace = false): Promise<ProcessResult> => {
  const fileName = basename(glbPath);
  const property = await db.property.findUnique({
    where: { ref },
    include: { model: { include: { levels: true } } },
  });
  if (!property) throw new Error(`No property with ref ${ref}`);

  const sourceBytes = new Uint8Array(await readFile(glbPath));
  const existing = property.model;
  let model = existing;
  if (!model) {
    model = await db.propertyModel.create({
      data: {
        propertyId: property.id,
        status: "PROCESSING",
        fileName,
        storageKey: `models/${ref}/pending/${fileName}`,
        fileSizeBytes: sourceBytes.byteLength,
        revision: 1,
        format: "glb",
      },
      include: { levels: true },
    });
  } else {
    // --replace bumps the revision and archives the previous row; reprocessing without it
    // (model:process --all) overwrites the same r{n} folder in place.
    const nextRevision = replace ? existing.revision + 1 : existing.revision;
    if (replace) {
      await db.modelRevision.create({
        data: {
          propertyId: property.id,
          modelId: existing.id,
          revision: existing.revision,
          fileName: existing.fileName,
          storageKey: existing.storageKey,
          sourceKey: existing.sourceKey,
          posterKey: existing.posterKey,
          ...(existing.captureKeys === null ? {} : { captureKeys: existing.captureKeys }),
          fileSizeBytes: existing.fileSizeBytes,
          triangles: existing.triangles,
          levelsCount: existing.levelsCount,
          status: existing.status,
          failureReason: existing.failureReason,
          processedAt: existing.processedAt,
        },
      });
    }
    model = await db.propertyModel.update({
      where: { id: existing.id },
      data: { status: "PROCESSING", fileName, failureReason: null, revision: nextRevision },
      include: { levels: true },
    });
  }
  const modelId = model.id;

  const fail = async (
    reason: string,
    measured?: { triangles?: number | null; levelsCount?: number | null },
  ): Promise<ProcessResult> => {
    const message = reason.slice(0, 300);
    await db.propertyModel.update({
      where: { id: modelId },
      data: {
        status: "FAILED",
        failureReason: message,
        triangles: measured?.triangles ?? null,
        levelsCount: measured?.levelsCount ?? null,
        processedAt: new Date(),
      },
    });
    return { ref, status: "FAILED", reason: message, triangles: measured?.triangles ?? null };
  };

  let doc: Document;
  const dracoModules = await loadDraco();
  const io = makeIo(dracoModules);
  try {
    doc = await io.readBinary(sourceBytes);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "unknown error";
    return fail(
      `The file could not be parsed as GLB 2.0 (${detail}). Export it again as binary .glb from Blender or your authoring tool.`,
    );
  }

  const measured = await measureDocument(doc);
  const storeys = detectStoreys(measured.nodeNames).storeys;

  // First pass: everything except the size budget (the source may shrink under Draco).
  const preliminary = evaluateModelCheck({
    triangles: measured.triangles,
    sizeBytes: 0,
    textureAtlases: measured.textureAtlases,
    textureMaxEdge: measured.textureMaxEdge,
    nodeNames: measured.nodeNames,
    bounds: measured.bounds,
  });
  if (!preliminary.ok) {
    return fail(preliminary.failures.map((failure) => failure.message).join(" "), {
      triangles: measured.triangles,
      levelsCount: storeys.length > 0 ? storeys.length : null,
    });
  }

  // v1 pipeline accepts untextured GLBs: KTX2 transcoding needs KTX-Software (toktx).
  if (measured.textureAtlases > 0) {
    return fail(
      `The model embeds ${measured.textureAtlases} texture(s). This pipeline accepts untextured GLBs only (KTX2 transcoding requires KTX-Software, which is not installed here). Bake the colours into materials or vertex colours and export again.`,
      { triangles: measured.triangles, levelsCount: storeys.length },
    );
  }

  try {
    await doc.transform(draco({ method: "edgebreaker", encodeSpeed: 5, decodeSpeed: 5 }));
  } catch (error) {
    const detail = error instanceof Error ? error.message : "unknown error";
    return fail(
      `Draco compression failed (${detail}). Re-export the model without pre-compressed geometry and process it again.`,
      { triangles: measured.triangles, levelsCount: storeys.length },
    );
  }

  const compressed = new Uint8Array(await io.writeBinary(doc));
  const finalCheck = evaluateModelCheck({
    ...measured,
    sizeBytes: compressed.byteLength,
    nodeNames: measured.nodeNames,
    bounds: measured.bounds,
  });
  if (!finalCheck.ok) {
    return fail(finalCheck.failures.map((failure) => failure.message).join(" "), {
      triangles: measured.triangles,
      levelsCount: storeys.length,
    });
  }

  const planCut = storeys.some((storey) => storey.levelIndex === 3)
    ? 3
    : (storeys[storeys.length - 1]?.levelIndex ?? null);
  const images = await renderStills(browser, compressed, planCut);

  const dir = `models/${ref}/r${model.revision}`;
  const keys = {
    model: `${dir}/model.glb`,
    source: `${dir}/source/${fileName}`,
    poster: `${dir}/poster.jpg`,
    exterior: `${dir}/still-exterior.jpg`,
    street: `${dir}/still-street.jpg`,
    plan: `${dir}/still-plan.jpg`,
  };
  await storage.put(keys.model, compressed, "model/gltf-binary");
  await storage.put(keys.source, sourceBytes, "model/gltf-binary");
  await storage.put(keys.poster, images.exterior, "image/jpeg");
  await storage.put(keys.exterior, images.exterior, "image/jpeg");
  await storage.put(keys.street, images.street, "image/jpeg");
  await storage.put(keys.plan, images.plan, "image/jpeg");

  const previousByIndex = new Map(model.levels.map((level) => [level.levelIndex, level]));
  const detected = detectStoreys(measured.nodeNames).storeys;
  const levelRows = detected.map((storey) => ({
    modelId,
    nodeName: storey.nodeName,
    levelIndex: storey.levelIndex,
    storeyLabel: `LEVEL ${String(storey.levelIndex).padStart(2, "0")}`,
    unitsCount: previousByIndex.get(storey.levelIndex)?.unitsCount ?? null,
    areaM2: previousByIndex.get(storey.levelIndex)?.areaM2 ?? null,
  }));
  await db.$transaction([
    db.modelLevel.deleteMany({ where: { modelId } }),
    db.modelLevel.createMany({ data: levelRows }),
  ]);

  let defaultView: { pos: number[]; target: number[]; fov: number } | undefined;
  const framing = measured.subjectBounds ?? measured.bounds;
  if (framing) {
    const bounds = framing;
    const pose = cameraPoses({
      center: [(bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2, (bounds.minZ + bounds.maxZ) / 2],
      size: [bounds.maxX - bounds.minX, bounds.maxY - bounds.minY, bounds.maxZ - bounds.minZ],
    }).exterior;
    defaultView = { pos: pose.position, target: pose.target, fov: pose.fov };
  }

  await db.propertyModel.update({
    where: { id: modelId },
    data: {
      status: "READY",
      storageKey: keys.model,
      sourceKey: keys.source,
      posterKey: keys.poster,
      captureKeys: [keys.exterior, keys.street, keys.plan],
      fileSizeBytes: compressed.byteLength,
      triangles: measured.triangles,
      textureAtlases: 0,
      textureMaxEdge: null,
      levelsCount: detected.length,
      failureReason: null,
      processedAt: new Date(),
      defaultView: defaultView ?? undefined,
      version: model.version + 1,
    },
  });

  return {
    ref,
    status: "READY",
    triangles: measured.triangles,
    levels: detected.length,
    bytes: compressed.byteLength,
    images: 4,
  };
};

const parseArgs = (argv: string[]): { all: boolean; glbPath?: string; ref?: string; replace: boolean } => {
  let all = false;
  let glbPath: string | undefined;
  let ref: string | undefined;
  let replace = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index] ?? "";
    if (arg === "--all") {
      all = true;
      continue;
    }
    if (arg === "--replace") {
      replace = true;
      continue;
    }
    if (arg === "--ref") {
      ref = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg.startsWith("--ref=")) {
      ref = arg.slice("--ref=".length);
      continue;
    }
    if (!arg.startsWith("--")) glbPath = arg;
  }
  return { all, glbPath, ref, replace };
};

const main = async (): Promise<void> => {
  const args = parseArgs(process.argv.slice(2));
  await syncViewerAssets();

  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  const results: ProcessResult[] = [];

  try {
    const queue = createInlineJobQueue({
      "model.process": async (payload) => {
        const ref = payload["ref"] ?? "";
        const glbPath = payload["glbPath"] ?? "";
        const result = await processModel(ref, glbPath, browser, payload["replace"] === "1");
        results.push(result);
        console.log(JSON.stringify(result));
      },
    });

    if (args.all) {
      const models = await db.propertyModel.findMany({
        where: { status: "READY" },
        include: { property: { select: { ref: true } } },
        orderBy: { property: { ref: "asc" } },
      });
      for (const model of models) {
        const fixture = join(root, "fixtures/models", model.fileName);
        if (!existsSync(fixture)) {
          console.error(`skipping ${model.property.ref}: no fixture at fixtures/models/${model.fileName}`);
          continue;
        }
        await queue.enqueue("model.process", { ref: model.property.ref, glbPath: fixture });
      }
      await queue.drain();
    } else {
      if (!args.glbPath || !args.ref) {
        console.error("Usage: bun scripts/model-process.ts <glb> --ref <REF>   |   --all");
        process.exitCode = 1;
        return;
      }
      const glbPath = resolve(process.cwd(), args.glbPath);
      if (!existsSync(glbPath)) throw new Error(`No such GLB: ${args.glbPath}`);
      await queue.enqueue("model.process", {
        ref: args.ref.toUpperCase(),
        glbPath,
        ...(args.replace ? { replace: "1" } : {}),
      });
      await queue.drain();
    }

    const failed = results.filter((result) => result.status === "FAILED");
    console.log(
      JSON.stringify({
        processed: results.length,
        ready: results.length - failed.length,
        failed: failed.length,
        results,
      }),
    );
    if (failed.length > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    await db.$disconnect();
  }
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
