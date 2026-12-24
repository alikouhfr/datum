"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button, Select } from "@datum/ui";
import { EMPTY_LISTING_STATE } from "../../_lib/formData";
import { saveModelSettingsAction } from "../../_lib/listingActions";
import type { ModelSettingsFormProps } from "./editorForms.types";

export const ModelSettingsForm = ({
  refCode,
  defaultPreset,
  fallbackRule,
}: ModelSettingsFormProps): ReactElement => {
  const [state, formAction, pending] = useActionState(saveModelSettingsAction, EMPTY_LISTING_STATE);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="ref" value={refCode} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="model-defaultPreset" className="text-[12px] [font-weight:500] text-ink-3">
            Default view
          </label>
          <Select id="model-defaultPreset" name="defaultPreset" defaultValue={defaultPreset}>
            <option value="exterior">Exterior 30°</option>
            <option value="street">Street 46°</option>
            <option value="plan">Plan 35°</option>
          </Select>
          <p className="small m-0">The camera the stage opens on when the listing gear is ready.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="model-fallbackRule" className="text-[12px] [font-weight:500] text-ink-3">
            Fallback when WebGL is unavailable
          </label>
          <Select id="model-fallbackRule" name="fallbackRule" defaultValue={fallbackRule}>
            <option value="STILLS_PDF">Three stills + floor plan PDF</option>
            <option value="PDF_ONLY">Floor plan PDF only</option>
            <option value="HIDE">Hide the model</option>
          </Select>
          <p className="small m-0">Stored with the model; the stills gallery is what ships today.</p>
        </div>
      </div>
      {state.message ? (
        <p role="alert" className="small m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-danger">
          {state.message}
        </p>
      ) : null}
      <div>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Save model settings"}
        </Button>
      </div>
    </form>
  );
};
