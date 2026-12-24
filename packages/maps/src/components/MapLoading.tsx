"use client";

import type { ReactElement } from "react";
import { ATTRIBUTION_TEXT } from "../lib/mapConfig";
import "../map.css";

// Server-rendered frame of a map: the same box and plates as the live canvas, shown
// until the client bundle loads the MapLibre canvas (next/dynamic, ssr: false).
export const MapLoading = (): ReactElement => (
  <div className="datum-map" role="region" aria-label="Map" data-map-state="loading">
    <div className="datum-map-canvas" />
    <div className="datum-map-attr">{ATTRIBUTION_TEXT}</div>
  </div>
);
