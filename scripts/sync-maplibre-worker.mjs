// Copies the MapLibre worker shipped inside the installed maplibre-gl package into each
// app's public folder at a stable path. MapLibre v6 under Turbopack cannot resolve its own
// worker URL (import.meta.url is app-relative and ?url is not a Turbopack feature), so
// MapView calls setWorkerUrl("/maplibre/maplibre-gl-worker.mjs") explicitly.
// Run before dev and build (wired into the client and dashboard package.json scripts).
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const requireFromMaps = createRequire(resolve(root, "packages/maps/package.json"));
const workerSource = requireFromMaps.resolve("maplibre-gl/dist/maplibre-gl-worker.mjs");

for (const app of ["client", "dashboard"]) {
  const targetDir = resolve(root, `apps/${app}/public/maplibre`);
  mkdirSync(targetDir, { recursive: true });
  copyFileSync(workerSource, resolve(targetDir, "maplibre-gl-worker.mjs"));
  console.log(`maplibre worker synced → apps/${app}/public/maplibre/maplibre-gl-worker.mjs`);
}
