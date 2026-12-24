"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button, Field, Input, Select } from "@datum/ui";
import { DEAL_LABELS } from "@/shared/lib/listing";
import { EMPTY_LISTING_STATE } from "../../_lib/formData";
import { createListingAction } from "../../_lib/listingActions";
import type { NewListingFormProps } from "./newListingForm.types";

export const NewListingForm = ({ districts, enabledDeals }: NewListingFormProps): ReactElement => {
  const [state, formAction, pending] = useActionState(createListingAction, EMPTY_LISTING_STATE);
  const error = state.fieldErrors;

  return (
    <form action={formAction} className="mt-6 grid max-w-[720px] gap-4 border-t border-ink pt-5 sm:grid-cols-2">
      <Field label="Street address" htmlFor="new-streetAddress" error={error["streetAddress"]} className="sm:col-span-2">
        <Input id="new-streetAddress" name="streetAddress" required defaultValue="" placeholder="No. 12, Sarv-e Gharbi Alley" />
      </Field>
      <Field label="Neighborhood" htmlFor="new-neighborhood" error={error["neighborhood"]} hint="Optional — shown beside the district">
        <Input id="new-neighborhood" name="neighborhood" defaultValue="" />
      </Field>
      <Field label="District" htmlFor="new-districtId" error={error["districtId"]}>
        <Select id="new-districtId" name="districtId" required defaultValue="">
          <option value="" disabled>
            Choose a district
          </option>
          {districts.map((district) => (
            <option key={district.id} value={district.id}>
              {district.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Deal type" htmlFor="new-dealType" error={error["dealType"]}>
        <Select id="new-dealType" name="dealType" required defaultValue="SALE">
          {enabledDeals.map((deal) => (
            <option key={deal} value={deal}>
              {DEAL_LABELS[deal]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Area (m²)" htmlFor="new-areaM2" error={error["areaM2"]}>
        <Input id="new-areaM2" name="areaM2" inputMode="decimal" required defaultValue="" placeholder="185" />
      </Field>
      <Field label="Bedrooms" htmlFor="new-bedrooms" error={error["bedrooms"]}>
        <Input id="new-bedrooms" name="bedrooms" inputMode="numeric" required defaultValue="0" />
      </Field>
      <Field label="Bathrooms" htmlFor="new-bathrooms" error={error["bathrooms"]}>
        <Input id="new-bathrooms" name="bathrooms" inputMode="numeric" required defaultValue="0" />
      </Field>

      {state.message ? (
        <p role="alert" className="m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger sm:col-span-2">
          {state.message}
        </p>
      ) : null}

      <div className="flex items-center gap-4 sm:col-span-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Creating draft…" : "Create draft"}
        </Button>
        <p className="small m-0">The draft gets a reference and opens in the editor. Nothing is public until Publish.</p>
      </div>
    </form>
  );
};
