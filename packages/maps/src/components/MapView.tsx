"use client";

import type { ReactElement } from "react";
import dynamic from "next/dynamic";
import type { MapViewProps } from "../types";
import { MapLoading } from "./MapLoading";

// MapLibre touches `self` at module evaluation, so it can never enter the server
// module graph: the canvas is a client-only dynamic chunk and the server renders the
// MapLoading frame with the same box size (no layout shift when the map mounts).
const MapCanvas = dynamic(() => import("./MapCanvas").then((mod) => mod.MapCanvas), {
  ssr: false,
  loading: () => <MapLoading />,
});

export const MapView = (props: MapViewProps): ReactElement => <MapCanvas {...props} />;
