import type { StyleSpecification } from "maplibre-gl";

export const POSITRON_STYLE_URL = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";
export const ATTRIBUTION_TEXT = "© OpenStreetMap contributors · CARTO";

// Served when the remote style fails, so an outage degrades to a flat paper ground
// with the pins still placed instead of a dead viewport.
export const FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#DFE2DB" },
    },
  ],
};

// Contract with the host app: scripts/sync-maplibre-worker.mjs copies the worker file
// from the installed maplibre-gl package to this public path before dev/build.
export const DEFAULT_WORKER_URL = "/maplibre/maplibre-gl-worker.mjs";

export const MAP_DEFAULT_CENTER: [number, number] = [51.4, 35.72];
export const MAP_DEFAULT_ZOOM = 11;
export const STYLE_TIMEOUT_MS = 6000;
