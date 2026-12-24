"use client";

import type { ReactElement } from "react";
import { allLevelsReadout, formatStageChip, levelReadout } from "../lib/readout";
import type { StageHudProps } from "./stageHud.types";

// HUD bound to the same model data as the geometry: file chip, presets, level bar,
// compass plate (rotated by the scene each frame) and the aria-live readout.
export const StageHud = ({
  model,
  cut,
  preset,
  interactive,
  compassRef,
  onCut,
  onPreset,
}: StageHudProps): ReactElement => {
  const activeLevel = cut === null ? null : (model.levels.find((level) => level.levelIndex === cut) ?? null);
  const readout = activeLevel ? levelReadout(activeLevel) : allLevelsReadout(model.levels);

  return (
    <div className="datum-stage-hud">
      <div className="datum-stage-top">
        <p className="datum-stage-chip" title={formatStageChip(model)}>
          {formatStageChip(model)}
        </p>
        {interactive ? (
          <div className="datum-stage-presets" role="group" aria-label="Camera presets">
            <button type="button" aria-pressed={preset === "exterior"} onClick={() => onPreset("exterior")}>
              Exterior
            </button>
            <button type="button" aria-pressed={preset === "street"} onClick={() => onPreset("street")}>
              Street
            </button>
            <button type="button" aria-pressed={preset === "plan"} onClick={() => onPreset("plan")}>
              Plan
            </button>
            <button type="button" onClick={() => onPreset("reset")}>
              Reset
            </button>
          </div>
        ) : null}
        <div ref={compassRef} className="datum-stage-compass" aria-hidden>
          <span className="datum-stage-compass-n">N</span>
          <span className="datum-stage-compass-needle" />
        </div>
      </div>

      {interactive ? (
        <div className="datum-stage-bottom">
          <div className="datum-stage-levels" role="group" aria-label="Section cut">
            <span className="datum-stage-levels-label">Section</span>
            <button type="button" aria-pressed={cut === null} onClick={() => onCut(null)}>
              All
            </button>
            {model.levels.map((level) => (
              <button
                key={level.levelIndex}
                type="button"
                aria-pressed={cut === level.levelIndex}
                onClick={() => onCut(level.levelIndex)}
              >
                {String(level.levelIndex).padStart(2, "0")}
              </button>
            ))}
          </div>
          <p className="datum-stage-readout" aria-live="polite">
            {readout}
          </p>
          <p className="datum-stage-hint" aria-hidden>
            Drag to orbit · scroll to zoom
          </p>
        </div>
      ) : null}
    </div>
  );
};
