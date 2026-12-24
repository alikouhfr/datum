import type { ReactElement } from "react";
import { RecordList } from "@datum/ui";
import { MapView } from "@datum/maps";
import type { LocationPanelProps } from "./locationPanel.types";

export const LocationPanel = ({ card, pins, metro }: LocationPanelProps): ReactElement => {
  const place = card.neighborhood
    ? `${card.neighborhood}, ${card.districtName}${card.districtNumber != null ? ` · D${card.districtNumber}` : ""}`
    : card.districtName;
  const coordinates =
    card.latitude != null && card.longitude != null
      ? `${card.latitude.toFixed(5)}, ${card.longitude.toFixed(5)}`
      : "—";

  return (
    <div>
      <p className="label mb-3">Location</p>
      <div className="h-[300px] min-[961px]:h-[380px]">
        <MapView
          pins={pins}
          metro={metro}
          fitPins={pins.length > 0}
          singleZoom={14}
          ariaLabel={`Map showing the entrance pin for ${card.streetAddress}`}
        />
      </div>
      {card.pinAccuracy === "APPROXIMATE" ? (
        <p className="small mt-2">
          Approximate pin: within 150 m of the entrance, used for tenanted rentals.
        </p>
      ) : null}
      <RecordList
        className="mt-4"
        items={[
          {
            label: "Entrance pin",
            value: card.pinAccuracy === "APPROXIMATE" ? "Approximate · 150 m" : "Exact · at the entrance",
          },
          { label: "Coordinates", value: coordinates, mono: true },
          {
            label: "Metro",
            value: card.metroName
              ? `${card.metroName} · ${card.metroWalkMin ?? "—"} min walk${card.metroDistanceM != null ? ` · ${card.metroDistanceM} m` : ""}`
              : "—",
          },
          { label: "District", value: `${place} · ${card.cityName}` },
        ]}
      />
    </div>
  );
};
