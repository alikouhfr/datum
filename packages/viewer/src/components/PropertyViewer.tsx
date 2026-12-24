"use client";

import type { ReactElement } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Plane } from "three";
import { defaultPlanCut } from "../lib/cutMath";
import { hasWebGl } from "../lib/webgl";
import type { StageControlsHandle, StageDebugHandle, StagePreset, StagePresetChoice, StageStoreyInfo } from "../types";
import { StageCanvas } from "./StageCanvas";
import { StageHud } from "./StageHud";
import { StillsGallery } from "./StillsGallery";
import type { PropertyViewerProps } from "./propertyViewer.types";
import "../stage.css";

// Client orchestrator for the property stage: WebGL check, loading/error ladder, cut and
// preset state, HUD wiring and the e2e debug handle. Poster comes from StagePoster in
// the server HTML underneath this overlay.
export const PropertyViewer = ({ model, interactive = true }: PropertyViewerProps): ReactElement => {
  const [webgl] = useState<boolean>(() => hasWebGl());
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [cut, setCut] = useState<number | null>(null);
  const [preset, setPreset] = useState<StagePresetChoice>("exterior");
  const [viewEpoch, setViewEpoch] = useState(0);
  const planeRef = useRef<Plane | null>(null);
  const controlsRef = useRef<StageControlsHandle | null>(null);
  const storeyInfoRef = useRef<StageStoreyInfo | null>(null);
  const compassRef = useRef<HTMLDivElement>(null);
  const levels = model.levels;

  const choosePreset = useCallback(
    (next: StagePreset): void => {
      if (next === "reset") {
        setCut(null);
        setPreset("exterior");
        setViewEpoch((epoch) => epoch + 1);
        return;
      }
      if (next === "plan") {
        const planCut = defaultPlanCut(levels);
        setCut((current) => current ?? planCut);
      }
      setPreset(next);
      setViewEpoch((epoch) => epoch + 1);
    },
    [levels],
  );

  const handleReady = useCallback((): void => setPhase("ready"), []);
  const handleError = useCallback((): void => setPhase("error"), []);

  useEffect(() => {
    if (phase !== "ready" || typeof window === "undefined") return;
    const handle: StageDebugHandle = {
      ready: true,
      levelsCount: levels.length,
      storeyTops: storeyInfoRef.current?.tops ?? [],
      setCut: (level: number | null): void => setCut(level),
      planeConstant: (): number => planeRef.current?.constant ?? 0,
      preset: (name: StagePreset): void => choosePreset(name),
      polarAngle: (): number => controlsRef.current?.getPolarAngle() ?? -1,
      reset: (): void => choosePreset("reset"),
    };
    // e2e debug handle: pages/evaluate read window.__datumStage without needing the type.
    (window as unknown as { __datumStage?: StageDebugHandle }).__datumStage = handle;
    return () => {
      delete (window as unknown as { __datumStage?: StageDebugHandle }).__datumStage;
    };
  }, [phase, levels.length, choosePreset]);

  if (!webgl) {
    return <StillsGallery model={model} note="3D view is unavailable on this device — showing stills." />;
  }
  if (phase === "error") {
    return <StillsGallery model={model} note="The model could not be loaded — showing stills." />;
  }

  return (
    <div className="datum-stage-viewer" data-stage-viewer data-stage-phase={phase}>
      <StageCanvas
        model={model}
        cut={cut}
        preset={preset}
        viewEpoch={viewEpoch}
        interactive={interactive}
        compassRef={compassRef}
        planeRef={planeRef}
        controlsRef={controlsRef}
        storeyInfoRef={storeyInfoRef}
        onReady={handleReady}
        onError={handleError}
      />
      {phase === "loading" ? (
        <p className="datum-stage-loading" role="status">
          Loading 3D model…
        </p>
      ) : null}
      {phase === "ready" ? (
        <StageHud
          model={model}
          cut={cut}
          preset={preset}
          interactive={interactive}
          compassRef={compassRef}
          onCut={(level: number | null): void => setCut(level)}
          onPreset={choosePreset}
        />
      ) : null}
    </div>
  );
};
