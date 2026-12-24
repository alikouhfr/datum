"use client";

import type { ReactElement } from "react";
import { useEffect, useRef, useState } from "react";
import { IconMinus, IconPlus } from "@tabler/icons-react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import type { MapViewProps } from "../types";
import { ATTRIBUTION_TEXT, DEFAULT_WORKER_URL, FALLBACK_STYLE, MAP_DEFAULT_CENTER, MAP_DEFAULT_ZOOM, POSITRON_STYLE_URL, STYLE_TIMEOUT_MS } from "../lib/mapConfig";
import { mapClass } from "../lib/mapClass";
import "maplibre-gl/dist/maplibre-gl.css";
import "../map.css";

type MapState = "loading" | "ready" | "offline";

export const MapCanvas = ({
  pins,
  selectedRef = null,
  metro = null,
  onSelectPin,
  onPick,
  fitPins = true,
  singleZoom = 14,
  ariaLabel,
  className,
  workerUrl = DEFAULT_WORKER_URL,
}: MapViewProps): ReactElement => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const classesRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = useRef<Map<string, Marker>>(new Map());
  const metroRef = useRef<Marker | null>(null);
  const onSelectRef = useRef(onSelectPin);
  const onPickRef = useRef(onPick);
  const pinsRef = useRef(pins);
  const [state, setState] = useState<MapState>("loading");

  // Keep the latest props in refs so long-lived effects never re-fire on identity changes.
  useEffect(() => {
    onSelectRef.current = onSelectPin;
  }, [onSelectPin]);
  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);
  pinsRef.current = pins;

  const pinSignature = pins
    .map((pin) => `${pin.ref}:${pin.lng}:${pin.lat}:${pin.label}:${pin.tag}`)
    .join("|");
  const metroSignature = metro ? `${metro.name}:${metro.walkMin}:${metro.lng}:${metro.lat}` : "";

  useEffect(() => {
    let cancelled = false;
    let styleTimer = 0;
    let observer: ResizeObserver | null = null;
    const container = containerRef.current;
    if (!container) return;

    const init = async (): Promise<void> => {
      try {
        const maplibre = await import("maplibre-gl");
        if (cancelled) return;
        classesRef.current = maplibre;
        // Explicit worker URL: under Turbopack MapLibre's own default resolves to "".
        maplibre.setWorkerUrl(workerUrl);
        const map = new maplibre.Map({
          container,
          style: POSITRON_STYLE_URL,
          center: MAP_DEFAULT_CENTER,
          zoom: MAP_DEFAULT_ZOOM,
          scrollZoom: false,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          attributionControl: false,
          fadeDuration: 100,
        });
        mapRef.current = map;
        map.on("click", (event) => {
          onPickRef.current?.({ lng: event.lngLat.lng, lat: event.lngLat.lat });
        });

        let degraded = false;
        const degrade = (): void => {
          if (degraded || cancelled) return;
          degraded = true;
          try {
            map.setStyle(FALLBACK_STYLE);
          } catch {
            // Style swap can throw if the map is already disposed; the offline plate is still right.
          }
          setState("offline");
        };

        styleTimer = window.setTimeout(() => {
          if (!map.isStyleLoaded()) degrade();
        }, STYLE_TIMEOUT_MS);

        map.on("load", () => {
          window.clearTimeout(styleTimer);
          if (cancelled) return;
          setState("ready");
        });
        map.on("error", (event) => {
          const message = (event.error?.message ?? "").toLowerCase();
          if (message.includes("style") || message.includes("fetch")) degrade();
        });

        observer = new ResizeObserver(() => {
          if (!mapRef.current) return;
          const rect = container.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;
          mapRef.current.resize();
          markersRef.current.forEach((marker) => marker.setLngLat(marker.getLngLat()));
        });
        observer.observe(container);
      } catch {
        if (!cancelled) setState("offline");
      }
    };

    void init();

    return () => {
      cancelled = true;
      window.clearTimeout(styleTimer);
      observer?.disconnect();
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = new Map();
      metroRef.current?.remove();
      metroRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
      classesRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const classes = classesRef.current;
    if (!map || !classes || state === "loading") return;

    markersRef.current.forEach((marker) => marker.remove());
    const markers = new Map<string, Marker>();
    for (const pin of pinsRef.current) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "datum-pin";
      button.dataset.pin = pin.ref;
      button.setAttribute("aria-label", pin.label);
      const tag = document.createElement("span");
      tag.className = "datum-pin-tag";
      tag.textContent = pin.tag;
      const dot = document.createElement("i");
      dot.className = "datum-pin-dot";
      button.append(tag, dot);
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelectRef.current?.(pin.ref);
      });
      const marker = new classes.Marker({ element: button, anchor: "center" })
        .setLngLat([pin.lng, pin.lat])
        .addTo(map);
      markers.set(pin.ref, marker);
    }
    markersRef.current = markers;

    if (fitPins && pinsRef.current.length > 0) {
      if (pinsRef.current.length === 1) {
        const only = pinsRef.current[0];
        if (only) map.jumpTo({ center: [only.lng, only.lat], zoom: singleZoom });
      } else {
        let minLng = Infinity;
        let minLat = Infinity;
        let maxLng = -Infinity;
        let maxLat = -Infinity;
        for (const pin of pinsRef.current) {
          minLng = Math.min(minLng, pin.lng);
          maxLng = Math.max(maxLng, pin.lng);
          minLat = Math.min(minLat, pin.lat);
          maxLat = Math.max(maxLat, pin.lat);
        }
        map.fitBounds(
          [
            [minLng, minLat],
            [maxLng, maxLat],
          ],
          { padding: 56, maxZoom: 13.4, duration: 0 },
        );
      }
    }
    // pinSignature stands in for the pins array identity.
  }, [pinSignature, state, fitPins, singleZoom]);

  useEffect(() => {
    markersRef.current.forEach((marker, ref) => {
      const element = marker.getElement();
      const active = ref === selectedRef;
      if (active) {
        element.dataset.active = "true";
        element.setAttribute("aria-current", "true");
      } else {
        delete element.dataset.active;
        element.removeAttribute("aria-current");
      }
    });
  }, [selectedRef, pinSignature, state]);

  useEffect(() => {
    const map = mapRef.current;
    const classes = classesRef.current;
    metroRef.current?.remove();
    metroRef.current = null;
    if (!map || !classes || !metro || state === "loading") return;

    const element = document.createElement("span");
    element.className = "datum-map-metro";
    element.setAttribute("role", "img");
    element.setAttribute("aria-label", `Metro ${metro.name}, ${metro.walkMin} min walk`);
    const dot = document.createElement("i");
    dot.className = "datum-map-metro-dot";
    const tag = document.createElement("span");
    tag.className = "datum-map-metro-tag";
    tag.textContent = `${metro.name} · ${metro.walkMin} min`;
    element.append(dot, tag);

    metroRef.current = new classes.Marker({ element, anchor: "center" })
      .setLngLat([metro.lng, metro.lat])
      .addTo(map);
    // metroSignature stands in for the metro object identity.
  }, [metroSignature, state]);

  return (
    <div
      className={mapClass("datum-map", className)}
      role="region"
      aria-label={ariaLabel}
      data-map-state={state}
    >
      <div ref={containerRef} className="datum-map-canvas" />
      <div className="datum-map-zoom">
        <button
          type="button"
          aria-label="Zoom in"
          disabled={state === "loading"}
          onClick={() => mapRef.current?.zoomIn()}
        >
          <IconPlus size={16} stroke={1.75} aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          disabled={state === "loading"}
          onClick={() => mapRef.current?.zoomOut()}
        >
          <IconMinus size={16} stroke={1.75} aria-hidden />
        </button>
      </div>
      {state === "offline" ? (
        <div className="datum-map-offline">Basemap unavailable · CARTO Positron</div>
      ) : null}
      <div className="datum-map-attr">{ATTRIBUTION_TEXT}</div>
    </div>
  );
};