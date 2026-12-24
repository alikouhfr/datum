// Copies the Draco decoder and KTX2 transcoder files shipped inside the installed three
// package into the client app's public folder, so the viewer and the still renderer load
// them from our own origin (no CDN). Run before dev/build and by the model pipeline.
//
// Usage: bun scripts/sync-viewer-assets.mjs
import { copyFile, mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

const DRACO_FILES = ["draco_decoder.js", "draco_decoder.wasm", "draco_wasm_wrapper.js"];
const BASIS_FILES = ["basis_transcoder.js", "basis_transcoder.wasm"];

const findThreeRoot = async () => {
  const requireFromViewer = createRequire(resolve(root, "packages/viewer/package.json"));
  let dir = dirname(requireFromViewer.resolve("three"));
  for (let depth = 0; depth < 8; depth += 1) {
    try {
      const pkg = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
      if (pkg.name === "three") return dir;
    } catch {
      // keep walking up until a package.json parses
    }
    dir = dirname(dir);
  }
  throw new Error("Could not locate the three package");
};

export const syncViewerAssets = async () => {
  const target = resolve(root, "apps/client/public/viewer-assets");
  if (process.env["DATUM_SKIP_VIEWER_SYNC"] === "1") return;
  const threeRoot = await findThreeRoot();
  const dracoSource = join(threeRoot, "examples/jsm/libs/draco/gltf");
  const basisSource = join(threeRoot, "examples/jsm/libs/basis");
  await mkdir(join(target, "draco"), { recursive: true });
  await mkdir(join(target, "basis"), { recursive: true });
  for (const file of DRACO_FILES) {
    await copyFile(join(dracoSource, file), join(target, "draco", file));
  }
  for (const file of BASIS_FILES) {
    await copyFile(join(basisSource, file), join(target, "basis", file));
  }
  console.log("viewer assets synced → apps/client/public/viewer-assets/{draco,basis}");
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await syncViewerAssets();
}
