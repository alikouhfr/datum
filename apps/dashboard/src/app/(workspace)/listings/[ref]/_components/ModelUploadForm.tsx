"use client";

import type { ReactElement } from "react";
import { useActionState } from "react";
import { Button } from "@datum/ui";
import { EMPTY_LISTING_STATE } from "../../_lib/formData";
import { uploadModelAction } from "../../_lib/listingActions";
import type { ModelUploadFormProps } from "./editorForms.types";

export const ModelUploadForm = ({ refCode, replace }: ModelUploadFormProps): ReactElement => {
  const [state, formAction, pending] = useActionState(uploadModelAction, EMPTY_LISTING_STATE);
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="ref" value={refCode} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="model-file" className="text-[12px] [font-weight:500] text-ink-3">
          GLB file
        </label>
        <input
          id="model-file"
          name="file"
          type="file"
          accept=".glb,model/gltf-binary"
          required
          className="block w-full max-w-[420px] text-[13px] text-ink file:me-3 file:rounded-field file:border file:border-line-strong file:bg-raise file:px-3 file:py-1.5 file:text-[12px] file:text-ink"
        />
        {state.fieldErrors?.file ? (
          <p className="small m-0 text-danger">{state.fieldErrors.file}</p>
        ) : null}
      </div>
      {state.message && !state.fieldErrors?.file ? (
        <p role="alert" className="small m-0 border border-danger/30 bg-danger/10 px-3 py-2 text-danger">
          {state.message}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Processing…" : replace ? "Replace model" : "Upload GLB"}
        </Button>
        <p className="small m-0">
          Validated, Draco-compressed, then the poster and three stills are rendered — stays on this
          page while the pipeline runs.
        </p>
      </div>
    </form>
  );
};
