"use client";

import type { ReactElement } from "react";
import { useState } from "react";
import type { StillsGalleryProps } from "./stillsGallery.types";

// Fallback rungs 2–4 of the ladder: poster + three stills when WebGL or the model file
// is unavailable, and plain words when the READY row has no rendered images yet.
export const StillsGallery = ({ model, note }: StillsGalleryProps): ReactElement => {
  const images = [
    ...(model.posterUrl ? [{ key: "poster", label: "Poster", url: model.posterUrl }] : []),
    ...model.stills,
  ];
  const [selected, setSelected] = useState(0);

  if (images.length === 0) {
    return (
      <div className="datum-stage-words" role="note">
        <p className="datum-stage-words-title">{note}</p>
        <p className="datum-stage-words-body">
          Model files are not on the stage yet for {model.fileName}.
        </p>
      </div>
    );
  }

  const activeIndex = Math.min(selected, images.length - 1);
  const current = images[activeIndex] ?? images[0];

  return (
    <div className="datum-stage-stills" role="group" aria-label={`Stills for ${model.ref}`}>
      <p className="datum-stage-stills-note">{note}</p>
      {current ? (
        <img
          className="datum-stage-still"
          src={current.url}
          alt={`${model.fileName} — ${current.label}`}
          width={1280}
          height={720}
        />
      ) : null}
      <div className="datum-stage-stills-bar" role="group" aria-label="Stills">
        {images.map((image, index) => (
          <button
            key={image.key}
            type="button"
            aria-pressed={index === activeIndex}
            onClick={() => setSelected(index)}
          >
            {image.label}
          </button>
        ))}
      </div>
    </div>
  );
};
