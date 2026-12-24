"use client";

import type { ReactElement } from "react";
import { useActionState, useState } from "react";
import { MapView } from "@datum/maps";
import type { MapPin } from "@datum/maps";
import { Button, Field, Input, Select } from "@datum/ui";
import { EMPTY_LISTING_STATE } from "../../_lib/formData";
import { saveLocationAction } from "../../_lib/listingActions";
import type { LocationStepProps } from "./editorForms.types";

export const LocationStepForm = ({ record, districts }: LocationStepProps): ReactElement => {
  const [state, formAction, pending] = useActionState(saveLocationAction, EMPTY_LISTING_STATE);
  const [latitude, setLatitude] = useState<string>(record.latitude != null ? record.latitude.toFixed(5) : "");
  const [longitude, setLongitude] = useState<string>(record.longitude != null ? record.longitude.toFixed(5) : "");
  const error = state.fieldErrors;

  const lat = Number(latitude);
  const lng = Number(longitude);
  const hasPin =
    latitude.trim() !== "" &&
    longitude.trim() !== "" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;
  const pins: MapPin[] = hasPin
    ? [{ ref: "PIN", lng, lat, label: `${record.ref} entrance pin`, tag: record.ref }]
    : [];

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="ref" value={record.ref} />
      <input type="hidden" name="latitude" value={latitude} />
      <input type="hidden" name="longitude" value={longitude} />

      <div>
        <div className="h-[320px] overflow-hidden rounded-field border border-line">
          <MapView
            pins={pins}
            selectedRef={hasPin ? "PIN" : null}
            fitPins={hasPin}
            singleZoom={15}
            onPick={(point) => {
              setLatitude(point.lat.toFixed(5));
              setLongitude(point.lng.toFixed(5));
            }}
            ariaLabel={`Map for placing the entrance pin of ${record.ref}`}
          />
        </div>
        <p className="small m-0 mt-2">
          Click the map to drop the entrance pin, or type the coordinates below.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="District" htmlFor="loc-districtId" error={error["districtId"]}>
          <Select id="loc-districtId" name="districtId" required defaultValue={record.districtId}>
            {districts.map((district) => (
              <option key={district.id} value={district.id}>
                {district.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Pin accuracy" htmlFor="loc-pinAccuracy" error={error["pinAccuracy"]}>
          <Select id="loc-pinAccuracy" name="pinAccuracy" defaultValue={record.pinAccuracy}>
            <option value="EXACT">Exact — at the entrance</option>
            <option value="APPROXIMATE">Approximate — near the building</option>
          </Select>
        </Field>
        <Field label="Latitude" htmlFor="loc-latitude" error={error["latitude"]}>
          <Input
            id="loc-latitude"
            inputMode="decimal"
            required
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            placeholder="35.76720"
          />
        </Field>
        <Field label="Longitude" htmlFor="loc-longitude" error={error["longitude"]}>
          <Input
            id="loc-longitude"
            inputMode="decimal"
            required
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            placeholder="51.37350"
          />
        </Field>
        <Field label="Metro station" htmlFor="loc-metroName" error={error["metroName"]} hint="Optional">
          <Input id="loc-metroName" name="metroName" defaultValue={record.metroName ?? ""} />
        </Field>
        <Field label="Walk to metro (min)" htmlFor="loc-metroWalkMin" error={error["metroWalkMin"]} hint="Optional">
          <Input id="loc-metroWalkMin" name="metroWalkMin" inputMode="numeric" defaultValue={record.metroWalkMin ?? ""} />
        </Field>
        <Field label="Metro distance (m)" htmlFor="loc-metroDistanceM" error={error["metroDistanceM"]} hint="Optional">
          <Input id="loc-metroDistanceM" name="metroDistanceM" inputMode="numeric" defaultValue={record.metroDistanceM ?? ""} />
        </Field>
      </div>

      {state.message ? (
        <p role="alert" className="m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
          {state.message}
        </p>
      ) : null}
      <div>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Save location"}
        </Button>
      </div>
    </form>
  );
};
