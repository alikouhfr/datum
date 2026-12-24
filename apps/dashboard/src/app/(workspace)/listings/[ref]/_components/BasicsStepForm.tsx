"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button, Field, Input, Select } from "@datum/ui";
import { DEAL_LABELS } from "@/shared/lib/listing";
import { EMPTY_LISTING_STATE } from "../../_lib/formData";
import { saveBasicsAction } from "../../_lib/listingActions";
import type { BasicsStepProps } from "./editorForms.types";

export const BasicsStepForm = ({ record }: BasicsStepProps): ReactElement => {
  const [state, formAction, pending] = useActionState(saveBasicsAction, EMPTY_LISTING_STATE);
  const error = state.fieldErrors;
  const deals = Object.keys(DEAL_LABELS) as Array<keyof typeof DEAL_LABELS>;

  return (
    <form action={formAction} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="ref" value={record.ref} />
      <Field label="Street address" htmlFor="basics-streetAddress" error={error["streetAddress"]} className="sm:col-span-2">
        <Input id="basics-streetAddress" name="streetAddress" required defaultValue={record.streetAddress} />
      </Field>
      <Field label="Neighborhood" htmlFor="basics-neighborhood" error={error["neighborhood"]} hint="Shown beside the district">
        <Input id="basics-neighborhood" name="neighborhood" defaultValue={record.neighborhood ?? ""} />
      </Field>
      <Field label="Unit label" htmlFor="basics-unitLabel" error={error["unitLabel"]}>
        <Input id="basics-unitLabel" name="unitLabel" defaultValue={record.unitLabel ?? ""} placeholder="Unit 4, Floor 2" />
      </Field>
      <Field label="Postal code" htmlFor="basics-postalCode" error={error["postalCode"]}>
        <Input id="basics-postalCode" name="postalCode" defaultValue={record.postalCode ?? ""} inputMode="numeric" />
      </Field>
      <Field label="Deal type" htmlFor="basics-dealType" error={error["dealType"]}>
        <Select id="basics-dealType" name="dealType" defaultValue={record.dealType}>
          {deals.map((deal) => (
            <option key={deal} value={deal}>
              {DEAL_LABELS[deal]}
            </option>
          ))}
        </Select>
      </Field>
      {state.message ? (
        <p role="alert" className="m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger sm:col-span-2">
          {state.message}
        </p>
      ) : null}
      <div className="sm:col-span-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Save basics"}
        </Button>
      </div>
    </form>
  );
};
