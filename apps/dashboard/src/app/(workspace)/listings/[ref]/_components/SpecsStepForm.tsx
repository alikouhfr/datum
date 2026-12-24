"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button, Field, Input, Select } from "@datum/ui";
import { EMPTY_LISTING_STATE } from "../../_lib/formData";
import { saveSpecsAction } from "../../_lib/listingActions";
import { FACING_OPTIONS } from "../../_lib/editorModel";
import type { SpecsStepProps } from "./editorForms.types";

export const SpecsStepForm = ({ record }: SpecsStepProps): ReactElement => {
  const [state, formAction, pending] = useActionState(saveSpecsAction, EMPTY_LISTING_STATE);
  const error = state.fieldErrors;

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <input type="hidden" name="ref" value={record.ref} />
      <Field label="Area (m²)" htmlFor="specs-areaM2" error={error["areaM2"]}>
        <Input id="specs-areaM2" name="areaM2" inputMode="decimal" required defaultValue={record.areaM2} />
      </Field>
      <Field label="Bedrooms" htmlFor="specs-bedrooms" error={error["bedrooms"]}>
        <Input id="specs-bedrooms" name="bedrooms" inputMode="numeric" required defaultValue={record.bedrooms} />
      </Field>
      <Field label="Bathrooms" htmlFor="specs-bathrooms" error={error["bathrooms"]}>
        <Input id="specs-bathrooms" name="bathrooms" inputMode="numeric" required defaultValue={record.bathrooms} />
      </Field>
      <Field label="Floor" htmlFor="specs-floor" error={error["floor"]} hint="Leave empty for a single-storey home">
        <Input id="specs-floor" name="floor" inputMode="numeric" defaultValue={record.floor ?? ""} />
      </Field>
      <Field label="Total floors" htmlFor="specs-floorsTotal" error={error["floorsTotal"]}>
        <Input id="specs-floorsTotal" name="floorsTotal" inputMode="numeric" defaultValue={record.floorsTotal ?? ""} />
      </Field>
      <Field label="Built year" htmlFor="specs-builtYear" error={error["builtYear"]}>
        <Input id="specs-builtYear" name="builtYear" inputMode="numeric" defaultValue={record.builtYear ?? ""} />
      </Field>
      <Field label="Parking spaces" htmlFor="specs-parking" error={error["parking"]}>
        <Input id="specs-parking" name="parking" inputMode="numeric" required defaultValue={record.parking} />
      </Field>
      <Field label="Storage rooms" htmlFor="specs-storage" error={error["storage"]}>
        <Input id="specs-storage" name="storage" inputMode="numeric" required defaultValue={record.storage} />
      </Field>
      <Field label="Facing" htmlFor="specs-facing" error={error["facing"]}>
        <Select id="specs-facing" name="facing" defaultValue={record.facing ?? ""}>
          {FACING_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option === "" ? "Not stated" : option}
            </option>
          ))}
        </Select>
      </Field>
      {state.message ? (
        <p role="alert" className="m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger sm:col-span-2 lg:col-span-3">
          {state.message}
        </p>
      ) : null}
      <div className="sm:col-span-2 lg:col-span-3">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Save specs"}
        </Button>
      </div>
    </form>
  );
};
